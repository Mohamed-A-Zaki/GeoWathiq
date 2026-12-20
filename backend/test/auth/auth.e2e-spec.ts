import 'reflect-metadata';

import { Controller, Get, INestApplication, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { Roles } from '../../src/common/decorators/roles.decorator';
import { configureApp } from '../../src/main';
import { AuthClock } from '../../src/modules/auth/auth-clock';
import { PasswordHasher } from '../../src/modules/auth/password-hasher.service';
import { SignInThrottle } from '../../src/modules/auth/sign-in-throttle';
import {
  UsersService,
  type AccountRecord,
} from '../../src/modules/users/users.service';

const ORIGIN = 'http://localhost:5173';
const PASSWORD = 'CorrectHorse1';
const WRONG_PASSWORD = 'WrongHorse1';
const BASE_TIME = new Date('2026-12-17T08:00:00.000Z');
const BASE_SECONDS = Math.floor(BASE_TIME.getTime() / 1000);
const IDLE_SECONDS = 30 * 60;
const ABSOLUTE_SECONDS = 8 * 60 * 60;
const TOUCH_INTERVAL_SECONDS = 300;

const ADMIN_ID = '0192f0c4-0000-7000-8000-000000000001';
const VIEWER_ID = '0192f0c4-0000-7000-8000-000000000002';
const INACTIVE_ID = '0192f0c4-0000-7000-8000-000000000003';

interface ErrorDetail {
  field: string;
  code: string;
  message: string;
}

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: ErrorDetail[];
  };
}

interface SessionClaims {
  sub: string;
  role: string;
  iat: number;
  abs: number;
  exp: number;
}

const UNAUTHORIZED_BODY = {
  error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
};

const INVALID_CREDENTIALS_BODY = {
  error: {
    code: 'INVALID_CREDENTIALS',
    message: 'Invalid username or password',
  },
};

const NOT_AUTHORIZED_BODY = {
  error: { code: 'NOT_AUTHORIZED', message: 'Not authorized' },
};

const TOO_MANY_ATTEMPTS_BODY = {
  error: {
    code: 'TOO_MANY_ATTEMPTS',
    message: 'Too many sign-in attempts',
  },
};

@Controller('auth-probe')
class AuthProbeController {
  @Get('admin-only')
  @Roles('system_admin')
  adminOnly(): { ok: true; area: 'admin' } {
    return { ok: true, area: 'admin' };
  }

  @Get('authenticated')
  authenticated(): { ok: true } {
    return { ok: true };
  }
}

@Module({ controllers: [AuthProbeController] })
class AuthProbeModule {}

class InMemoryUsersService {
  private readonly accounts = new Map<string, AccountRecord>();

  findById(id: string): Promise<AccountRecord | null> {
    const account = this.accounts.get(id);
    return Promise.resolve(account ? { ...account } : null);
  }

  findByUsernameLower(usernameLower: string): Promise<AccountRecord | null> {
    for (const account of this.accounts.values()) {
      if (account.username.toLowerCase() === usernameLower) {
        return Promise.resolve({ ...account });
      }
    }
    return Promise.resolve(null);
  }

  put(account: AccountRecord): void {
    this.accounts.set(account.id, { ...account });
  }

  update(id: string, changes: Partial<AccountRecord>): void {
    const account = this.accounts.get(id);
    if (!account) {
      throw new Error(`Missing test account: ${id}`);
    }
    this.accounts.set(id, { ...account, ...changes });
  }

  clear(): void {
    this.accounts.clear();
  }
}

class TestClock {
  private currentMs = BASE_TIME.getTime();

  now(): Date {
    return new Date(this.currentMs);
  }

  reset(): void {
    this.currentMs = BASE_TIME.getTime();
  }

  advanceSeconds(seconds: number): void {
    this.currentMs += seconds * 1000;
  }
}

function dataSourceStub(): Record<string, unknown> {
  return {
    isInitialized: true,
    manager: {},
    initialize: () => Promise.resolve(),
    destroy: () => Promise.resolve(),
    query: () => Promise.resolve([{ '?column?': 1 }]),
  };
}

async function buildApp(
  clock: TestClock,
  users: InMemoryUsersService,
): Promise<INestApplication<App>> {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule, AuthProbeModule],
  })
    .overrideProvider(DataSource)
    .useValue(dataSourceStub())
    .overrideProvider(UsersService)
    .useValue(users)
    .overrideProvider(AuthClock)
    .useValue(clock)
    .compile();

  const app = moduleFixture.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

function headerValues(response: { headers: unknown }, name: string): string[] {
  const headers = response.headers as Record<string, unknown>;
  const raw = headers[name];
  if (Array.isArray(raw)) {
    const values: string[] = [];
    for (const entry of raw as unknown[]) {
      if (typeof entry === 'string') {
        values.push(entry);
      }
    }
    return values;
  }
  return typeof raw === 'string' ? [raw] : [];
}

function sessionSetCookie(response: { headers: unknown }): string | undefined {
  return headerValues(response, 'set-cookie').find((value) =>
    value.startsWith('gw_session='),
  );
}

function cookiePair(setCookieHeader: string): string {
  return setCookieHeader.split(';')[0];
}

function tokenFromSetCookie(setCookieHeader: string): string {
  return cookiePair(setCookieHeader).slice('gw_session='.length);
}

function cookieAttributes(setCookieHeader: string): string[] {
  return setCookieHeader
    .split(';')
    .slice(1)
    .map((part) => part.trim());
}

function decodeSessionClaims(setCookieHeader: string): SessionClaims {
  const token = tokenFromSetCookie(setCookieHeader);
  const segments = token.split('.');
  expect(segments).toHaveLength(3);
  const encodedPayload = segments[1].replace(/-/g, '+').replace(/_/g, '/');
  const payload = Buffer.from(encodedPayload, 'base64').toString('utf8');
  return JSON.parse(payload) as SessionClaims;
}

function readLogLines(logDir: string): Record<string, unknown>[] {
  let names: string[];
  try {
    names = readdirSync(logDir).filter((name) => name.endsWith('.log'));
  } catch {
    return [];
  }

  const lines: Record<string, unknown>[] = [];
  for (const name of names) {
    const content = readFileSync(join(logDir, name), 'utf8');
    for (const rawLine of content.split('\n')) {
      if (rawLine.trim().length > 0) {
        lines.push(JSON.parse(rawLine) as Record<string, unknown>);
      }
    }
  }
  return lines;
}

function readRawLogs(logDir: string): string {
  try {
    return readdirSync(logDir)
      .filter((name) => name.endsWith('.log'))
      .map((name) => readFileSync(join(logDir, name), 'utf8'))
      .join('\n');
  } catch {
    return '';
  }
}

function linesForRequest(
  logDir: string,
  requestId: string,
): Record<string, unknown>[] {
  return readLogLines(logDir).filter((line) => line.requestId === requestId);
}

describe('Auth and session backend (e2e)', () => {
  let app: INestApplication<App>;
  let clock: TestClock;
  let users: InMemoryUsersService;
  let passwordHash: string;
  let logDir: string;

  function seedAccounts(): void {
    users.put({
      id: ADMIN_ID,
      name: 'System Admin',
      username: 'Admin.User',
      passwordHash,
      role: 'system_admin',
      status: 'active',
    });
    users.put({
      id: VIEWER_ID,
      name: 'Read Only Viewer',
      username: 'Viewer.One',
      passwordHash,
      role: 'viewer',
      status: 'active',
    });
    users.put({
      id: INACTIVE_ID,
      name: 'Inactive User',
      username: 'Inactive.User',
      passwordHash,
      role: 'viewer',
      status: 'inactive',
    });
  }

  async function obtainSession(
    username = 'admin.user',
    password = PASSWORD,
  ): Promise<{ cookie: string; setCookie: string }> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('Origin', ORIGIN)
      .send({ username, password })
      .expect(200);
    const setCookie = sessionSetCookie(response);
    if (!setCookie) {
      throw new Error('Expected a session cookie');
    }
    return { cookie: cookiePair(setCookie), setCookie };
  }

  function getMe(cookie?: string): request.Test {
    const testRequest = request(app.getHttpServer()).get('/api/v1/auth/me');
    return cookie ? testRequest.set('Cookie', cookie) : testRequest;
  }

  function getAdminProbe(cookie?: string): request.Test {
    const testRequest = request(app.getHttpServer()).get(
      '/api/v1/auth-probe/admin-only',
    );
    return cookie ? testRequest.set('Cookie', cookie) : testRequest;
  }

  beforeAll(async () => {
    logDir = mkdtempSync(join(tmpdir(), 'geowathiq-auth-logs-'));
    process.env.LOG_DIR = logDir;
    clock = new TestClock();
    users = new InMemoryUsersService();
    app = await buildApp(clock, users);
    passwordHash = await app.get(PasswordHasher).hash(PASSWORD);
  });

  afterAll(async () => {
    await app.close();
    rmSync(logDir, { recursive: true, force: true });
  });

  beforeEach(() => {
    clock.reset();
    users.clear();
    seedAccounts();
    app.get(SignInThrottle).reset();
  });

  describe('POST /api/v1/auth/sign-in', () => {
    it('signs in with any username letter case and an exact case-sensitive password, setting an HttpOnly SameSite=Lax cookie without secrets', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'ADMIN.USER', password: PASSWORD })
        .expect(200);

      expect(response.body).toEqual({
        user: {
          id: ADMIN_ID,
          name: 'System Admin',
          username: 'Admin.User',
          role: 'system_admin',
          status: 'active',
        },
      });

      const serializedBody = JSON.stringify(response.body);
      expect(serializedBody).not.toContain(PASSWORD);
      expect(serializedBody).not.toContain('$argon2');
      expect(serializedBody).not.toMatch(/passwordHash|password_hash|eyJ/);

      const setCookie = sessionSetCookie(response);
      expect(setCookie).toBeDefined();
      const header = setCookie ?? '';
      const attributes = cookieAttributes(header);
      expect(attributes).toContain('HttpOnly');
      expect(attributes).toContain('SameSite=Lax');
      expect(attributes).toContain('Path=/');
      expect(attributes).toContain(`Max-Age=${IDLE_SECONDS}`);
      expect(attributes).not.toContain('Secure');

      const token = tokenFromSetCookie(header);
      expect(token.split('.')).toHaveLength(3);
      const claims = decodeSessionClaims(header);
      expect(Object.keys(claims).sort()).toEqual([
        'abs',
        'exp',
        'iat',
        'role',
        'sub',
      ]);
      expect(claims).toEqual({
        sub: ADMIN_ID,
        role: 'system_admin',
        iat: BASE_SECONDS,
        abs: BASE_SECONDS + ABSOLUTE_SECONDS,
        exp: BASE_SECONDS + IDLE_SECONDS,
      });

      const requestId = response.headers['x-request-id'];
      const lines = linesForRequest(logDir, requestId);
      expect(
        lines.some(
          (line) =>
            line.event === 'sign_in_succeeded' &&
            line.category === 'security' &&
            line.actorId === ADMIN_ID &&
            line.actorRole === 'system_admin' &&
            line.username === 'admin.user' &&
            line.statusCode === 200,
        ),
      ).toBe(true);

      const rawLogs = readRawLogs(logDir);
      expect(rawLogs).not.toContain(PASSWORD);
      expect(rawLogs).not.toContain(passwordHash);
      expect(rawLogs).not.toContain(token);

      const lowered = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'admin.user', password: PASSWORD.toLowerCase() })
        .expect(401);
      expect(lowered.body).toEqual(INVALID_CREDENTIALS_BODY);
    });

    it('returns the same generic 401 INVALID_CREDENTIALS for unknown username, wrong password, and inactive account', async () => {
      const unknown = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'missing.user', password: PASSWORD })
        .expect(401);
      const wrongPassword = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'admin.user', password: WRONG_PASSWORD })
        .expect(401);
      const inactive = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'inactive.user', password: PASSWORD })
        .expect(401);

      for (const response of [unknown, wrongPassword, inactive]) {
        expect(response.body).toEqual(INVALID_CREDENTIALS_BODY);
        expect(sessionSetCookie(response)).toBeUndefined();
        expect(JSON.stringify(response.body)).not.toMatch(
          /unknown|inactive|disabled|missing\.user|Admin\.User/i,
        );
      }
      expect(unknown.body).toEqual(wrongPassword.body);
      expect(inactive.body).toEqual(wrongPassword.body);
    });

    it('validates the sign-in payload with field-level codes and never echoes the password or unknown fields', async () => {
      const invalid = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'ab', password: 'short' })
        .expect(400);

      const body = invalid.body as ErrorEnvelope;
      expect(body.error.code).toBe('VALIDATION_FAILED');
      const fields = (body.error.details ?? []).map((detail) => detail.field);
      expect(fields).toEqual(expect.arrayContaining(['username', 'password']));
      const serialized = JSON.stringify(invalid.body);
      expect(serialized).not.toContain('short');
      expect(serialized).not.toMatch(/"ab"/);

      const extraField = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({
          username: 'admin.user',
          password: PASSWORD,
          rememberMe: true,
        })
        .expect(400);
      const extraBody = extraField.body as ErrorEnvelope;
      expect(extraBody.error.code).toBe('VALIDATION_FAILED');
      expect(extraBody.error.details).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'rememberMe',
            code: 'UNKNOWN_FIELD',
          }),
        ]),
      );
      expect(JSON.stringify(extraField.body)).not.toContain(PASSWORD);
    });
  });

  describe('GET /api/v1/auth/me and session lifetime', () => {
    it('returns flat account fields from the database for an authenticated request', async () => {
      const { cookie } = await obtainSession('viewer.one');

      const response = await getMe(cookie).expect(200);
      expect(response.body).toEqual({
        id: VIEWER_ID,
        name: 'Read Only Viewer',
        username: 'Viewer.One',
        role: 'viewer',
        status: 'active',
      });
      expect(headerValues(response, 'set-cookie')).toHaveLength(0);
    });

    it('rejects the session after more than 30 idle minutes without a request', async () => {
      const { cookie } = await obtainSession('admin.user');
      clock.advanceSeconds(IDLE_SECONDS + 1);

      const response = await getMe(cookie).expect(401);
      expect(response.body).toEqual(UNAUTHORIZED_BODY);
    });

    it('refreshes the cookie only after the 300-second touch interval, preserves the absolute cap, and extends idle time on activity', async () => {
      const initial = await obtainSession('admin.user');

      clock.advanceSeconds(TOUCH_INTERVAL_SECONDS - 1);
      const beforeTouch = await getMe(initial.cookie).expect(200);
      expect(headerValues(beforeTouch, 'set-cookie')).toHaveLength(0);

      clock.advanceSeconds(1);
      const firstRefresh = await getMe(initial.cookie).expect(200);
      const firstSetCookie = sessionSetCookie(firstRefresh);
      expect(firstSetCookie).toBeDefined();
      expect(tokenFromSetCookie(firstSetCookie ?? '')).not.toBe(
        tokenFromSetCookie(initial.setCookie),
      );
      expect(cookieAttributes(firstSetCookie ?? '')).toContain(
        `Max-Age=${IDLE_SECONDS}`,
      );
      expect(decodeSessionClaims(firstSetCookie ?? '')).toMatchObject({
        sub: ADMIN_ID,
        role: 'system_admin',
        iat: BASE_SECONDS + 300,
        abs: BASE_SECONDS + ABSOLUTE_SECONDS,
        exp: BASE_SECONDS + 300 + IDLE_SECONDS,
      });

      let cookie = cookiePair(firstSetCookie ?? '');
      clock.advanceSeconds(TOUCH_INTERVAL_SECONDS - 1);
      const afterFirstRefresh = await getMe(cookie).expect(200);
      expect(headerValues(afterFirstRefresh, 'set-cookie')).toHaveLength(0);

      clock.advanceSeconds(1);
      const secondRefresh = await getMe(cookie).expect(200);
      const secondSetCookie = sessionSetCookie(secondRefresh);
      expect(secondSetCookie).toBeDefined();
      expect(decodeSessionClaims(secondSetCookie ?? '')).toMatchObject({
        sub: ADMIN_ID,
        role: 'system_admin',
        iat: BASE_SECONDS + 600,
        abs: BASE_SECONDS + ABSOLUTE_SECONDS,
        exp: BASE_SECONDS + 600 + IDLE_SECONDS,
      });

      cookie = cookiePair(secondSetCookie ?? '');
      // The original cookie would have expired at 30 minutes; ongoing
      // activity keeps the session alive past that point.
      clock.advanceSeconds(1700);
      const extended = await getMe(cookie).expect(200);
      const extendedSetCookie = sessionSetCookie(extended);
      expect(extendedSetCookie).toBeDefined();
      expect(decodeSessionClaims(extendedSetCookie ?? '')).toMatchObject({
        sub: ADMIN_ID,
        role: 'system_admin',
        iat: BASE_SECONDS + 2300,
        abs: BASE_SECONDS + ABSOLUTE_SECONDS,
        exp: BASE_SECONDS + 2300 + IDLE_SECONDS,
      });

      const extendedCookie = cookiePair(extendedSetCookie ?? '');
      clock.advanceSeconds(IDLE_SECONDS + 1);
      await getMe(extendedCookie).expect(401);
    });

    it('caps sliding refresh and session validity at the original 8-hour absolute expiry', async () => {
      const initial = await obtainSession('viewer.one');
      let cookie = initial.cookie;
      let lastSetCookie = initial.setCookie;

      for (let step = 1; step <= 23; step += 1) {
        clock.advanceSeconds(20 * 60);
        const response = await getMe(cookie).expect(200);
        const setCookie = sessionSetCookie(response);
        expect(setCookie).toBeDefined();
        cookie = cookiePair(setCookie ?? '');
        lastSetCookie = setCookie ?? '';
      }

      // 23 * 20 minutes = 7 hours 40 minutes; 20 minutes remain until 8 hours.
      const claims = decodeSessionClaims(lastSetCookie);
      expect(claims).toMatchObject({
        sub: VIEWER_ID,
        role: 'viewer',
        iat: BASE_SECONDS + 23 * 20 * 60,
        abs: BASE_SECONDS + ABSOLUTE_SECONDS,
        exp: BASE_SECONDS + ABSOLUTE_SECONDS,
      });
      expect(cookieAttributes(lastSetCookie)).toContain('Max-Age=1200');

      clock.advanceSeconds(1199);
      const nearExpiry = await getMe(cookie).expect(200);
      expect(headerValues(nearExpiry, 'set-cookie')).toHaveLength(0);

      clock.advanceSeconds(1);
      const afterAbsoluteExpiry = await getMe(cookie).expect(401);
      expect(afterAbsoluteExpiry.body).toEqual(UNAUTHORIZED_BODY);
    });

    it('rejects missing, malformed, and tampered session cookies with 401 UNAUTHORIZED', async () => {
      const missing = await getMe().expect(401);
      expect(missing.body).toEqual(UNAUTHORIZED_BODY);

      const { cookie } = await obtainSession('admin.user');
      const [name, token] = cookie.split('=');
      const tampered = await getMe(`${name}=${token}x`).expect(401);
      expect(tampered.body).toEqual(UNAUTHORIZED_BODY);

      const malformed = await getMe('gw_session=not-a-jwt').expect(401);
      expect(malformed.body).toEqual(UNAUTHORIZED_BODY);
    });
  });

  describe('Per-request account reload and role guards', () => {
    it('rejects a disabled account on its next protected request', async () => {
      const { cookie } = await obtainSession('viewer.one');
      await getMe(cookie).expect(200);

      users.update(VIEWER_ID, { status: 'inactive' });

      const response = await getMe(cookie).expect(401);
      expect(response.body).toEqual(UNAUTHORIZED_BODY);

      const requestId = response.headers['x-request-id'];
      const lines = linesForRequest(logDir, requestId);
      expect(
        lines.some(
          (line) =>
            line.event === 'session_rejected' &&
            line.category === 'security' &&
            line.reason === 'inactive_account' &&
            line.statusCode === 401 &&
            line.errorCode === 'UNAUTHORIZED',
        ),
      ).toBe(true);
    });

    it('applies a changed database role on the next protected request regardless of the token role', async () => {
      const { cookie, setCookie } = await obtainSession('viewer.one');
      expect(decodeSessionClaims(setCookie).role).toBe('viewer');

      const forbidden = await getAdminProbe(cookie).expect(403);
      expect(forbidden.body).toEqual(NOT_AUTHORIZED_BODY);

      const meBefore = await getMe(cookie).expect(200);
      expect(meBefore.body).toMatchObject({ id: VIEWER_ID, role: 'viewer' });

      users.update(VIEWER_ID, { role: 'system_admin' });

      const allowed = await getAdminProbe(cookie).expect(200);
      expect(allowed.body).toEqual({ ok: true, area: 'admin' });
      const meAfter = await getMe(cookie).expect(200);
      expect(meAfter.body).toMatchObject({
        id: VIEWER_ID,
        role: 'system_admin',
        status: 'active',
      });
    });

    it('returns 401 without a session and 403 for an authenticated Viewer on an admin-only route', async () => {
      const unauthenticated = await getAdminProbe().expect(401);
      expect(unauthenticated.body).toEqual(UNAUTHORIZED_BODY);

      const requestId = unauthenticated.headers['x-request-id'];
      expect(
        linesForRequest(logDir, requestId).some(
          (line) =>
            line.event === 'session_rejected' &&
            line.category === 'security' &&
            line.reason === 'missing_session' &&
            line.statusCode === 401 &&
            line.errorCode === 'UNAUTHORIZED',
        ),
      ).toBe(true);

      const viewer = await obtainSession('viewer.one');
      const viewerForbidden = await getAdminProbe(viewer.cookie).expect(403);
      expect(viewerForbidden.body).toEqual(NOT_AUTHORIZED_BODY);

      const forbiddenRequestId = viewerForbidden.headers['x-request-id'];
      expect(
        linesForRequest(logDir, forbiddenRequestId).some(
          (line) =>
            line.event === 'authorization_forbidden' &&
            line.category === 'security' &&
            line.statusCode === 403 &&
            line.errorCode === 'NOT_AUTHORIZED' &&
            line.actorId === VIEWER_ID &&
            line.actorRole === 'viewer',
        ),
      ).toBe(true);

      const authenticatedProbe = await request(app.getHttpServer())
        .get('/api/v1/auth-probe/authenticated')
        .set('Cookie', viewer.cookie)
        .expect(200);
      expect(authenticatedProbe.body).toEqual({ ok: true });

      const admin = await obtainSession('admin.user');
      const adminAllowed = await getAdminProbe(admin.cookie).expect(200);
      expect(adminAllowed.body).toEqual({ ok: true, area: 'admin' });
    });
  });

  describe('POST /api/v1/auth/sign-out', () => {
    it('returns 204 and clears the session cookie with Max-Age=0 and matching attributes for a valid session', async () => {
      const { cookie } = await obtainSession('viewer.one');

      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-out')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(204);
      expect(response.text).toBe('');

      const setCookie = sessionSetCookie(response);
      expect(setCookie).toBeDefined();
      expect(tokenFromSetCookie(setCookie ?? '')).toBe('');
      const attributes = cookieAttributes(setCookie ?? '');
      expect(attributes).toEqual(
        expect.arrayContaining([
          'Max-Age=0',
          'Path=/',
          'HttpOnly',
          'SameSite=Lax',
        ]),
      );
      expect(attributes).not.toContain('Secure');

      // Sign-out is stateless cookie clearing; after the browser discards the
      // cookie the next protected request has no session.
      const nextRequest = await getMe().expect(401);
      expect(nextRequest.body).toEqual(UNAUTHORIZED_BODY);
    });

    it('clears an expired or invalid cookie harmlessly with 204', async () => {
      const withoutCookie = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-out')
        .set('Origin', ORIGIN)
        .expect(204);
      expect(sessionSetCookie(withoutCookie)).toBeDefined();

      const invalidCookie = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-out')
        .set('Origin', ORIGIN)
        .set('Cookie', 'gw_session=expired-or-invalid')
        .expect(204);
      const setCookie = sessionSetCookie(invalidCookie);
      expect(setCookie).toBeDefined();
      expect(cookieAttributes(setCookie ?? '')).toContain('Max-Age=0');
    });

    it('rejects mutating auth routes without an allowed Origin with 403 CSRF_ORIGIN_REJECTED', async () => {
      const signIn = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .send({ username: 'admin.user', password: PASSWORD })
        .expect(403);
      expect((signIn.body as ErrorEnvelope).error.code).toBe(
        'CSRF_ORIGIN_REJECTED',
      );
      expect(sessionSetCookie(signIn)).toBeUndefined();

      const { cookie } = await obtainSession('viewer.one');
      const signOut = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-out')
        .set('Cookie', cookie)
        .expect(403);
      expect((signOut.body as ErrorEnvelope).error.code).toBe(
        'CSRF_ORIGIN_REJECTED',
      );
      expect(headerValues(signOut, 'set-cookie')).toHaveLength(0);

      const foreignOrigin = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-out')
        .set('Origin', 'https://evil.example')
        .set('Cookie', cookie)
        .expect(403);
      expect((foreignOrigin.body as ErrorEnvelope).error.code).toBe(
        'CSRF_ORIGIN_REJECTED',
      );
    });
  });

  describe('Sign-in throttling', () => {
    it('returns 429 TOO_MANY_ATTEMPTS on the 11th failure within 15 minutes for the same lower(username) and IP without revealing account existence', async () => {
      for (let attempt = 1; attempt <= 10; attempt += 1) {
        const response = await request(app.getHttpServer())
          .post('/api/v1/auth/sign-in')
          .set('Origin', ORIGIN)
          .send({ username: 'VIEWER.ONE', password: WRONG_PASSWORD })
          .expect(401);
        expect(response.body).toEqual(INVALID_CREDENTIALS_BODY);
      }

      const blocked = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'viewer.one', password: PASSWORD })
        .expect(429);
      expect(blocked.body).toEqual(TOO_MANY_ATTEMPTS_BODY);
      expect(sessionSetCookie(blocked)).toBeUndefined();

      const requestId = blocked.headers['x-request-id'];
      expect(
        linesForRequest(logDir, requestId).some(
          (line) =>
            line.event === 'sign_in_throttled' &&
            line.category === 'security' &&
            line.level === 'warn' &&
            line.statusCode === 429 &&
            line.errorCode === 'TOO_MANY_ATTEMPTS' &&
            line.username === 'viewer.one',
        ),
      ).toBe(true);
      expect(JSON.stringify(blocked.body)).not.toContain(PASSWORD);

      for (let attempt = 1; attempt <= 10; attempt += 1) {
        const response = await request(app.getHttpServer())
          .post('/api/v1/auth/sign-in')
          .set('Origin', ORIGIN)
          .send({ username: 'ghost.user', password: PASSWORD })
          .expect(401);
        expect(response.body).toEqual(INVALID_CREDENTIALS_BODY);
      }
      const blockedUnknown = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'ghost.user', password: PASSWORD })
        .expect(429);
      expect(blockedUnknown.body).toEqual(blocked.body);
    });

    it('clears on success, isolates usernames, and expires the lockout after 15 minutes', async () => {
      for (let attempt = 1; attempt <= 9; attempt += 1) {
        await request(app.getHttpServer())
          .post('/api/v1/auth/sign-in')
          .set('Origin', ORIGIN)
          .send({ username: 'viewer.one', password: WRONG_PASSWORD })
          .expect(401);
      }

      const successful = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'viewer.one', password: PASSWORD })
        .expect(200);
      expect(sessionSetCookie(successful)).toBeDefined();

      for (let attempt = 1; attempt <= 10; attempt += 1) {
        await request(app.getHttpServer())
          .post('/api/v1/auth/sign-in')
          .set('Origin', ORIGIN)
          .send({ username: 'viewer.one', password: WRONG_PASSWORD })
          .expect(401);
      }
      await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'viewer.one', password: PASSWORD })
        .expect(429);

      const otherUsername = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'admin.user', password: PASSWORD })
        .expect(200);
      expect(sessionSetCookie(otherUsername)).toBeDefined();

      clock.advanceSeconds(15 * 60 - 1);
      await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'viewer.one', password: PASSWORD })
        .expect(429);

      clock.advanceSeconds(2);
      const afterWindow = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'viewer.one', password: PASSWORD })
        .expect(200);
      expect(sessionSetCookie(afterWindow)).toBeDefined();
    });
  });

  describe('COOKIE_SECURE configuration', () => {
    it('adds Secure to session and clearing cookies when COOKIE_SECURE=true', async () => {
      const previous = process.env.COOKIE_SECURE;
      process.env.COOKIE_SECURE = 'true';
      const secureClock = new TestClock();
      const secureUsers = new InMemoryUsersService();
      secureUsers.put({
        id: ADMIN_ID,
        name: 'System Admin',
        username: 'Admin.User',
        passwordHash,
        role: 'system_admin',
        status: 'active',
      });
      let secureApp: INestApplication<App> | undefined;

      try {
        secureApp = await buildApp(secureClock, secureUsers);
        const signIn = await request(secureApp.getHttpServer())
          .post('/api/v1/auth/sign-in')
          .set('Origin', ORIGIN)
          .send({ username: 'admin.user', password: PASSWORD })
          .expect(200);
        const setCookie = sessionSetCookie(signIn);
        expect(setCookie).toBeDefined();
        const attributes = cookieAttributes(setCookie ?? '');
        expect(attributes).toContain('Secure');
        expect(attributes).toContain('HttpOnly');
        expect(attributes).toContain('SameSite=Lax');

        const signOut = await request(secureApp.getHttpServer())
          .post('/api/v1/auth/sign-out')
          .set('Origin', ORIGIN)
          .set('Cookie', cookiePair(setCookie ?? ''))
          .expect(204);
        const clearSetCookie = sessionSetCookie(signOut);
        expect(clearSetCookie).toBeDefined();
        const clearAttributes = cookieAttributes(clearSetCookie ?? '');
        expect(clearAttributes).toContain('Max-Age=0');
        expect(clearAttributes).toContain('Secure');
      } finally {
        await secureApp?.close();
        process.env.COOKIE_SECURE = previous ?? 'false';
      }
    });
  });

  describe('Security events and log redaction', () => {
    it('emits security events for sign-in, refresh, rejection, throttling, sign-out, and 403, with zero secrets in responses or logs', async () => {
      const signIn = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'Admin.User', password: PASSWORD })
        .expect(200);
      const signInSetCookie = sessionSetCookie(signIn);
      expect(signInSetCookie).toBeDefined();
      const signInId = signIn.headers['x-request-id'];
      expect(
        linesForRequest(logDir, signInId).some(
          (line) =>
            line.event === 'sign_in_succeeded' &&
            line.category === 'security' &&
            line.actorId === ADMIN_ID &&
            line.actorRole === 'system_admin' &&
            line.username === 'admin.user' &&
            line.method === 'POST' &&
            line.statusCode === 200,
        ),
      ).toBe(true);

      clock.advanceSeconds(TOUCH_INTERVAL_SECONDS);
      const refreshed = await getMe(cookiePair(signInSetCookie ?? '')).expect(
        200,
      );
      const refreshedSetCookie = sessionSetCookie(refreshed);
      expect(refreshedSetCookie).toBeDefined();
      const refreshId = refreshed.headers['x-request-id'];
      const refreshLines = linesForRequest(logDir, refreshId);
      expect(
        refreshLines.some(
          (line) =>
            line.event === 'session_refreshed' &&
            line.category === 'security' &&
            line.actorId === ADMIN_ID &&
            line.actorRole === 'system_admin',
        ),
      ).toBe(true);
      expect(
        refreshLines.some(
          (line) =>
            line.event === 'http_request' &&
            line.actorId === ADMIN_ID &&
            line.actorRole === 'system_admin' &&
            line.statusCode === 200,
        ),
      ).toBe(true);

      const viewerSignIn = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'viewer.one', password: PASSWORD })
        .expect(200);
      const viewerSetCookie = sessionSetCookie(viewerSignIn);
      expect(viewerSetCookie).toBeDefined();
      const viewerCookie = cookiePair(viewerSetCookie ?? '');

      const forbidden = await getAdminProbe(viewerCookie).expect(403);
      const forbiddenId = forbidden.headers['x-request-id'];
      expect(
        linesForRequest(logDir, forbiddenId).some(
          (line) =>
            line.event === 'authorization_forbidden' &&
            line.category === 'security' &&
            line.statusCode === 403 &&
            line.errorCode === 'NOT_AUTHORIZED' &&
            line.actorId === VIEWER_ID &&
            line.actorRole === 'viewer',
        ),
      ).toBe(true);

      const failed = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'admin.user', password: WRONG_PASSWORD })
        .expect(401);
      expect(failed.body).toEqual(INVALID_CREDENTIALS_BODY);
      const failedId = failed.headers['x-request-id'];
      expect(
        linesForRequest(logDir, failedId).some(
          (line) =>
            line.event === 'sign_in_failed' &&
            line.category === 'security' &&
            line.level === 'warn' &&
            line.statusCode === 401 &&
            line.errorCode === 'INVALID_CREDENTIALS' &&
            line.username === 'admin.user',
        ),
      ).toBe(true);

      users.update(VIEWER_ID, { status: 'inactive' });
      const disabled = await getMe(viewerCookie).expect(401);
      expect(disabled.body).toEqual(UNAUTHORIZED_BODY);
      const disabledId = disabled.headers['x-request-id'];
      expect(
        linesForRequest(logDir, disabledId).some(
          (line) =>
            line.event === 'session_rejected' &&
            line.category === 'security' &&
            line.reason === 'inactive_account' &&
            line.statusCode === 401 &&
            line.errorCode === 'UNAUTHORIZED',
        ),
      ).toBe(true);

      const signOut = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-out')
        .set('Origin', ORIGIN)
        .set('Cookie', viewerCookie)
        .expect(204);
      const signOutId = signOut.headers['x-request-id'];
      expect(
        linesForRequest(logDir, signOutId).some(
          (line) =>
            line.event === 'sign_out' &&
            line.category === 'security' &&
            line.statusCode === 204,
        ),
      ).toBe(true);

      // The previous failed attempt for admin.user is failure 1 of 10.
      for (let attempt = 2; attempt <= 10; attempt += 1) {
        await request(app.getHttpServer())
          .post('/api/v1/auth/sign-in')
          .set('Origin', ORIGIN)
          .send({ username: 'admin.user', password: WRONG_PASSWORD })
          .expect(401);
      }
      const throttled = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'admin.user', password: PASSWORD })
        .expect(429);
      const throttledId = throttled.headers['x-request-id'];
      expect(
        linesForRequest(logDir, throttledId).some(
          (line) =>
            line.event === 'sign_in_throttled' &&
            line.category === 'security' &&
            line.statusCode === 429 &&
            line.errorCode === 'TOO_MANY_ATTEMPTS',
        ),
      ).toBe(true);

      const serializedResponses = [
        signIn.body,
        viewerSignIn.body,
        failed.body,
        disabled.body,
        throttled.body,
      ].map((body: unknown) => JSON.stringify(body));
      for (const body of serializedResponses) {
        expect(body).not.toContain(PASSWORD);
        expect(body).not.toContain(passwordHash);
        expect(body).not.toMatch(/\$argon2|eyJ/);
      }

      const tokens = [
        tokenFromSetCookie(signInSetCookie ?? ''),
        tokenFromSetCookie(refreshedSetCookie ?? ''),
        tokenFromSetCookie(viewerSetCookie ?? ''),
      ];
      const rawLogs = readRawLogs(logDir);
      expect(rawLogs).not.toContain(PASSWORD);
      expect(rawLogs).not.toContain(WRONG_PASSWORD);
      expect(rawLogs).not.toContain(passwordHash);
      expect(rawLogs).not.toMatch(/\$argon2/);
      expect(rawLogs).not.toMatch(
        /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/,
      );
      for (const token of tokens) {
        expect(token.length).toBeGreaterThan(0);
        expect(rawLogs).not.toContain(token);
      }
      expect(rawLogs).not.toContain('gw_session=ey');
    });
  });
});
