import 'reflect-metadata';

import {
  Body,
  Controller,
  Get,
  INestApplication,
  Module,
  Post,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import argon2 from 'argon2';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, In } from 'typeorm';
import { AppModule } from './../src/app.module';
import { Public } from './../src/common/decorators/public.decorator';
import { Roles } from './../src/common/decorators/roles.decorator';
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

/**
 * A tiny probe with one admin-only route and one public mutating route so the
 * global guards can be exercised before the real admin endpoints exist.
 */
@Controller('guards-probe')
class GuardsProbeController {
  @Get()
  @Roles('system_admin')
  adminOnly(): { ok: true } {
    return { ok: true };
  }

  @Post('echo')
  @Public()
  echo(@Body() body: Record<string, unknown>): Record<string, unknown> {
    return body;
  }
}

@Module({ controllers: [GuardsProbeController] })
class GuardsProbeModule {}

jest.setTimeout(30000);

const PASSWORD = 'guards-probe-password';
const NEW_PASSWORD = 'guards-probe-new-password';
const ALLOWED_ORIGIN = 'http://localhost:5173';
const FOREIGN_ORIGIN = 'https://evil.example';

const createdEmails: string[] = [];

function uniqueEmail(label: string): string {
  return `guards-e2e-${label}-${Date.now()}-${Math.random()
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

describe('Authorization, CSRF, and forced change (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  const server = () => app.getHttpServer();

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule, GuardsProbeModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    dataSource = app.get(DataSource);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.getRepository(User).delete({ email: In(createdEmails) });
    }

    await app?.close();
  });

  async function createUser(
    role: UserRole,
    mustChangePassword: boolean,
  ): Promise<{ id: string; email: string }> {
    const email = uniqueEmail(role);
    createdEmails.push(email);

    const repository = dataSource.getRepository(User);
    const user = await repository.save(
      repository.create({
        name: `Guards ${role} User`,
        email,
        passwordHash: await hash(PASSWORD),
        role,
        mustChangePassword,
      }),
    );

    return { id: user.id, email };
  }

  /** Signs in and returns the replayed `gw_session=...` cookie. */
  async function login(email: string): Promise<string> {
    const response = await request(server())
      .post('/api/v1/auth/login')
      .set('Origin', ALLOWED_ORIGIN)
      .send({ email, password: PASSWORD })
      .expect(200);

    return sessionCookieValue(response);
  }

  describe('session guard', () => {
    it('rejects a non-public endpoint without a session cookie', async () => {
      const response = await request(server())
        .get('/api/v1/guards-probe')
        .expect(401);

      expect((response.body as ErrorEnvelope).error.code).toBe('UNAUTHORIZED');
    });

    it('rejects an invalid session cookie', async () => {
      const response = await request(server())
        .get('/api/v1/auth/me')
        .set('Cookie', 'gw_session=not-a-valid-token')
        .expect(401);

      expect((response.body as ErrorEnvelope).error.code).toBe('UNAUTHORIZED');
    });

    it('allows the public health endpoint without a session', async () => {
      await request(server())
        .get('/api/v1/health')
        .expect(200)
        .expect({ status: 'ok' });
    });
  });

  describe('roles guard', () => {
    it('blocks a Viewer from an admin route and keeps the session valid', async () => {
      const viewer = await createUser(UserRole.Viewer, false);
      const cookie = await login(viewer.email);

      const blocked = await request(server())
        .get('/api/v1/guards-probe')
        .set('Cookie', cookie)
        .expect(403);
      expect((blocked.body as ErrorEnvelope).error.code).toBe('NOT_AUTHORIZED');

      const me = await request(server())
        .get('/api/v1/auth/me')
        .set('Cookie', cookie)
        .expect(200);
      expect((me.body as AuthResponse).user).toMatchObject({
        id: viewer.id,
        role: 'viewer',
      });
    });
  });

  describe('forced password change', () => {
    it('confines a must-change user to me, change-password, and logout', async () => {
      const admin = await createUser(UserRole.SystemAdmin, true);
      const cookie = await login(admin.email);

      // `/me` is allowed while confined.
      await request(server())
        .get('/api/v1/auth/me')
        .set('Cookie', cookie)
        .expect(200);

      // Any other endpoint is blocked with the specific code.
      const blocked = await request(server())
        .get('/api/v1/guards-probe')
        .set('Cookie', cookie)
        .expect(403);
      expect((blocked.body as ErrorEnvelope).error.code).toBe(
        'PASSWORD_CHANGE_REQUIRED',
      );

      // Changing the password is allowed and clears the restriction.
      await request(server())
        .patch('/api/v1/auth/password')
        .set('Cookie', cookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ newPassword: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })
        .expect(200);

      await request(server())
        .get('/api/v1/guards-probe')
        .set('Cookie', cookie)
        .expect(200)
        .expect({ ok: true });
    });

    it('allows a must-change user to sign out', async () => {
      const user = await createUser(UserRole.Viewer, true);
      const cookie = await login(user.email);

      await request(server())
        .post('/api/v1/auth/logout')
        .set('Cookie', cookie)
        .set('Origin', ALLOWED_ORIGIN)
        .expect(204);
    });
  });

  describe('CSRF origin guard', () => {
    it('passes a mutating request from an allowed origin', async () => {
      const response = await request(server())
        .post('/api/v1/guards-probe/echo')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ hello: 'world' })
        .expect(201);

      expect(response.body).toEqual({ hello: 'world' });
    });

    it('accepts an allowed Referer when the Origin header is absent', async () => {
      await request(server())
        .post('/api/v1/guards-probe/echo')
        .set('Referer', `${ALLOWED_ORIGIN}/assets/new`)
        .send({ hello: 'world' })
        .expect(201);
    });

    it('rejects a mutating request with no origin', async () => {
      const response = await request(server())
        .post('/api/v1/guards-probe/echo')
        .send({ hello: 'world' })
        .expect(403);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'CSRF_ORIGIN_REJECTED',
      );
    });

    it('rejects a mutating request from a foreign origin', async () => {
      const response = await request(server())
        .post('/api/v1/guards-probe/echo')
        .set('Origin', FOREIGN_ORIGIN)
        .send({ hello: 'world' })
        .expect(403);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'CSRF_ORIGIN_REJECTED',
      );
    });

    it('does not block a safe GET without an origin', async () => {
      await request(server())
        .get('/api/v1/health')
        .expect(200)
        .expect({ status: 'ok' });
    });
  });
});
