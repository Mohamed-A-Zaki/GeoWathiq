import 'reflect-metadata';

import { ConflictException, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/main';
import { PasswordHasher } from '../../src/modules/auth/password-hasher.service';
import { SignInThrottle } from '../../src/modules/auth/sign-in-throttle';
import { AccountStatus } from '../../src/modules/users/entities/user.entity';
import { UsersService } from '../../src/modules/users/users.service';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../database/helpers/test-database';
import { prepareFreshMigratedDatabase } from './helpers/users-test-database';

const ORIGIN = 'http://localhost:5173';
const PASSWORD = 'CorrectHorse1';
const BASE_TIME = new Date('2026-12-17T08:00:00.000Z');
const OLD_TIME = new Date(Date.now() - 24 * 60 * 60 * 1000);

const ADMIN_ID = '0192f0c4-0000-7000-8000-000000000101';
const SECOND_ADMIN_ID = '0192f0c4-0000-7000-8000-000000000102';
const VIEWER_ID = '0192f0c4-0000-7000-8000-000000000103';
const MISSING_ID = '0192f0c4-0000-7000-8000-000000000999';

const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const UUID_V7_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const UNAUTHORIZED_BODY = {
  error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
};

const NOT_AUTHORIZED_BODY = {
  error: { code: 'NOT_AUTHORIZED', message: 'Not authorized' },
};

const USER_NOT_FOUND_BODY = {
  error: { code: 'USER_NOT_FOUND', message: 'Account not found' },
};

const USERNAME_TAKEN_BODY = {
  error: { code: 'USERNAME_TAKEN', message: 'Username is already in use' },
};

const SELF_ACTION_BODY = {
  error: {
    code: 'SELF_ACTION_NOT_ALLOWED',
    message: 'You cannot change your own role or deactivate your own account',
  },
};

const LAST_ADMIN_BODY = {
  error: {
    code: 'LAST_ACTIVE_ADMIN',
    message: 'At least one active System Admin must remain',
  },
};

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

interface AccountBody {
  id: string;
  name: string;
  username: string;
  role: 'system_admin' | 'viewer';
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

interface UserListBody {
  items: AccountBody[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

interface UserRow {
  id: string;
  name: string;
  username: string;
  password_hash: string;
  role: string;
  status: string;
  created_at: Date;
  updated_at: Date;
}

interface SeedAccountInput {
  id?: string;
  name: string;
  username: string;
  role: 'system_admin' | 'viewer';
  status?: 'active' | 'inactive';
  passwordHash?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface SeededAccount {
  id: string;
  name: string;
  username: string;
  role: 'system_admin' | 'viewer';
  status: 'active' | 'inactive';
  createdAt: Date;
}

const ACCOUNT_KEYS = [
  'createdAt',
  'id',
  'name',
  'role',
  'status',
  'updatedAt',
  'username',
];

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

function sessionCookie(response: { headers: unknown }): string {
  const header = headerValues(response, 'set-cookie').find((value) =>
    value.startsWith('gw_session='),
  );
  if (!header) {
    throw new Error('Expected a session cookie');
  }
  return header.split(';')[0];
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

function expectAccountShape(account: AccountBody): void {
  expect(Object.keys(account).sort()).toEqual(ACCOUNT_KEYS);
  expect(account.id).toMatch(UUID_V7_PATTERN);
  expect(account.createdAt).toMatch(ISO_PATTERN);
  expect(account.updatedAt).toMatch(ISO_PATTERN);
}

function expectValidationDetail(
  body: ErrorEnvelope,
  field: string,
  code: string,
): void {
  expect(body.error.code).toBe('VALIDATION_FAILED');
  const detail = (body.error.details ?? []).find(
    (entry) => entry.field === field,
  );
  expect(detail).toBeDefined();
  expect(detail?.code).toBe(code);
  expect(typeof detail?.message).toBe('string');
}

describe('Users account administration backend (e2e)', () => {
  jest.setTimeout(120000);

  let app: INestApplication<App>;
  let dataSource: DataSource;
  let passwordHasher: PasswordHasher;
  let passwordHash: string;
  let logDir: string;
  let fixtureSequence = 0;

  function nextFixtureId(): string {
    fixtureSequence += 1;
    return `0192f0c4-0000-7000-8000-${fixtureSequence.toString(16).padStart(12, '0')}`;
  }

  async function insertAccount(
    input: SeedAccountInput,
  ): Promise<SeededAccount> {
    const id = input.id ?? nextFixtureId();
    const status = input.status ?? 'active';
    const createdAt = input.createdAt ?? new Date();
    const updatedAt = input.updatedAt ?? createdAt;
    await dataSource.query(
      `INSERT INTO users (id, name, username, password_hash, role, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5::user_role, $6::account_status, $7, $8)`,
      [
        id,
        input.name,
        input.username,
        input.passwordHash ?? passwordHash,
        input.role,
        status,
        createdAt,
        updatedAt,
      ],
    );
    return {
      id,
      name: input.name,
      username: input.username,
      role: input.role,
      status,
      createdAt,
    };
  }

  function seedDefaultAdmin(
    overrides: Partial<SeedAccountInput> = {},
  ): Promise<SeededAccount> {
    return insertAccount({
      id: ADMIN_ID,
      name: 'System Admin',
      username: 'admin.user',
      role: 'system_admin',
      ...overrides,
    });
  }

  function seedSecondAdmin(
    overrides: Partial<SeedAccountInput> = {},
  ): Promise<SeededAccount> {
    return insertAccount({
      id: SECOND_ADMIN_ID,
      name: 'Second Admin',
      username: 'second.admin',
      role: 'system_admin',
      ...overrides,
    });
  }

  function seedViewer(
    overrides: Partial<SeedAccountInput> = {},
  ): Promise<SeededAccount> {
    return insertAccount({
      id: VIEWER_ID,
      name: 'Field Viewer',
      username: 'viewer.one',
      role: 'viewer',
      ...overrides,
    });
  }

  async function findUserRow(id: string): Promise<UserRow> {
    const rows = await dataSource.query<UserRow[]>(
      `SELECT id,
              name,
              username,
              password_hash,
              role::text AS role,
              status::text AS status,
              created_at,
              updated_at
       FROM users
       WHERE id = $1`,
      [id],
    );
    expect(rows).toHaveLength(1);
    return rows[0];
  }

  async function countUsers(): Promise<number> {
    const rows = await dataSource.query<Array<{ count: string }>>(
      `SELECT count(*)::text AS count FROM users`,
    );
    return Number(rows[0]?.count ?? '0');
  }

  async function countActiveAdmins(): Promise<number> {
    const rows = await dataSource.query<Array<{ count: string }>>(
      `SELECT count(*)::text AS count
       FROM users
       WHERE role = 'system_admin' AND status = 'active'`,
    );
    return Number(rows[0]?.count ?? '0');
  }

  async function signIn(
    username = 'admin.user',
    password = PASSWORD,
  ): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('Origin', ORIGIN)
      .send({ username, password })
      .expect(200);
    return sessionCookie(response);
  }

  function createPayload(
    overrides: Record<string, unknown> = {},
  ): Record<string, unknown> {
    return {
      name: 'New Viewer',
      username: 'new.viewer',
      password: PASSWORD,
      role: 'viewer',
      ...overrides,
    };
  }

  function seedTwentyFiveAccounts(): Promise<SeededAccount[]> {
    const accounts: SeededAccount[] = [];
    const jobs: Array<Promise<void>> = [];
    for (let index = 1; index <= 25; index += 1) {
      const nameNumber = ((index * 7) % 25) + 1;
      const id = `0192f0c4-0000-7000-8000-${String(1000 + index).padStart(12, '0')}`;
      const createdAt = new Date(BASE_TIME.getTime() + index * 60_000);
      jobs.push(
        insertAccount({
          id,
          name: `Member ${String(nameNumber).padStart(2, '0')}`,
          username: `member.${String(index).padStart(2, '0')}`,
          role: index === 1 ? 'system_admin' : 'viewer',
          createdAt,
        }).then((account) => {
          accounts.push(account);
        }),
      );
    }
    return Promise.all(jobs).then(() =>
      accounts.sort((left, right) =>
        left.username.localeCompare(right.username),
      ),
    );
  }

  beforeAll(async () => {
    const testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);
    await prepareFreshMigratedDatabase(testDatabaseUrl);
    process.env.DATABASE_URL = testDatabaseUrl;

    logDir = mkdtempSync(join(tmpdir(), 'geowathiq-user-test-logs-'));
    process.env.LOG_DIR = logDir;

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    dataSource = app.get(DataSource);
    if (!dataSource.isInitialized) {
      await dataSource.initialize();
    }
    passwordHasher = app.get(PasswordHasher);
    passwordHash = await passwordHasher.hash(PASSWORD);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    rmSync(logDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    await dataSource.query('DELETE FROM users');
    app.get(SignInThrottle).reset();
  });

  describe('authorization and route surface', () => {
    it('returns 401 UNAUTHORIZED for unauthenticated calls to every users endpoint', async () => {
      await seedDefaultAdmin();
      const server = app.getHttpServer();

      const responses = [
        await request(server).get('/api/v1/users').expect(401),
        await request(server)
          .post('/api/v1/users')
          .set('Origin', ORIGIN)
          .send(createPayload())
          .expect(401),
        await request(server).get(`/api/v1/users/${ADMIN_ID}`).expect(401),
        await request(server)
          .patch(`/api/v1/users/${ADMIN_ID}`)
          .set('Origin', ORIGIN)
          .send({ name: 'Blocked' })
          .expect(401),
        await request(server)
          .post(`/api/v1/users/${ADMIN_ID}/reset-password`)
          .set('Origin', ORIGIN)
          .send({ newPassword: 'BlockedPass1' })
          .expect(401),
      ];

      for (const response of responses) {
        expect(response.body).toEqual(UNAUTHORIZED_BODY);
      }
    });

    it('returns 403 NOT_AUTHORIZED when a Viewer calls any users endpoint', async () => {
      await seedDefaultAdmin();
      await seedViewer();
      const cookie = await signIn('viewer.one');
      const server = app.getHttpServer();

      const responses = [
        await request(server)
          .get('/api/v1/users')
          .set('Cookie', cookie)
          .expect(403),
        await request(server)
          .post('/api/v1/users')
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send(createPayload())
          .expect(403),
        await request(server)
          .get(`/api/v1/users/${ADMIN_ID}`)
          .set('Cookie', cookie)
          .expect(403),
        await request(server)
          .patch(`/api/v1/users/${ADMIN_ID}`)
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send({ name: 'Blocked' })
          .expect(403),
        await request(server)
          .post(`/api/v1/users/${ADMIN_ID}/reset-password`)
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send({ newPassword: 'BlockedPass1' })
          .expect(403),
      ];

      for (const response of responses) {
        expect(response.body).toEqual(NOT_AUTHORIZED_BODY);
      }
      expect(await countUsers()).toBe(2);
    });

    it('exposes no DELETE route and never removes an account row', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

      await request(server)
        .delete(`/api/v1/users/${ADMIN_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(404);

      const collectionDelete = await request(server)
        .delete('/api/v1/users')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(404);
      expect((collectionDelete.body as ErrorEnvelope).error.code).toBe(
        'NOT_FOUND',
      );

      const row = await findUserRow(ADMIN_ID);
      expect(row.username).toBe('admin.user');
      expect(await countUsers()).toBe(1);
    });

    it('returns 404 USER_NOT_FOUND for an unknown id and 400 for an invalid id', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

      const getMissing = await request(server)
        .get(`/api/v1/users/${MISSING_ID}`)
        .set('Cookie', cookie)
        .expect(404);
      expect(getMissing.body).toEqual(USER_NOT_FOUND_BODY);

      const patchMissing = await request(server)
        .patch(`/api/v1/users/${MISSING_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Ghost' })
        .expect(404);
      expect(patchMissing.body).toEqual(USER_NOT_FOUND_BODY);

      const resetMissing = await request(server)
        .post(`/api/v1/users/${MISSING_ID}/reset-password`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ newPassword: 'GhostPass123' })
        .expect(404);
      expect(resetMissing.body).toEqual(USER_NOT_FOUND_BODY);

      const invalidGet = await request(server)
        .get('/api/v1/users/not-a-uuid')
        .set('Cookie', cookie)
        .expect(400);
      expectValidationDetail(
        invalidGet.body as ErrorEnvelope,
        'id',
        'ID_INVALID',
      );

      const invalidPatch = await request(server)
        .patch('/api/v1/users/not-a-uuid')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Ghost' })
        .expect(400);
      expectValidationDetail(
        invalidPatch.body as ErrorEnvelope,
        'id',
        'ID_INVALID',
      );

      const invalidReset = await request(server)
        .post('/api/v1/users/not-a-uuid/reset-password')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ newPassword: 'GhostPass123' })
        .expect(400);
      expectValidationDetail(
        invalidReset.body as ErrorEnvelope,
        'id',
        'ID_INVALID',
      );
    });

    it('documents the users endpoints and DTOs in the OpenAPI document', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);
      const document = response.body as {
        paths: Record<string, Record<string, unknown>>;
        components?: { schemas?: Record<string, unknown> };
      };
      const paths = Object.keys(document.paths);

      const collectionPath = paths.find((path) =>
        path.endsWith('/users'),
      ) as string;
      expect(collectionPath).toBeDefined();
      expect(document.paths[collectionPath]).toHaveProperty('get');
      expect(document.paths[collectionPath]).toHaveProperty('post');

      const itemPath = paths.find((path) =>
        path.endsWith('/users/{id}'),
      ) as string;
      expect(itemPath).toBeDefined();
      expect(document.paths[itemPath]).toHaveProperty('get');
      expect(document.paths[itemPath]).toHaveProperty('patch');
      expect(document.paths[itemPath]).not.toHaveProperty('delete');

      const resetPath = paths.find((path) =>
        path.endsWith('/users/{id}/reset-password'),
      ) as string;
      expect(resetPath).toBeDefined();
      expect(document.paths[resetPath]).toHaveProperty('post');

      expect(document.components?.schemas).toHaveProperty('AccountResponseDto');
      expect(document.components?.schemas).toHaveProperty('CreateUserDto');
      expect(document.components?.schemas).toHaveProperty('UpdateUserDto');
      expect(document.components?.schemas).toHaveProperty('ResetPasswordDto');
      expect(document.components?.schemas).toHaveProperty(
        'UserListResponseDto',
      );
    });
  });

  describe('POST /api/v1/users', () => {
    it('creates an active account with trimmed text, an Argon2id hash, and no credentials or secrets in the response or logs', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const rawPassword = '  SpacePass1  ';
      const response = await request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          name: '  Field Viewer  ',
          username: '  Field.Viewer  ',
          password: rawPassword,
          role: 'viewer',
        })
        .expect(201);

      const body = response.body as AccountBody;
      expect(body).toEqual({
        id: expect.stringMatching(UUID_V7_PATTERN) as string,
        name: 'Field Viewer',
        username: 'Field.Viewer',
        role: 'viewer',
        status: 'active',
        createdAt: expect.stringMatching(ISO_PATTERN) as string,
        updatedAt: expect.stringMatching(ISO_PATTERN) as string,
      });
      expectAccountShape(body);

      const serialized = JSON.stringify(body);
      expect(serialized).not.toContain(rawPassword);
      expect(serialized).not.toMatch(/password|argon2/i);

      const row = await findUserRow(body.id);
      expect(row.name).toBe('Field Viewer');
      expect(row.username).toBe('Field.Viewer');
      expect(row.role).toBe('viewer');
      expect(row.status).toBe('active');
      expect(row.password_hash.startsWith('$argon2id$')).toBe(true);
      expect(row.password_hash).not.toContain(rawPassword);
      expect(await passwordHasher.verify(row.password_hash, rawPassword)).toBe(
        true,
      );
      expect(await passwordHasher.verify(row.password_hash, 'SpacePass1')).toBe(
        false,
      );

      const requestId = String(response.headers['x-request-id']);
      const securityEvent = readLogLines(logDir).find(
        (line) =>
          line.requestId === requestId && line.event === 'account_created',
      );
      expect(securityEvent).toMatchObject({
        category: 'security',
        actorId: ADMIN_ID,
        actorRole: 'system_admin',
        targetUserId: body.id,
        action: 'create_account',
        method: 'POST',
        statusCode: 201,
      });
      expect(typeof securityEvent?.route).toBe('string');
      expect(String(securityEvent?.route).length).toBeGreaterThan(0);

      const rawLogs = readRawLogs(logDir);
      expect(rawLogs).not.toContain(rawPassword);
      expect(rawLogs).not.toContain(row.password_hash);
    });

    it('rejects duplicate usernames case-insensitively for active and inactive accounts with 409 USERNAME_TAKEN', async () => {
      await seedDefaultAdmin();
      await seedViewer({
        name: 'Case Owner',
        username: 'Case.Owner',
        status: 'inactive',
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      const activeDuplicate = await request(server)
        .post('/api/v1/users')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(createPayload({ username: 'ADMIN.USER' }))
        .expect(409);
      expect(activeDuplicate.body).toEqual(USERNAME_TAKEN_BODY);

      const inactiveDuplicate = await request(server)
        .post('/api/v1/users')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(createPayload({ username: '  case.owner  ' }))
        .expect(409);
      expect(inactiveDuplicate.body).toEqual(USERNAME_TAKEN_BODY);
      expect(JSON.stringify(inactiveDuplicate.body)).not.toMatch(
        /uix_users|23505|duplicate key|insert into/i,
      );

      expect(await countUsers()).toBe(2);
    });

    it('returns field-level validation codes, rejects unknown fields, and never echoes the password', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();
      const echoPassword = 'EchoCheckSecret1';

      const missing = await request(server)
        .post('/api/v1/users')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({})
        .expect(400);
      const missingBody = missing.body as ErrorEnvelope;
      expectValidationDetail(missingBody, 'name', 'FULL_NAME_REQUIRED');
      expectValidationDetail(missingBody, 'username', 'USERNAME_REQUIRED');
      expectValidationDetail(missingBody, 'password', 'PASSWORD_REQUIRED');
      expectValidationDetail(missingBody, 'role', 'ROLE_INVALID');

      const invalid = await request(server)
        .post('/api/v1/users')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          name: 'x'.repeat(101),
          username: 'bad name',
          password: 'short',
          role: 'owner',
        })
        .expect(400);
      const invalidBody = invalid.body as ErrorEnvelope;
      expectValidationDetail(invalidBody, 'name', 'FULL_NAME_LENGTH');
      expectValidationDetail(invalidBody, 'username', 'USERNAME_CHARACTERS');
      expectValidationDetail(invalidBody, 'password', 'PASSWORD_LENGTH');
      expectValidationDetail(invalidBody, 'role', 'ROLE_INVALID');

      const unknownFields = await request(server)
        .post('/api/v1/users')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(
          createPayload({
            password: echoPassword,
            email: 'viewer@example.test',
            status: 'inactive',
          }),
        )
        .expect(400);
      const unknownBody = unknownFields.body as ErrorEnvelope;
      expectValidationDetail(unknownBody, 'email', 'UNKNOWN_FIELD');
      expectValidationDetail(unknownBody, 'status', 'UNKNOWN_FIELD');
      expect(JSON.stringify(unknownFields.body)).not.toContain(echoPassword);
      expect(readRawLogs(logDir)).not.toContain(echoPassword);

      expect(await countUsers()).toBe(1);
    });
  });

  describe('GET /api/v1/users', () => {
    it('lists 10 newest accounts first by default with credential-free items and complete meta', async () => {
      const accounts = await seedTwentyFiveAccounts();
      const cookie = await signIn('member.01');
      const response = await request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Cookie', cookie)
        .expect(200);

      const body = response.body as UserListBody;
      expect(body.meta).toEqual({
        page: 1,
        pageSize: 10,
        total: 25,
        totalPages: 3,
      });

      const expectedOrder = accounts
        .slice()
        .sort(
          (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
        )
        .map((account) => account.username);
      expect(body.items).toHaveLength(10);
      expect(body.items.map((item) => item.username)).toEqual(
        expectedOrder.slice(0, 10),
      );

      for (const item of body.items) {
        expectAccountShape(item);
        expect(Object.keys(item).sort()).toEqual(ACCOUNT_KEYS);
      }
      const serialized = JSON.stringify(body);
      expect(serialized).not.toMatch(/password|argon2/i);
    });

    it('clamps page 99 with sort=created_at&order=desc to the last page and adjusts meta.page', async () => {
      const accounts = await seedTwentyFiveAccounts();
      const cookie = await signIn('member.01');
      const server = app.getHttpServer();

      const expectedOrder = accounts
        .slice()
        .sort(
          (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
        )
        .map((account) => account.username);

      const beyond = await request(server)
        .get('/api/v1/users?page=99&sort=created_at&order=desc')
        .set('Cookie', cookie)
        .expect(200);
      const beyondBody = beyond.body as UserListBody;
      expect(beyondBody.meta).toEqual({
        page: 3,
        pageSize: 10,
        total: 25,
        totalPages: 3,
      });
      expect(beyondBody.items.length).toBeLessThanOrEqual(10);
      expect(beyondBody.items).toHaveLength(5);
      expect(beyondBody.items.map((item) => item.username)).toEqual(
        expectedOrder.slice(20),
      );

      const lastPage = await request(server)
        .get('/api/v1/users?page=3&sort=created_at&order=desc')
        .set('Cookie', cookie)
        .expect(200);
      expect((lastPage.body as UserListBody).meta.page).toBe(3);
      expect((lastPage.body as UserListBody).items).toEqual(beyondBody.items);

      const secondPage = await request(server)
        .get('/api/v1/users?page=2')
        .set('Cookie', cookie)
        .expect(200);
      const secondBody = secondPage.body as UserListBody;
      expect(secondBody.meta).toEqual({
        page: 2,
        pageSize: 10,
        total: 25,
        totalPages: 3,
      });
      expect(secondBody.items.map((item) => item.username)).toEqual(
        expectedOrder.slice(10, 20),
      );
    });

    it('sorts by name ascending and descending with stable non-overlapping pages', async () => {
      const accounts = await seedTwentyFiveAccounts();
      const cookie = await signIn('member.01');
      const server = app.getHttpServer();

      const ascending = accounts
        .slice()
        .sort((left, right) =>
          left.name < right.name ? -1 : left.name > right.name ? 1 : 0,
        )
        .map((account) => account.username);
      const descending = ascending.slice().reverse();

      for (const direction of ['asc', 'desc'] as const) {
        const expected = direction === 'asc' ? ascending : descending;
        const collected: string[] = [];
        for (let page = 1; page <= 3; page += 1) {
          const response = await request(server)
            .get(`/api/v1/users?sort=name&order=${direction}&page=${page}`)
            .set('Cookie', cookie)
            .expect(200);
          const body = response.body as UserListBody;
          expect(body.meta).toEqual({
            page,
            pageSize: 10,
            total: 25,
            totalPages: 3,
          });
          expect(body.items.map((item) => item.username)).toEqual(
            expected.slice((page - 1) * 10, page * 10),
          );
          collected.push(...body.items.map((item) => item.username));
        }
        expect(collected).toHaveLength(25);
        expect(new Set(collected).size).toBe(25);
      }
    });

    it('accepts lang=ar|en without changing sorting and rejects invalid query parameters with field codes', async () => {
      await seedDefaultAdmin({
        createdAt: BASE_TIME,
        updatedAt: BASE_TIME,
      });
      await seedViewer({
        createdAt: new Date(BASE_TIME.getTime() + 60_000),
        updatedAt: new Date(BASE_TIME.getTime() + 60_000),
      });
      await insertAccount({
        id: SECOND_ADMIN_ID,
        name: 'Another Viewer',
        username: 'another.viewer',
        role: 'viewer',
        createdAt: new Date(BASE_TIME.getTime() + 120_000),
        updatedAt: new Date(BASE_TIME.getTime() + 120_000),
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      for (const lang of ['ar', 'en']) {
        const response = await request(server)
          .get(`/api/v1/users?lang=${lang}&sort=created_at&order=asc`)
          .set('Cookie', cookie)
          .expect(200);
        const body = response.body as UserListBody;
        expect(body.items.map((item) => item.username)).toEqual([
          'admin.user',
          'viewer.one',
          'another.viewer',
        ]);
      }

      const invalidQueries: Array<{
        query: string;
        field: string;
        code: string;
      }> = [
        { query: 'page=0', field: 'page', code: 'PAGE_INVALID' },
        { query: 'page=abc', field: 'page', code: 'PAGE_INVALID' },
        { query: 'page=1.5', field: 'page', code: 'PAGE_INVALID' },
        { query: 'sort=email', field: 'sort', code: 'SORT_INVALID' },
        { query: 'order=sideways', field: 'order', code: 'ORDER_INVALID' },
        { query: 'lang=fr', field: 'lang', code: 'LANG_INVALID' },
        { query: 'pageSize=5', field: 'pageSize', code: 'UNKNOWN_FIELD' },
      ];

      for (const invalidQuery of invalidQueries) {
        const response = await request(server)
          .get(`/api/v1/users?${invalidQuery.query}`)
          .set('Cookie', cookie)
          .expect(400);
        expectValidationDetail(
          response.body as ErrorEnvelope,
          invalidQuery.field,
          invalidQuery.code,
        );
      }
    });

    it('returns empty items with page 1 and zero pages when no accounts exist', async () => {
      const usersService = app.get(UsersService);
      const expected = {
        items: [],
        meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
      };

      await expect(usersService.listAccounts({})).resolves.toEqual(expected);
      await expect(usersService.listAccounts({ page: 5 })).resolves.toEqual(
        expected,
      );
    });
  });

  describe('GET /api/v1/users/:id', () => {
    it('returns one credential-free account with ISO timestamps', async () => {
      await seedDefaultAdmin();
      await seedViewer({
        name: 'Field Viewer',
        createdAt: new Date(BASE_TIME.getTime() + 60_000),
        updatedAt: new Date(BASE_TIME.getTime() + 120_000),
      });
      const cookie = await signIn();

      const response = await request(app.getHttpServer())
        .get(`/api/v1/users/${VIEWER_ID}`)
        .set('Cookie', cookie)
        .expect(200);
      const body = response.body as AccountBody;

      expect(body).toEqual({
        id: VIEWER_ID,
        name: 'Field Viewer',
        username: 'viewer.one',
        role: 'viewer',
        status: 'active',
        createdAt: new Date(BASE_TIME.getTime() + 60_000).toISOString(),
        updatedAt: new Date(BASE_TIME.getTime() + 120_000).toISOString(),
      });
      expectAccountShape(body);
      expect(JSON.stringify(body)).not.toMatch(/password|argon2/i);
    });
  });

  describe('PATCH /api/v1/users/:id', () => {
    it('edits name, username, role, and status without changing the password hash or creation time', async () => {
      await seedDefaultAdmin();
      await seedViewer({
        name: 'Original Name',
        username: 'original.viewer',
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const cookie = await signIn();
      const before = await findUserRow(VIEWER_ID);

      const response = await request(app.getHttpServer())
        .patch(`/api/v1/users/${VIEWER_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          name: '  Edited Name  ',
          username: '  Edited.Viewer  ',
          role: 'system_admin',
          status: 'inactive',
        })
        .expect(200);

      const body = response.body as AccountBody;
      expect(body).toMatchObject({
        id: VIEWER_ID,
        name: 'Edited Name',
        username: 'Edited.Viewer',
        role: 'system_admin',
        status: 'inactive',
        createdAt: OLD_TIME.toISOString(),
      });
      expectAccountShape(body);
      expect(new Date(body.updatedAt).getTime()).toBeGreaterThan(
        OLD_TIME.getTime(),
      );

      const after = await findUserRow(VIEWER_ID);
      expect(after.password_hash).toBe(before.password_hash);
      expect(after.created_at.getTime()).toBe(OLD_TIME.getTime());
      expect(after.updated_at.getTime()).toBeGreaterThan(OLD_TIME.getTime());
      expect(await passwordHasher.verify(after.password_hash, PASSWORD)).toBe(
        true,
      );

      const requestId = String(response.headers['x-request-id']);
      const securityEvent = readLogLines(logDir).find(
        (line) =>
          line.requestId === requestId && line.event === 'account_updated',
      );
      expect(securityEvent).toMatchObject({
        category: 'security',
        actorId: ADMIN_ID,
        actorRole: 'system_admin',
        targetUserId: VIEWER_ID,
        action: 'update_account',
        changedFields: ['name', 'username', 'role', 'status'],
        method: 'PATCH',
        statusCode: 200,
      });
      expect(readRawLogs(logDir)).not.toContain(after.password_hash);
    });

    it('keeps the password hash and creation time unchanged on name-only and role-only edits', async () => {
      await seedDefaultAdmin();
      await seedViewer({
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const cookie = await signIn();
      const before = await findUserRow(VIEWER_ID);
      const server = app.getHttpServer();

      const renamed = await request(server)
        .patch(`/api/v1/users/${VIEWER_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Renamed Viewer' })
        .expect(200);
      expect((renamed.body as AccountBody).name).toBe('Renamed Viewer');
      expect((renamed.body as AccountBody).createdAt).toBe(
        OLD_TIME.toISOString(),
      );
      const afterRename = await findUserRow(VIEWER_ID);
      expect(afterRename.password_hash).toBe(before.password_hash);
      expect(afterRename.created_at.getTime()).toBe(OLD_TIME.getTime());

      const promoted = await request(server)
        .patch(`/api/v1/users/${VIEWER_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ role: 'system_admin' })
        .expect(200);
      expect((promoted.body as AccountBody).role).toBe('system_admin');
      expect((promoted.body as AccountBody).createdAt).toBe(
        OLD_TIME.toISOString(),
      );
      const afterPromotion = await findUserRow(VIEWER_ID);
      expect(afterPromotion.password_hash).toBe(before.password_hash);
      expect(
        await passwordHasher.verify(afterPromotion.password_hash, PASSWORD),
      ).toBe(true);
    });

    it('changes a username without changing creation time or password, and sign-in uses the new username', async () => {
      await seedDefaultAdmin();
      await seedViewer({
        username: 'old.viewer',
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const cookie = await signIn();
      const before = await findUserRow(VIEWER_ID);
      const server = app.getHttpServer();

      const response = await request(server)
        .patch(`/api/v1/users/${VIEWER_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ username: 'New.Viewer' })
        .expect(200);
      const body = response.body as AccountBody;
      expect(body.username).toBe('New.Viewer');
      expect(body.createdAt).toBe(OLD_TIME.toISOString());

      const after = await findUserRow(VIEWER_ID);
      expect(after.password_hash).toBe(before.password_hash);

      const newSignIn = await request(server)
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'new.viewer', password: PASSWORD })
        .expect(200);
      expect(sessionCookie(newSignIn)).toContain('gw_session=');

      const oldSignIn = await request(server)
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'old.viewer', password: PASSWORD })
        .expect(401);
      expect((oldSignIn.body as ErrorEnvelope).error.code).toBe(
        'INVALID_CREDENTIALS',
      );
    });

    it('rejects password and unknown fields with UNKNOWN_FIELD and keeps the stored hash unchanged', async () => {
      await seedDefaultAdmin();
      await seedViewer({ name: 'Unchanged Name' });
      const cookie = await signIn();
      const before = await findUserRow(VIEWER_ID);
      const server = app.getHttpServer();
      const injectedPassword = 'InjectedPass1';

      const injected = await request(server)
        .patch(`/api/v1/users/${VIEWER_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ password: injectedPassword })
        .expect(400);
      const injectedBody = injected.body as ErrorEnvelope;
      expectValidationDetail(injectedBody, 'password', 'UNKNOWN_FIELD');
      expect(JSON.stringify(injected.body)).not.toContain(injectedPassword);

      const mixed = await request(server)
        .patch(`/api/v1/users/${VIEWER_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          name: 'Should Not Apply',
          password: injectedPassword,
          email: 'viewer@example.test',
        })
        .expect(400);
      const mixedBody = mixed.body as ErrorEnvelope;
      expectValidationDetail(mixedBody, 'password', 'UNKNOWN_FIELD');
      expectValidationDetail(mixedBody, 'email', 'UNKNOWN_FIELD');

      const after = await findUserRow(VIEWER_ID);
      expect(after.name).toBe('Unchanged Name');
      expect(after.password_hash).toBe(before.password_hash);
      expect(await passwordHasher.verify(after.password_hash, PASSWORD)).toBe(
        true,
      );
      expect(
        await passwordHasher.verify(after.password_hash, injectedPassword),
      ).toBe(false);
      expect(readRawLogs(logDir)).not.toContain(injectedPassword);
    });

    it('rejects an empty or invalid PATCH body with field-level codes and changes nothing', async () => {
      await seedDefaultAdmin();
      await seedViewer({ name: 'Stable Name' });
      const cookie = await signIn();
      const before = await findUserRow(VIEWER_ID);
      const server = app.getHttpServer();

      const empty = await request(server)
        .patch(`/api/v1/users/${VIEWER_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({})
        .expect(400);
      expectValidationDetail(
        empty.body as ErrorEnvelope,
        'body',
        'AT_LEAST_ONE_FIELD_REQUIRED',
      );

      const cases: Array<{
        payload: Record<string, unknown>;
        field: string;
        code: string;
      }> = [
        {
          payload: { name: '   ' },
          field: 'name',
          code: 'FULL_NAME_REQUIRED',
        },
        {
          payload: { username: 'x' },
          field: 'username',
          code: 'USERNAME_LENGTH',
        },
        {
          payload: { username: 'bad name' },
          field: 'username',
          code: 'USERNAME_CHARACTERS',
        },
        { payload: { role: 'owner' }, field: 'role', code: 'ROLE_INVALID' },
        {
          payload: { status: 'paused' },
          field: 'status',
          code: 'STATUS_INVALID',
        },
      ];

      for (const testCase of cases) {
        const response = await request(server)
          .patch(`/api/v1/users/${VIEWER_ID}`)
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send(testCase.payload)
          .expect(400);
        expectValidationDetail(
          response.body as ErrorEnvelope,
          testCase.field,
          testCase.code,
        );
      }

      const after = await findUserRow(VIEWER_ID);
      expect(after).toEqual(before);
    });

    it('rejects a username edit that collides case-insensitively, including with a disabled account, without partial changes', async () => {
      await seedDefaultAdmin();
      await seedViewer({
        name: 'Original Viewer',
        username: 'original.viewer',
      });
      await insertAccount({
        name: 'Disabled Account',
        username: 'Disabled.User',
        role: 'viewer',
        status: 'inactive',
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      const activeCollision = await request(server)
        .patch(`/api/v1/users/${VIEWER_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          name: 'Should Not Stick',
          username: 'ADMIN.USER',
        })
        .expect(409);
      expect(activeCollision.body).toEqual(USERNAME_TAKEN_BODY);

      const disabledCollision = await request(server)
        .patch(`/api/v1/users/${VIEWER_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ username: 'disabled.user' })
        .expect(409);
      expect(disabledCollision.body).toEqual(USERNAME_TAKEN_BODY);

      const row = await findUserRow(VIEWER_ID);
      expect(row.name).toBe('Original Viewer');
      expect(row.username).toBe('original.viewer');
    });

    it('blocks self-disable and self-role-change when another active admin remains, while allowing harmless self-edits', async () => {
      await seedDefaultAdmin();
      await seedSecondAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

      const selfDisable = await request(server)
        .patch(`/api/v1/users/${ADMIN_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Should Not Change', status: 'inactive' })
        .expect(409);
      expect(selfDisable.body).toEqual(SELF_ACTION_BODY);
      let row = await findUserRow(ADMIN_ID);
      expect(row.name).toBe('System Admin');
      expect(row.status).toBe('active');

      const selfDemote = await request(server)
        .patch(`/api/v1/users/${ADMIN_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ role: 'viewer' })
        .expect(409);
      expect(selfDemote.body).toEqual(SELF_ACTION_BODY);
      row = await findUserRow(ADMIN_ID);
      expect(row.role).toBe('system_admin');

      const harmlessSelfEdit = await request(server)
        .patch(`/api/v1/users/${ADMIN_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Renamed Admin', role: 'system_admin' })
        .expect(200);
      expect((harmlessSelfEdit.body as AccountBody).name).toBe('Renamed Admin');
      expect((harmlessSelfEdit.body as AccountBody).role).toBe('system_admin');
      expect(await countActiveAdmins()).toBe(2);
    });

    it('allows disabling or demoting another admin while one active admin remains', async () => {
      await seedDefaultAdmin();
      await seedSecondAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

      const disabled = await request(server)
        .patch(`/api/v1/users/${SECOND_ADMIN_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ status: 'inactive' })
        .expect(200);
      expect((disabled.body as AccountBody).status).toBe('inactive');
      expect(await countActiveAdmins()).toBe(1);

      const reenabled = await request(server)
        .patch(`/api/v1/users/${SECOND_ADMIN_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ status: 'active' })
        .expect(200);
      expect((reenabled.body as AccountBody).status).toBe('active');
      expect(await countActiveAdmins()).toBe(2);

      const demoted = await request(server)
        .patch(`/api/v1/users/${SECOND_ADMIN_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ role: 'viewer' })
        .expect(200);
      expect((demoted.body as AccountBody).role).toBe('viewer');
      expect(await countActiveAdmins()).toBe(1);
    });

    it('returns 409 LAST_ACTIVE_ADMIN for the only active admin before self-protection and changes nothing', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();
      const before = await findUserRow(ADMIN_ID);

      const disable = await request(server)
        .patch(`/api/v1/users/${ADMIN_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'Should Not Persist', status: 'inactive' })
        .expect(409);
      expect(disable.body).toEqual(LAST_ADMIN_BODY);

      const demote = await request(server)
        .patch(`/api/v1/users/${ADMIN_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ role: 'viewer' })
        .expect(409);
      expect(demote.body).toEqual(LAST_ADMIN_BODY);

      const both = await request(server)
        .patch(`/api/v1/users/${ADMIN_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ role: 'viewer', status: 'inactive' })
        .expect(409);
      expect(both.body).toEqual(LAST_ADMIN_BODY);

      const after = await findUserRow(ADMIN_ID);
      expect(after).toEqual(before);
      expect(await countActiveAdmins()).toBe(1);
    });

    it('serializes concurrent updates so two admins cannot disable each other and leave zero active admins', async () => {
      await seedDefaultAdmin();
      await seedSecondAdmin();
      const usersService = app.get(UsersService);
      const context = (actorId: string) => ({
        actorId,
        actorRole: 'system_admin',
        requestId: `race-${actorId}`,
        route: '/api/v1/users/:id',
        clientIp: '127.0.0.1',
        method: 'PATCH',
      });

      const results = await Promise.allSettled([
        usersService.updateAccount(
          SECOND_ADMIN_ID,
          { status: AccountStatus.Inactive },
          context(ADMIN_ID),
        ),
        usersService.updateAccount(
          ADMIN_ID,
          { status: AccountStatus.Inactive },
          context(SECOND_ADMIN_ID),
        ),
      ]);

      const fulfilled = results.filter(
        (result) => result.status === 'fulfilled',
      );
      const rejected = results.filter(
        (result): result is PromiseRejectedResult =>
          result.status === 'rejected',
      );
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);

      const reason: unknown = rejected[0].reason;
      expect(reason).toBeInstanceOf(ConflictException);
      const conflict = reason as ConflictException;
      expect(conflict.getStatus()).toBe(409);
      expect((conflict.getResponse() as { code?: string }).code).toBe(
        'LAST_ACTIVE_ADMIN',
      );

      expect(await countActiveAdmins()).toBe(1);
      const activeRows = await dataSource.query<
        Array<{ id: string; status: string }>
      >(
        `SELECT id, status::text AS status
         FROM users
         WHERE role = 'system_admin'
         ORDER BY id`,
      );
      expect(activeRows.filter((row) => row.status === 'active')).toHaveLength(
        1,
      );
    });
  });

  describe('POST /api/v1/users/:id/reset-password', () => {
    it('resets with 204, changes only the password hash and updatedAt, verifies the new password, and never leaks it', async () => {
      await seedDefaultAdmin();
      await seedViewer({
        name: 'Reset Target',
        username: 'reset.target',
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const cookie = await signIn();
      const before = await findUserRow(VIEWER_ID);
      const newPassword = 'Reset-Secret-Only-2026!';
      const server = app.getHttpServer();

      const response = await request(server)
        .post(`/api/v1/users/${VIEWER_ID}/reset-password`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ newPassword })
        .expect(204);
      expect(response.text).toBe('');
      expect(JSON.stringify(response.body)).not.toContain(newPassword);

      const after = await findUserRow(VIEWER_ID);
      expect(after.password_hash).not.toBe(before.password_hash);
      expect(after.password_hash.startsWith('$argon2id$')).toBe(true);
      expect(
        await passwordHasher.verify(after.password_hash, newPassword),
      ).toBe(true);
      expect(await passwordHasher.verify(after.password_hash, PASSWORD)).toBe(
        false,
      );
      expect(after.name).toBe(before.name);
      expect(after.username).toBe(before.username);
      expect(after.role).toBe(before.role);
      expect(after.status).toBe(before.status);
      expect(after.created_at.getTime()).toBe(before.created_at.getTime());
      expect(after.updated_at.getTime()).toBeGreaterThan(
        before.updated_at.getTime(),
      );

      const fetched = await request(server)
        .get(`/api/v1/users/${VIEWER_ID}`)
        .set('Cookie', cookie)
        .expect(200);
      const fetchedBody = fetched.body as AccountBody;
      expect(fetchedBody).toEqual({
        id: VIEWER_ID,
        name: 'Reset Target',
        username: 'reset.target',
        role: 'viewer',
        status: 'active',
        createdAt: OLD_TIME.toISOString(),
        updatedAt: after.updated_at.toISOString(),
      });
      expect(JSON.stringify(fetched.body)).not.toMatch(/password|argon2/i);
      expect(JSON.stringify(fetched.body)).not.toContain(newPassword);

      const oldSignIn = await request(server)
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'reset.target', password: PASSWORD })
        .expect(401);
      expect((oldSignIn.body as ErrorEnvelope).error.code).toBe(
        'INVALID_CREDENTIALS',
      );
      const newSignIn = await request(server)
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: 'reset.target', password: newPassword })
        .expect(200);
      expect(sessionCookie(newSignIn)).toContain('gw_session=');

      const requestId = String(response.headers['x-request-id']);
      const securityEvent = readLogLines(logDir).find(
        (line) =>
          line.requestId === requestId &&
          line.event === 'account_password_reset',
      );
      expect(securityEvent).toMatchObject({
        category: 'security',
        actorId: ADMIN_ID,
        actorRole: 'system_admin',
        targetUserId: VIEWER_ID,
        action: 'reset_password',
        method: 'POST',
        statusCode: 204,
      });
      expect(typeof securityEvent?.route).toBe('string');

      const rawLogs = readRawLogs(logDir);
      expect(rawLogs).not.toContain(newPassword);
      expect(rawLogs).not.toContain(PASSWORD);
      expect(rawLogs).not.toContain(before.password_hash);
      expect(rawLogs).not.toContain(after.password_hash);

      const resetLogDir = logDir;
      const serializedLines = readLogLines(resetLogDir)
        .map((line) => JSON.stringify(line))
        .join('\n');
      expect(serializedLines).not.toContain(newPassword);
      expect(serializedLines).not.toContain(after.password_hash);
    });

    it('validates the reset payload, rejects unknown fields, and leaves the hash unchanged', async () => {
      await seedDefaultAdmin();
      await seedViewer();
      const cookie = await signIn();
      const before = await findUserRow(VIEWER_ID);
      const server = app.getHttpServer();
      const unusedPassword = 'UnusedResetPass1';

      const missing = await request(server)
        .post(`/api/v1/users/${VIEWER_ID}/reset-password`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({})
        .expect(400);
      expectValidationDetail(
        missing.body as ErrorEnvelope,
        'newPassword',
        'PASSWORD_REQUIRED',
      );

      const short = await request(server)
        .post(`/api/v1/users/${VIEWER_ID}/reset-password`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ newPassword: 'short' })
        .expect(400);
      expectValidationDetail(
        short.body as ErrorEnvelope,
        'newPassword',
        'PASSWORD_LENGTH',
      );

      const control = await request(server)
        .post(`/api/v1/users/${VIEWER_ID}/reset-password`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ newPassword: 'Bad\u0001Password1' })
        .expect(400);
      expectValidationDetail(
        control.body as ErrorEnvelope,
        'newPassword',
        'PASSWORD_CHARACTERS',
      );

      const unknown = await request(server)
        .post(`/api/v1/users/${VIEWER_ID}/reset-password`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ newPassword: unusedPassword, password: unusedPassword })
        .expect(400);
      expectValidationDetail(
        unknown.body as ErrorEnvelope,
        'password',
        'UNKNOWN_FIELD',
      );
      expect(JSON.stringify(unknown.body)).not.toContain(unusedPassword);

      const after = await findUserRow(VIEWER_ID);
      expect(after).toEqual(before);
      expect(await passwordHasher.verify(after.password_hash, PASSWORD)).toBe(
        true,
      );
      expect(
        await passwordHasher.verify(after.password_hash, unusedPassword),
      ).toBe(false);
      expect(readRawLogs(logDir)).not.toContain(unusedPassword);
    });
  });
});
