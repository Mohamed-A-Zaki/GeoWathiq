import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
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

interface CategoryBody {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

interface CategoryResponse {
  category: CategoryBody;
}

interface CategoriesResponse {
  categories: CategoryBody[];
}

jest.setTimeout(30000);

const PASSWORD = 'categories-e2e-password';
const ALLOWED_ORIGIN = 'http://localhost:5173';

const createdEmails: string[] = [];
const categoryIds: string[] = [];
const assetIds: string[] = [];

function uniqueLabel(label: string): string {
  return `${label}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function uniqueName(label: string): string {
  return `zzz-categories-e2e-${uniqueLabel(label)}`;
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

describe('Asset category management (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let adminId: string;
  let adminCookie: string;
  let viewerCookie: string;

  const server = () => app.getHttpServer();
  const categories = () => dataSource.getRepository(AssetCategory);

  async function login(email: string): Promise<string> {
    const response = await request(server())
      .post('/api/v1/auth/login')
      .set('Origin', ALLOWED_ORIGIN)
      .send({ email, password: PASSWORD })
      .expect(200);

    return sessionCookieValue(response);
  }

  async function createUserDirect(role: UserRole): Promise<User> {
    const email = `categories-e2e-${uniqueLabel(role)}@example.com`;
    createdEmails.push(email);

    const repository = dataSource.getRepository(User);
    return repository.save(
      repository.create({
        name: `Categories ${role} User`,
        email,
        passwordHash: await hash(PASSWORD),
        role,
        mustChangePassword: false,
      }),
    );
  }

  async function createCategoryViaApi(
    overrides: { name?: string; description?: string | null } = {},
  ): Promise<CategoryBody> {
    const response = await request(server())
      .post('/api/v1/asset-categories')
      .set('Cookie', adminCookie)
      .set('Origin', ALLOWED_ORIGIN)
      .send({
        name: overrides.name ?? uniqueName('created'),
        ...(overrides.description !== undefined
          ? { description: overrides.description }
          : {}),
      })
      .expect(201);

    const category = (response.body as CategoryResponse).category;
    categoryIds.push(category.id);

    return category;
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
    adminCookie = await login(admin.email);

    const viewer = await createUserDirect(UserRole.Viewer);
    viewerCookie = await login(viewer.email);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      if (assetIds.length > 0) {
        await dataSource.getRepository(Asset).delete({ id: In(assetIds) });
      }

      if (categoryIds.length > 0) {
        await categories().delete({ id: In(categoryIds) });
      }

      await dataSource.getRepository(User).delete({ email: In(createdEmails) });
    }

    await app?.close();
  });

  describe('POST /api/v1/asset-categories', () => {
    it('creates a category with the trimmed name and optional description', async () => {
      const name = uniqueName('create');
      const description = '  Street lighting columns  ';

      const response = await request(server())
        .post('/api/v1/asset-categories')
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ name: `  ${name}  `, description })
        .expect(201);

      const body = response.body as CategoryResponse;
      categoryIds.push(body.category.id);

      expect(body.category).toMatchObject({
        name,
        description: 'Street lighting columns',
      });
      expect(typeof body.category.id).toBe('string');
      expect(typeof body.category.createdAt).toBe('string');
      expect(typeof body.category.updatedAt).toBe('string');

      const stored = await categories().findOneByOrFail({
        id: body.category.id,
      });
      expect(stored.name).toBe(name);
      expect(stored.description).toBe('Street lighting columns');
    });

    it('rejects a duplicate name with 409 CATEGORY_NAME_TAKEN and adds no row', async () => {
      const category = await createCategoryViaApi();

      const response = await request(server())
        .post('/api/v1/asset-categories')
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ name: `  ${category.name}  ` })
        .expect(409);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'CATEGORY_NAME_TAKEN',
      );
      expect(await categories().count({ where: { name: category.name } })).toBe(
        1,
      );
    });

    it('rejects a blank name with 400 VALIDATION_ERROR', async () => {
      const response = await request(server())
        .post('/api/v1/asset-categories')
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ name: '   ' })
        .expect(400);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'VALIDATION_ERROR',
      );
    });
  });

  describe('GET /api/v1/asset-categories', () => {
    it('lists categories sorted by name for any authenticated user', async () => {
      const firstName = uniqueName('sort-a');
      const secondName = uniqueName('sort-b');
      await createCategoryViaApi({ name: firstName });
      await createCategoryViaApi({ name: secondName });

      for (const cookie of [adminCookie, viewerCookie]) {
        const response = await request(server())
          .get('/api/v1/asset-categories')
          .set('Cookie', cookie)
          .expect(200);

        const names = (response.body as CategoriesResponse).categories.map(
          (category) => category.name,
        );
        expect(names.indexOf(firstName)).toBeGreaterThanOrEqual(0);
        expect(names.indexOf(secondName)).toBeGreaterThan(
          names.indexOf(firstName),
        );
      }
    });

    it('returns 401 without a session cookie', async () => {
      const response = await request(server())
        .get('/api/v1/asset-categories')
        .expect(401);

      expect((response.body as ErrorEnvelope).error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('PATCH /api/v1/asset-categories/:id', () => {
    it('renames a category and edits its description', async () => {
      const category = await createCategoryViaApi();
      const nextName = uniqueName('renamed');

      const response = await request(server())
        .patch(`/api/v1/asset-categories/${category.id}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ name: `  ${nextName}  `, description: '  Updated  ' })
        .expect(200);

      expect((response.body as CategoryResponse).category).toMatchObject({
        id: category.id,
        name: nextName,
        description: 'Updated',
      });

      const stored = await categories().findOneByOrFail({ id: category.id });
      expect(stored.name).toBe(nextName);
      expect(stored.description).toBe('Updated');
    });

    it('rejects renaming to an existing name with 409 CATEGORY_NAME_TAKEN', async () => {
      const existing = await createCategoryViaApi();
      const target = await createCategoryViaApi();

      const response = await request(server())
        .patch(`/api/v1/asset-categories/${target.id}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ name: existing.name })
        .expect(409);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'CATEGORY_NAME_TAKEN',
      );
      const stored = await categories().findOneByOrFail({ id: target.id });
      expect(stored.name).not.toBe(existing.name);
    });

    it('returns 404 CATEGORY_NOT_FOUND for an unknown id', async () => {
      const response = await request(server())
        .patch(`/api/v1/asset-categories/${randomUUID()}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ name: uniqueName('unknown') })
        .expect(404);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'CATEGORY_NOT_FOUND',
      );
    });
  });

  describe('DELETE /api/v1/asset-categories/:id', () => {
    it('permanently removes a category with no assets', async () => {
      const category = await createCategoryViaApi();

      await request(server())
        .delete(`/api/v1/asset-categories/${category.id}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .expect(204);

      expect(await categories().findOneBy({ id: category.id })).toBeNull();
    });

    it('refuses to delete a category referenced by an asset with 409 CATEGORY_IN_USE', async () => {
      const category = await createCategoryViaApi();

      const assetRepository = dataSource.getRepository(Asset);
      const asset = await assetRepository.save(
        assetRepository.create({
          name: `Categories in-use asset ${uniqueLabel('asset')}`,
          categoryId: category.id,
          location: { type: 'Point', coordinates: [46.6753, 24.7136] },
          photoPath: 'test/categories-in-use.jpg',
          createdByUserId: adminId,
        }),
      );
      assetIds.push(asset.id);

      const response = await request(server())
        .delete(`/api/v1/asset-categories/${category.id}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .expect(409);

      const error = (response.body as ErrorEnvelope).error;
      expect(error.code).toBe('CATEGORY_IN_USE');
      expect(error.message).toContain(category.name);
      expect(await categories().findOneBy({ id: category.id })).not.toBeNull();
    });

    it('returns 404 CATEGORY_NOT_FOUND for an unknown id', async () => {
      const response = await request(server())
        .delete(`/api/v1/asset-categories/${randomUUID()}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .expect(404);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'CATEGORY_NOT_FOUND',
      );
    });
  });

  describe('role denial', () => {
    it('blocks a Viewer from every mutating category endpoint with 403', async () => {
      const category = await createCategoryViaApi();

      const create = await request(server())
        .post('/api/v1/asset-categories')
        .set('Cookie', viewerCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ name: uniqueName('viewer-denied') })
        .expect(403);
      expect((create.body as ErrorEnvelope).error.code).toBe('NOT_AUTHORIZED');

      const update = await request(server())
        .patch(`/api/v1/asset-categories/${category.id}`)
        .set('Cookie', viewerCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ name: uniqueName('viewer-denied') })
        .expect(403);
      expect((update.body as ErrorEnvelope).error.code).toBe('NOT_AUTHORIZED');

      const remove = await request(server())
        .delete(`/api/v1/asset-categories/${category.id}`)
        .set('Cookie', viewerCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .expect(403);
      expect((remove.body as ErrorEnvelope).error.code).toBe('NOT_AUTHORIZED');

      expect(await categories().findOneBy({ id: category.id })).not.toBeNull();
    });
  });
});
