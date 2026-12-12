import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import argon2 from 'argon2';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, In } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/main';
import { Asset } from './../src/modules/assets/entities/asset.entity';
import { AssetCategory } from './../src/modules/categories/entities/asset-category.entity';
import { User, UserRole } from './../src/modules/users/entities/user.entity';

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: string[];
  };
}

interface UserBody {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

interface UserResponse {
  user: UserBody;
}

interface UsersResponse {
  users: UserBody[];
}

jest.setTimeout(30000);

const PASSWORD = 'users-admin-password';
const NEW_PASSWORD = 'users-reset-password';
const ALLOWED_ORIGIN = 'http://localhost:5173';

const createdEmails: string[] = [];
const assetIds: string[] = [];
const categoryIds: string[] = [];

function uniqueEmail(label: string): string {
  return `users-e2e-${label}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}@example.com`;
}

async function hash(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

/** Returns `gw_session=...` so it can be replayed in a `Cookie` header. */
function sessionCookieValue(response: request.Response): string {
  const header = response.headers['set-cookie'] as
    string[] | string | undefined;
  const cookies = Array.isArray(header) ? header : header ? [header] : [];
  const sessionCookie = cookies.find((cookie) =>
    cookie.startsWith('gw_session='),
  );

  if (!sessionCookie) {
    throw new Error('The gw_session cookie was not set');
  }

  return sessionCookie.split(';')[0];
}

describe('User account management (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let adminId: string;
  let adminEmail: string;
  let adminCookie: string;
  let demotedAdmins: { id: string; role: UserRole }[] = [];

  const server = () => app.getHttpServer();
  const users = () => dataSource.getRepository(User);

  async function login(
    email: string,
    password: string = PASSWORD,
  ): Promise<string> {
    const response = await request(server())
      .post('/api/v1/auth/login')
      .set('Origin', ALLOWED_ORIGIN)
      .send({ email, password })
      .expect(200);

    return sessionCookieValue(response);
  }

  async function createUserDirect(
    role: UserRole,
    options: { mustChangePassword?: boolean; password?: string } = {},
  ): Promise<User> {
    const email = uniqueEmail(role);
    createdEmails.push(email);

    const repository = users();
    return repository.save(
      repository.create({
        name: `Users ${role} User`,
        email,
        passwordHash: await hash(options.password ?? PASSWORD),
        role,
        mustChangePassword: options.mustChangePassword ?? false,
      }),
    );
  }

  async function createUserViaApi(
    role: UserRole,
    overrides: Record<string, string> = {},
  ): Promise<{ id: string; email: string }> {
    const email = uniqueEmail('api');
    createdEmails.push(email);

    const response = await request(server())
      .post('/api/v1/users')
      .set('Cookie', adminCookie)
      .set('Origin', ALLOWED_ORIGIN)
      .send({
        name: 'API Created User',
        email,
        role,
        password: PASSWORD,
        ...overrides,
      })
      .expect(201);

    return (response.body as UserResponse).user;
  }

  /**
   * Leaves exactly one System Admin (the actor) so the last-admin guard can be
   * exercised on a database that may already hold the seeded admin. Roles are
   * restored by `restoreAdmins` (and again in `afterAll` on failure).
   */
  async function demoteOtherAdmins(keepId: string): Promise<void> {
    const repository = users();
    const admins = await repository.find({
      where: { role: UserRole.SystemAdmin },
    });

    for (const admin of admins) {
      if (admin.id === keepId) {
        continue;
      }

      demotedAdmins.push({ id: admin.id, role: admin.role });
      await repository.update({ id: admin.id }, { role: UserRole.Viewer });
    }
  }

  async function restoreAdmins(): Promise<void> {
    const repository = users();

    for (const admin of demotedAdmins) {
      await repository.update({ id: admin.id }, { role: admin.role });
    }

    demotedAdmins = [];
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    dataSource = app.get(DataSource);

    const admin = await createUserDirect(UserRole.SystemAdmin);
    adminId = admin.id;
    adminEmail = admin.email;
    adminCookie = await login(adminEmail);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await restoreAdmins();

      const assetRepository = dataSource.getRepository(Asset);
      const categoryRepository = dataSource.getRepository(AssetCategory);

      if (assetIds.length > 0) {
        await assetRepository.delete({ id: In(assetIds) });
      }

      if (categoryIds.length > 0) {
        await categoryRepository.delete({ id: In(categoryIds) });
      }

      await users().delete({ email: In(createdEmails) });
    }

    await app?.close();
  });

  describe('GET /api/v1/users', () => {
    it('lists accounts with timestamps and no credential fields', async () => {
      const created = await createUserViaApi(UserRole.Viewer);

      const response = await request(server())
        .get('/api/v1/users')
        .set('Cookie', adminCookie)
        .expect(200);

      const body = response.body as UsersResponse;
      expect(Array.isArray(body.users)).toBe(true);

      const listed = body.users.find((user) => user.id === created.id);
      expect(listed).toMatchObject({
        id: created.id,
        name: 'API Created User',
        email: created.email,
        role: 'viewer',
      });
      expect(typeof listed?.createdAt).toBe('string');
      expect(typeof listed?.updatedAt).toBe('string');

      const serialized = JSON.stringify(body);
      expect(serialized).not.toContain('passwordHash');
      expect(serialized).not.toContain('password_hash');
      expect(serialized).not.toContain('mustChangePassword');
      expect(serialized).not.toContain(PASSWORD);
    });
  });

  describe('POST /api/v1/users', () => {
    it('creates an Argon2id account that can sign in', async () => {
      const email = uniqueEmail('create');
      createdEmails.push(email);

      const response = await request(server())
        .post('/api/v1/users')
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({
          name: 'Created User',
          email: `  ${email.toUpperCase()}  `,
          role: UserRole.Viewer,
          password: PASSWORD,
        })
        .expect(201);

      const body = response.body as UserResponse;
      expect(body.user).toMatchObject({
        name: 'Created User',
        email,
        role: 'viewer',
      });
      expect(JSON.stringify(body)).not.toContain('passwordHash');
      expect(JSON.stringify(body)).not.toContain(PASSWORD);

      const stored = await users().findOneByOrFail({ id: body.user.id });
      expect(stored.email).toBe(email);
      expect(stored.mustChangePassword).toBe(false);
      expect(stored.passwordHash).not.toContain(PASSWORD);
      expect(await argon2.verify(stored.passwordHash, PASSWORD)).toBe(true);

      const loginResponse = await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email, password: PASSWORD })
        .expect(200);
      expect((loginResponse.body as { user: { id: string } }).user.id).toBe(
        body.user.id,
      );
    });

    it('rejects a duplicate email with 409 DUPLICATE_EMAIL', async () => {
      const created = await createUserViaApi(UserRole.Viewer);

      const response = await request(server())
        .post('/api/v1/users')
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({
          name: 'Duplicate User',
          email: ` ${created.email.toUpperCase()} `,
          role: UserRole.Viewer,
          password: PASSWORD,
        })
        .expect(409);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'DUPLICATE_EMAIL',
      );
      expect(await users().count({ where: { email: created.email } })).toBe(1);
    });

    const requiredFields = ['name', 'email', 'role', 'password'] as const;

    it.each(requiredFields)(
      'rejects a create request missing %s with 400 VALIDATION_ERROR',
      async (missingField) => {
        const email = uniqueEmail(`missing-${missingField}`);
        createdEmails.push(email);

        const payload: Record<string, string> = {
          name: 'Missing Field User',
          email,
          role: UserRole.Viewer,
          password: PASSWORD,
        };
        delete payload[missingField];

        const countBefore = await users().count();

        const response = await request(server())
          .post('/api/v1/users')
          .set('Cookie', adminCookie)
          .set('Origin', ALLOWED_ORIGIN)
          .send(payload)
          .expect(400);

        const body = response.body as ErrorEnvelope;
        expect(body.error.code).toBe('VALIDATION_ERROR');
        expect((body.error.details ?? []).join(' ')).toContain(missingField);

        expect(await users().count()).toBe(countBefore);
        if (missingField !== 'email') {
          expect(await users().count({ where: { email } })).toBe(0);
        }
      },
    );
  });

  describe('PATCH /api/v1/users/:id', () => {
    it('updates name, email, and role without returning password data', async () => {
      const created = await createUserViaApi(UserRole.Viewer);
      const nextEmail = uniqueEmail('updated');
      createdEmails.push(nextEmail);

      const response = await request(server())
        .patch(`/api/v1/users/${created.id}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({
          name: 'Updated User',
          email: ` ${nextEmail.toUpperCase()} `,
          role: UserRole.SystemAdmin,
        })
        .expect(200);

      const body = response.body as UserResponse;
      expect(body.user).toMatchObject({
        id: created.id,
        name: 'Updated User',
        email: nextEmail,
        role: 'system_admin',
      });
      expect(JSON.stringify(body)).not.toContain('passwordHash');
      expect(JSON.stringify(body)).not.toContain('mustChangePassword');

      const stored = await users().findOneByOrFail({ id: created.id });
      expect(stored.name).toBe('Updated User');
      expect(stored.email).toBe(nextEmail);
      expect(stored.role).toBe(UserRole.SystemAdmin);
      expect(stored.passwordHash).not.toContain(PASSWORD);
    });
  });

  describe('PATCH /api/v1/users/:id/password', () => {
    it('stores a new Argon2id hash and leaves the forced-change flag alone', async () => {
      const created = await createUserDirect(UserRole.Viewer, {
        mustChangePassword: true,
      });

      const response = await request(server())
        .patch(`/api/v1/users/${created.id}/password`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ password: NEW_PASSWORD })
        .expect(200);

      expect((response.body as UserResponse).user).toMatchObject({
        id: created.id,
        email: created.email,
      });
      expect(JSON.stringify(response.body)).not.toContain(NEW_PASSWORD);

      const stored = await users().findOneByOrFail({ id: created.id });
      expect(stored.mustChangePassword).toBe(true);
      expect(await argon2.verify(stored.passwordHash, NEW_PASSWORD)).toBe(true);
      expect(await argon2.verify(stored.passwordHash, PASSWORD)).toBe(false);

      await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email: created.email, password: PASSWORD })
        .expect(401);
      const loginResponse = await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email: created.email, password: NEW_PASSWORD })
        .expect(200);
      expect(
        (loginResponse.body as { user: { mustChangePassword: boolean } }).user
          .mustChangePassword,
      ).toBe(true);
    });
  });

  describe('DELETE /api/v1/users/:id', () => {
    it('blocks deleting the last System Admin with 409 LAST_ADMIN', async () => {
      await demoteOtherAdmins(adminId);

      try {
        const response = await request(server())
          .delete(`/api/v1/users/${adminId}`)
          .set('Cookie', adminCookie)
          .set('Origin', ALLOWED_ORIGIN)
          .expect(409);

        expect((response.body as ErrorEnvelope).error.code).toBe('LAST_ADMIN');
        expect(await users().findOneBy({ id: adminId })).not.toBeNull();
      } finally {
        await restoreAdmins();
      }
    });

    it('blocks deleting a user who created assets with 409 USER_CREATED_ASSETS', async () => {
      const creator = await createUserDirect(UserRole.Viewer);
      const category = await dataSource.getRepository(AssetCategory).save(
        dataSource.getRepository(AssetCategory).create({
          name: `Creator category ${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}`,
        }),
      );
      categoryIds.push(category.id);

      const asset = await dataSource.getRepository(Asset).save(
        dataSource.getRepository(Asset).create({
          name: 'Creator protected asset',
          categoryId: category.id,
          location: { type: 'Point', coordinates: [46.6753, 24.7136] },
          photoPath: 'test/creator-protected.jpg',
          createdByUserId: creator.id,
        }),
      );
      assetIds.push(asset.id);

      const response = await request(server())
        .delete(`/api/v1/users/${creator.id}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .expect(409);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'USER_CREATED_ASSETS',
      );
      expect(await users().findOneBy({ id: creator.id })).not.toBeNull();
    });

    it('hard-deletes an eligible account that can no longer sign in', async () => {
      const second = await createUserViaApi(UserRole.SystemAdmin);

      await request(server())
        .delete(`/api/v1/users/${second.id}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .expect(204);

      expect(await users().findOneBy({ id: second.id })).toBeNull();

      await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email: second.email, password: PASSWORD })
        .expect(401);

      const actor = await users().findOneByOrFail({ id: adminId });
      expect(actor.role).toBe(UserRole.SystemAdmin);
    });
  });

  describe('last-admin demotion', () => {
    it('blocks demoting the last System Admin with 409 LAST_ADMIN', async () => {
      await demoteOtherAdmins(adminId);

      try {
        const response = await request(server())
          .patch(`/api/v1/users/${adminId}`)
          .set('Cookie', adminCookie)
          .set('Origin', ALLOWED_ORIGIN)
          .send({ role: UserRole.Viewer })
          .expect(409);

        expect((response.body as ErrorEnvelope).error.code).toBe('LAST_ADMIN');

        const stored = await users().findOneByOrFail({ id: adminId });
        expect(stored.role).toBe(UserRole.SystemAdmin);
      } finally {
        await restoreAdmins();
      }
    });
  });

  describe('role denial', () => {
    it('returns 403 with no data for a Viewer on every users endpoint', async () => {
      const viewer = await createUserDirect(UserRole.Viewer);
      const viewerCookie = await login(viewer.email);

      const list = await request(server())
        .get('/api/v1/users')
        .set('Cookie', viewerCookie)
        .expect(403);
      expect((list.body as ErrorEnvelope).error.code).toBe('NOT_AUTHORIZED');
      expect((list.body as { users?: unknown }).users).toBeUndefined();

      const create = await request(server())
        .post('/api/v1/users')
        .set('Cookie', viewerCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({
          name: 'Viewer Attempt',
          email: uniqueEmail('viewer-denied'),
          role: UserRole.Viewer,
          password: PASSWORD,
        })
        .expect(403);
      expect((create.body as ErrorEnvelope).error.code).toBe('NOT_AUTHORIZED');

      const update = await request(server())
        .patch(`/api/v1/users/${adminId}`)
        .set('Cookie', viewerCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ name: 'Viewer Attempt' })
        .expect(403);
      expect((update.body as ErrorEnvelope).error.code).toBe('NOT_AUTHORIZED');

      const resetPassword = await request(server())
        .patch(`/api/v1/users/${adminId}/password`)
        .set('Cookie', viewerCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ password: NEW_PASSWORD })
        .expect(403);
      expect((resetPassword.body as ErrorEnvelope).error.code).toBe(
        'NOT_AUTHORIZED',
      );

      const remove = await request(server())
        .delete(`/api/v1/users/${adminId}`)
        .set('Cookie', viewerCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .expect(403);
      expect((remove.body as ErrorEnvelope).error.code).toBe('NOT_AUTHORIZED');
    });

    it('returns 401 for an unauthenticated users request', async () => {
      const response = await request(server()).get('/api/v1/users').expect(401);

      expect((response.body as ErrorEnvelope).error.code).toBe('UNAUTHORIZED');
    });
  });
});
