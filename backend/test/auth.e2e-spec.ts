import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import argon2 from 'argon2';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, In } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/main';
import { User, UserRole } from './../src/modules/users/entities/user.entity';

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: string[];
  };
}

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  mustChangePassword: boolean;
}

interface AuthResponse {
  user: AuthUser;
}

jest.setTimeout(30000);

const PASSWORD = 'correct-horse-battery';
const NEW_PASSWORD = 'a-brand-new-password';
const ALLOWED_ORIGIN = 'http://localhost:5173';
const createdEmails: string[] = [];

function uniqueEmail(label: string): string {
  return `auth-e2e-${label}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}@example.com`;
}

/** Returns the raw `Set-Cookie` entry for the session cookie. */
function sessionSetCookie(response: request.Response): string {
  const header = response.headers['set-cookie'] as
    string[] | string | undefined;
  const cookies = Array.isArray(header) ? header : header ? [header] : [];
  const sessionCookie = cookies.find((cookie) =>
    cookie.startsWith('gw_session='),
  );

  if (!sessionCookie) {
    throw new Error('The gw_session cookie was not set');
  }

  return sessionCookie;
}

/** Returns `gw_session=...` so it can be replayed in a `Cookie` header. */
function sessionCookieValue(response: request.Response): string {
  return sessionSetCookie(response).split(';')[0];
}

async function hash(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

describe('Authentication (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let loginUserId: string;
  let passwordUserId: string;
  let loginEmail: string;
  let passwordEmail: string;

  const server = () => app.getHttpServer();

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    dataSource = app.get(DataSource);

    loginEmail = uniqueEmail('login');
    passwordEmail = uniqueEmail('password');
    createdEmails.push(loginEmail, passwordEmail);

    const repository = dataSource.getRepository(User);

    const loginUser = await repository.save(
      repository.create({
        name: 'Auth Login User',
        email: loginEmail,
        passwordHash: await hash(PASSWORD),
        role: UserRole.Viewer,
        mustChangePassword: true,
      }),
    );
    loginUserId = loginUser.id;

    const passwordUser = await repository.save(
      repository.create({
        name: 'Auth Password User',
        email: passwordEmail,
        passwordHash: await hash(PASSWORD),
        role: UserRole.Viewer,
        mustChangePassword: true,
      }),
    );
    passwordUserId = passwordUser.id;
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.getRepository(User).delete({ email: In(createdEmails) });
    }

    await app?.close();
  });

  describe('POST /api/v1/auth/login', () => {
    it('sets an HTTP-only session cookie and returns the user without credentials', async () => {
      const response = await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email: loginEmail, password: PASSWORD })
        .expect(200);

      const setCookie = sessionSetCookie(response);
      expect(setCookie).toContain('HttpOnly');
      expect(setCookie).toMatch(/SameSite=Lax/i);
      expect(setCookie).toContain('Path=/');

      const maxAge = Number(setCookie.match(/Max-Age=(\d+)/i)?.[1]);
      expect(maxAge).toBeGreaterThanOrEqual(400 * 24 * 60 * 60 - 10);

      const token = sessionCookieValue(response).replace('gw_session=', '');
      const body = response.body as AuthResponse;

      expect(body.user).toMatchObject({
        id: loginUserId,
        name: 'Auth Login User',
        email: loginEmail,
        role: 'viewer',
        mustChangePassword: true,
      });
      expect(body.user).not.toHaveProperty('password');
      expect(body.user).not.toHaveProperty('passwordHash');
      expect(JSON.stringify(body)).not.toContain(PASSWORD);
      expect(JSON.stringify(body)).not.toContain(token);
    });

    it('rejects a wrong password with the generic error and no user data', async () => {
      const response = await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email: loginEmail, password: 'not-the-password' })
        .expect(401);

      const body = response.body as ErrorEnvelope & { user?: unknown };

      expect(body.error.code).toBe('INVALID_CREDENTIALS');
      expect(body.user).toBeUndefined();
      expect(response.headers['set-cookie']).toBeUndefined();
    });

    it('rejects an unknown email with the same generic error', async () => {
      const response = await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email: uniqueEmail('missing'), password: PASSWORD })
        .expect(401);

      const body = response.body as ErrorEnvelope & { user?: unknown };

      expect(body.error.code).toBe('INVALID_CREDENTIALS');
      expect(body.user).toBeUndefined();
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('restores the signed-in user from the session cookie', async () => {
      const login = await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email: loginEmail, password: PASSWORD })
        .expect(200);

      const me = await request(server())
        .get('/api/v1/auth/me')
        .set('Cookie', sessionCookieValue(login))
        .expect(200);

      expect((me.body as AuthResponse).user).toMatchObject({
        id: loginUserId,
        email: loginEmail,
        role: 'viewer',
      });
    });

    it("treats a deleted user's JWT as unauthenticated", async () => {
      const email = uniqueEmail('deleted');
      createdEmails.push(email);

      const repository = dataSource.getRepository(User);
      const victim = await repository.save(
        repository.create({
          name: 'Deleted User',
          email,
          passwordHash: await hash(PASSWORD),
          role: UserRole.Viewer,
          mustChangePassword: false,
        }),
      );

      const login = await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email, password: PASSWORD })
        .expect(200);

      await repository.delete({ id: victim.id });

      const me = await request(server())
        .get('/api/v1/auth/me')
        .set('Cookie', sessionCookieValue(login))
        .expect(401);

      expect((me.body as ErrorEnvelope).error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('clears the session cookie and returns 204', async () => {
      const login = await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email: loginEmail, password: PASSWORD })
        .expect(200);

      const response = await request(server())
        .post('/api/v1/auth/logout')
        .set('Cookie', sessionCookieValue(login))
        .set('Origin', ALLOWED_ORIGIN)
        .expect(204);

      const setCookie = sessionSetCookie(response);
      expect(setCookie).toMatch(/gw_session=;/);
      expect(setCookie).toMatch(/Expires=Thu, 01 Jan 1970/i);
    });
  });

  describe('PATCH /api/v1/auth/password', () => {
    async function loginAsPasswordUser(): Promise<string> {
      const login = await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email: passwordEmail, password: PASSWORD })
        .expect(200);

      return sessionCookieValue(login);
    }

    it('rejects an empty new password with its named code', async () => {
      const cookie = await loginAsPasswordUser();

      const response = await request(server())
        .patch('/api/v1/auth/password')
        .set('Cookie', cookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ newPassword: '', confirmPassword: '' })
        .expect(400);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'PASSWORD_REQUIRED',
      );
    });

    it('rejects a mismatched confirmation with its named code', async () => {
      const cookie = await loginAsPasswordUser();

      const response = await request(server())
        .patch('/api/v1/auth/password')
        .set('Cookie', cookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ newPassword: NEW_PASSWORD, confirmPassword: 'different' })
        .expect(400);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'PASSWORD_MISMATCH',
      );
    });

    it('rejects a password equal to the current one with its named code', async () => {
      const cookie = await loginAsPasswordUser();

      const response = await request(server())
        .patch('/api/v1/auth/password')
        .set('Cookie', cookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ newPassword: PASSWORD, confirmPassword: PASSWORD })
        .expect(400);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'PASSWORD_UNCHANGED',
      );
    });

    it('stores a valid new password as Argon2id, clears the flag, and keeps the session', async () => {
      const cookie = await loginAsPasswordUser();

      const response = await request(server())
        .patch('/api/v1/auth/password')
        .set('Cookie', cookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ newPassword: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })
        .expect(200);

      expect((response.body as AuthResponse).user).toMatchObject({
        id: passwordUserId,
        email: passwordEmail,
        mustChangePassword: false,
      });

      const stored = await dataSource
        .getRepository(User)
        .findOneByOrFail({ id: passwordUserId });

      expect(stored.mustChangePassword).toBe(false);
      expect(await argon2.verify(stored.passwordHash, NEW_PASSWORD)).toBe(true);
      expect(await argon2.verify(stored.passwordHash, PASSWORD)).toBe(false);
      expect(stored.passwordHash).not.toContain(NEW_PASSWORD);

      // The existing session stays valid and reflects the cleared flag.
      const me = await request(server())
        .get('/api/v1/auth/me')
        .set('Cookie', cookie)
        .expect(200);
      expect((me.body as AuthResponse).user.mustChangePassword).toBe(false);

      // The new password signs in; the old one no longer does.
      await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email: passwordEmail, password: NEW_PASSWORD })
        .expect(200);
      await request(server())
        .post('/api/v1/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email: passwordEmail, password: PASSWORD })
        .expect(401);
    });
  });
});
