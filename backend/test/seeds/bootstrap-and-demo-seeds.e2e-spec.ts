import { spawnSync } from 'node:child_process';
import { readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { resolve } from 'node:path';
import * as argon2 from 'argon2';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { isPointInsideKsa } from '../../src/common/location/ksa-boundary';
import { normalizeAssetNameForSearch } from '../../src/common/search/asset-name-normalizer';
import { validatePhotoFile } from '../../src/common/validation/photo';
import { AppModule } from '../../src/app.module';
import { buildDatabaseOptions } from '../../src/database/typeorm.config';
import { configureApp } from '../../src/main';
import { isValidPhotoKey } from '../../src/modules/storage/storage.service';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../database/helpers/test-database';
import { prepareFreshMigratedDatabase } from './helpers/seed-test-database';

// The shared E2E runner also executes the real seed CLI and demo import.
jest.setTimeout(
  jest.requireActual<{ testTimeout: number }>('./jest-e2e.json').testTimeout,
);

const backendRoot = resolve(__dirname, '../..');
const seedUploadsRoot = path.join(
  tmpdir(),
  'geowathiq-seed-tests',
  `run-${process.pid}`,
);
const uploadsDir = path.join(seedUploadsRoot, 'uploads');
const logDir = path.join(seedUploadsRoot, 'logs');

const TEST_JWT_SECRET = '0123456789abcdef0123456789abcdef';
const BOOTSTRAP_USERNAME = 'root.admin';
const BOOTSTRAP_FULL_NAME = 'GeoWathiq Root Admin';
const BOOTSTRAP_PASSWORD = 'Bootstrap-Passw0rd-2026!';
const SECOND_BOOTSTRAP_PASSWORD = 'Second-Bootstrap-Passw0rd-2026!';
const DEMO_PASSWORD = 'Demo-Test-Passw0rd-2026!';
const WRONG_PASSWORD = 'Wrong-Passw0rd-2026!';
const ORIGIN = 'http://localhost:5173';
const DEMO_SIGN_IN_USERNAME = 'admin.01';
const FLAT_PHOTO_KEY_PATTERN = /^[0-9a-f]{64}\.(?:png|jpg)$/;

const EXPECTED_INITIAL_CATEGORIES = [
  { nameAr: 'أعمدة الإنارة', nameEn: 'Light poles' },
  { nameAr: 'الأشجار', nameEn: 'Trees' },
  { nameAr: 'اللوحات الإرشادية', nameEn: 'Guide signs' },
] as const;

const EXPECTED_ARGON2_PARAMETERS = {
  memoryKib: 19456,
  timeCost: 2,
  parallelism: 1,
  hashLength: 32,
  saltLength: 16,
};

const EXPECTED_REGISTRATION_MONTHS = [
  '2026-01',
  '2026-02',
  '2026-03',
  '2026-04',
  '2026-05',
  '2026-06',
  '2026-07',
  '2026-08',
  '2026-09',
  '2026-10',
  '2026-11',
];

interface ScriptResult {
  status: number | null;
  output: string;
}

interface SetupSummary {
  adminCreated: boolean;
  adminSkipped: boolean;
  categoriesCreated: number;
  categoriesSkipped: number;
  accounts: number;
  categories: number;
  argon2id: typeof EXPECTED_ARGON2_PARAMETERS;
}

interface DemoSummary {
  revision: number;
  accounts: {
    total: number;
    systemAdmin: number;
    viewer: number;
    active: number;
    inactive: number;
  };
  categories: {
    total: number;
    initial: number;
    test: number;
  };
  assets: {
    nonDeleted: number;
    softDeleted: number;
    total: number;
    byStatus: Record<string, number>;
    denseCluster: number;
    perCategoryNonDeleted: number;
  };
  photos: {
    total: number;
    png: number;
    jpg: number;
  };
  registrationDates: {
    from: string;
    to: string;
  };
  argon2id: typeof EXPECTED_ARGON2_PARAMETERS;
}

interface UserRow {
  id: string;
  name: string;
  username: string;
  password_hash: string;
  role: string;
  status: string;
}

interface CategoryRow {
  id: string;
  name_ar: string;
  name_en: string;
  description: string | null;
}

interface PhotoRow {
  id: string;
  photo_path: string | null;
}

interface DatabaseSnapshot {
  users: number;
  asset_categories: number;
  assets: number;
  max_asset_number: string | null;
}

let testDatabaseUrl: string;
let dataSource: DataSource;

async function listFilesRecursive(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFilesRecursive(entryPath)));
    } else {
      files.push(entryPath);
    }
  }

  return files;
}

function buildSeedEnv(
  overrides: Record<string, string | undefined>,
): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };

  delete env.BOOTSTRAP_ADMIN_USERNAME;
  delete env.BOOTSTRAP_ADMIN_FULL_NAME;
  delete env.BOOTSTRAP_ADMIN_PASSWORD;
  delete env.DEMO_PASSWORD;

  Object.assign(env, {
    NODE_ENV: 'test',
    DATABASE_URL: testDatabaseUrl,
    JWT_SECRET: TEST_JWT_SECRET,
    ALLOWED_ORIGINS: 'http://localhost:5173',
    UPLOADS_DIR: uploadsDir,
    LOG_DIR: logDir,
    LOG_LEVEL: 'error',
    LOG_RETENTION_DAYS: '90',
    ...overrides,
  });

  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) {
      delete env[key];
    }
  }

  return env;
}

function runSeed(
  command: 'seed:setup' | 'seed:demo',
  overrides: Record<string, string | undefined>,
): ScriptResult {
  const result = spawnSync(`yarn --silent ${command}`, {
    cwd: backendRoot,
    env: buildSeedEnv(overrides),
    encoding: 'utf8',
    timeout: 150000,
    shell: true,
  });

  return {
    status: result.status,
    output: [
      result.stdout ?? '',
      result.stderr ?? '',
      result.error ? String(result.error) : '',
    ].join('\n'),
  };
}

function bootstrapVariables(
  overrides: Record<string, string | undefined> = {},
): Record<string, string | undefined> {
  return {
    BOOTSTRAP_ADMIN_USERNAME: BOOTSTRAP_USERNAME,
    BOOTSTRAP_ADMIN_FULL_NAME: BOOTSTRAP_FULL_NAME,
    BOOTSTRAP_ADMIN_PASSWORD: BOOTSTRAP_PASSWORD,
    ...overrides,
  };
}

function extractSessionCookie(response: {
  headers: Record<string, unknown>;
}): string | undefined {
  const raw = response.headers['set-cookie'];
  const values: unknown[] = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? [raw]
      : [];
  const cookie = values.find(
    (value): value is string =>
      typeof value === 'string' && value.startsWith('gw_session='),
  );
  return cookie?.split(';')[0];
}

function extractSummary<T>(output: string, prefix: string): T {
  const line = output
    .split(/\r?\n/)
    .find((candidate) => candidate.startsWith(prefix));

  if (!line) {
    throw new Error(`Missing seed summary line "${prefix}" in output`);
  }

  return JSON.parse(line.slice(prefix.length)) as T;
}

async function resetDatabase(): Promise<void> {
  await dataSource.query(
    `TRUNCATE TABLE assistant_messages, assistant_pending_actions,
       assistant_memories, assistant_conversations, assets, asset_categories, users`,
  );
  await dataSource.query(`ALTER SEQUENCE asset_number_seq RESTART WITH 1`);
  await rm(uploadsDir, { recursive: true, force: true });
}

async function getDatabaseSnapshot(): Promise<DatabaseSnapshot> {
  const rows = await dataSource.query<DatabaseSnapshot[]>(`
    SELECT (SELECT count(*) FROM users)::int AS users,
           (SELECT count(*) FROM asset_categories)::int AS asset_categories,
           (SELECT count(*) FROM assets)::int AS assets,
           (SELECT max(asset_number) FROM assets) AS max_asset_number
  `);
  return rows[0];
}

async function expectEmptyDatabase(): Promise<void> {
  expect(await getDatabaseSnapshot()).toEqual({
    users: 0,
    asset_categories: 0,
    assets: 0,
    max_asset_number: null,
  });
}

beforeAll(async () => {
  testDatabaseUrl = requireTestDatabaseUrl();
  await assertTestDatabaseReady(testDatabaseUrl);
  await prepareFreshMigratedDatabase(testDatabaseUrl);

  dataSource = new DataSource({
    ...buildDatabaseOptions(
      resolve(__dirname, '../../src/database'),
      testDatabaseUrl,
    ),
    entities: [],
    migrations: [],
  });
  await dataSource.initialize();
  await resetDatabase();
});

afterAll(async () => {
  if (dataSource?.isInitialized) {
    await dataSource.destroy();
  }
  await rm(seedUploadsRoot, { recursive: true, force: true });
});

describe('seed:setup', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('creates exactly one active System Admin with an Argon2id hash and the three initial bilingual categories', async () => {
    const result = runSeed('seed:setup', bootstrapVariables());
    expect(result.status).toBe(0);

    const output = result.output;
    expect(output).not.toContain(BOOTSTRAP_PASSWORD);
    expect(output).not.toContain('$argon2');
    expect(output).not.toContain('password_hash');

    const summary = extractSummary<SetupSummary>(
      output,
      'seed:setup complete: ',
    );
    expect(summary).toMatchObject({
      adminCreated: true,
      adminSkipped: false,
      categoriesCreated: 3,
      categoriesSkipped: 0,
      accounts: 1,
      categories: 3,
    });
    expect(summary.argon2id).toEqual(EXPECTED_ARGON2_PARAMETERS);

    const users = await dataSource.query<UserRow[]>(`
      SELECT id, name, username, password_hash, role, status FROM users
    `);
    expect(users).toHaveLength(1);
    const user = users[0];
    expect(user).toMatchObject({
      name: BOOTSTRAP_FULL_NAME,
      username: BOOTSTRAP_USERNAME,
      role: 'system_admin',
      status: 'active',
    });
    expect(user.password_hash).not.toBe(BOOTSTRAP_PASSWORD);
    expect(user.password_hash.startsWith('$argon2id$')).toBe(true);
    expect(user.password_hash).toContain('m=19456,t=2,p=1');
    expect(await argon2.verify(user.password_hash, BOOTSTRAP_PASSWORD)).toBe(
      true,
    );
    expect(await argon2.verify(user.password_hash, WRONG_PASSWORD)).toBe(false);

    const storedValues = Object.values(user);
    expect(
      storedValues.some(
        (value) =>
          typeof value === 'string' && value.includes(BOOTSTRAP_PASSWORD),
      ),
    ).toBe(false);

    const categories = await dataSource.query<CategoryRow[]>(`
      SELECT id, name_ar, name_en, description FROM asset_categories
    `);
    expect(categories).toHaveLength(3);
    expect(
      Object.fromEntries(categories.map((row) => [row.name_en, row.name_ar])),
    ).toEqual(
      Object.fromEntries(
        EXPECTED_INITIAL_CATEGORIES.map((category) => [
          category.nameEn,
          category.nameAr,
        ]),
      ),
    );
    expect(categories.every((row) => row.description === null)).toBe(true);
  });

  it('inserts nothing on a second run, matches usernames case-insensitively, exits 0, and prints no secrets', async () => {
    const first = runSeed('seed:setup', bootstrapVariables());
    expect(first.status).toBe(0);

    const usersBefore = await dataSource.query<UserRow[]>(`
      SELECT id, name, username, password_hash, role, status FROM users ORDER BY id
    `);
    const categoriesBefore = await dataSource.query<CategoryRow[]>(`
      SELECT id, name_ar, name_en, description FROM asset_categories ORDER BY id
    `);

    const second = runSeed(
      'seed:setup',
      bootstrapVariables({
        BOOTSTRAP_ADMIN_USERNAME: BOOTSTRAP_USERNAME.toUpperCase(),
        BOOTSTRAP_ADMIN_FULL_NAME: 'Replacement Name',
        BOOTSTRAP_ADMIN_PASSWORD: SECOND_BOOTSTRAP_PASSWORD,
      }),
    );
    expect(second.status).toBe(0);
    expect(second.output).not.toContain(BOOTSTRAP_PASSWORD);
    expect(second.output).not.toContain(SECOND_BOOTSTRAP_PASSWORD);
    expect(second.output).not.toContain('$argon2');

    const summary = extractSummary<SetupSummary>(
      second.output,
      'seed:setup complete: ',
    );
    expect(summary).toMatchObject({
      adminCreated: false,
      adminSkipped: true,
      categoriesCreated: 0,
      categoriesSkipped: 3,
      accounts: 1,
      categories: 3,
    });

    const usersAfter = await dataSource.query<UserRow[]>(`
      SELECT id, name, username, password_hash, role, status FROM users ORDER BY id
    `);
    const categoriesAfter = await dataSource.query<CategoryRow[]>(`
      SELECT id, name_ar, name_en, description FROM asset_categories ORDER BY id
    `);
    expect(usersAfter).toEqual(usersBefore);
    expect(categoriesAfter).toEqual(categoriesBefore);
  });

  it('exits non-zero with a validation error for an invalid username and creates nothing', async () => {
    const result = runSeed(
      'seed:setup',
      bootstrapVariables({ BOOTSTRAP_ADMIN_USERNAME: 'bad user' }),
    );

    expect(result.status).not.toBe(0);
    expect(result.output).toContain('BOOTSTRAP_ADMIN_USERNAME');
    expect(result.output).toContain('USERNAME_CHARACTERS');
    expect(result.output).not.toContain(BOOTSTRAP_PASSWORD);
    await expectEmptyDatabase();
  });

  it('exits non-zero with a validation error for an invalid password and creates nothing', async () => {
    const invalidPassword = 'short77';
    const result = runSeed(
      'seed:setup',
      bootstrapVariables({ BOOTSTRAP_ADMIN_PASSWORD: invalidPassword }),
    );

    expect(result.status).not.toBe(0);
    expect(result.output).toContain('BOOTSTRAP_ADMIN_PASSWORD');
    expect(result.output).toContain('PASSWORD_LENGTH');
    expect(result.output).not.toContain(invalidPassword);
    await expectEmptyDatabase();
  });

  it('requires all bootstrap variables before connecting or inserting', async () => {
    const result = runSeed('seed:setup', {
      BOOTSTRAP_ADMIN_USERNAME: undefined,
      BOOTSTRAP_ADMIN_FULL_NAME: undefined,
      BOOTSTRAP_ADMIN_PASSWORD: undefined,
    });

    expect(result.status).not.toBe(0);
    expect(result.output).toContain('BOOTSTRAP_ADMIN_USERNAME');
    expect(result.output).toContain('USERNAME_REQUIRED');
    expect(result.output).toContain('BOOTSTRAP_ADMIN_FULL_NAME');
    expect(result.output).toContain('FULL_NAME_REQUIRED');
    expect(result.output).toContain('BOOTSTRAP_ADMIN_PASSWORD');
    expect(result.output).toContain('PASSWORD_REQUIRED');
    await expectEmptyDatabase();
  });
});

describe('seed:demo safety guards', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('refuses to run when NODE_ENV=production and inserts nothing', async () => {
    const result = runSeed('seed:demo', {
      NODE_ENV: 'production',
      DEMO_PASSWORD,
    });

    expect(result.status).not.toBe(0);
    expect(result.output).toContain('NODE_ENV=production');
    expect(result.output).toContain('refuses');
    expect(result.output).not.toContain(DEMO_PASSWORD);
    expect(result.output).not.toContain('$argon2');
    await expectEmptyDatabase();
  });

  it('validates DEMO_PASSWORD with the shared password rules and inserts nothing', async () => {
    const missing = runSeed('seed:demo', {});
    expect(missing.status).not.toBe(0);
    expect(missing.output).toContain('DEMO_PASSWORD');
    expect(missing.output).toContain('PASSWORD_REQUIRED');

    const tooShort = 'short77';
    const invalid = runSeed('seed:demo', { DEMO_PASSWORD: tooShort });
    expect(invalid.status).not.toBe(0);
    expect(invalid.output).toContain('DEMO_PASSWORD');
    expect(invalid.output).toContain('PASSWORD_LENGTH');
    expect(invalid.output).not.toContain(tooShort);

    await expectEmptyDatabase();
  });

  it('refuses a database that already has setup data without inserting', async () => {
    const setup = runSeed('seed:setup', bootstrapVariables());
    expect(setup.status).toBe(0);
    const before = await getDatabaseSnapshot();
    expect(before).toEqual({
      users: 1,
      asset_categories: 3,
      assets: 0,
      max_asset_number: null,
    });

    const result = runSeed('seed:demo', { DEMO_PASSWORD });

    expect(result.status).not.toBe(0);
    expect(result.output).toContain('Reset procedure:');
    expect(result.output).toContain('DROP DATABASE');
    expect(result.output).toContain('yarn migration:run');
    expect(result.output).toContain('yarn seed:demo');
    expect(result.output).toContain(
      'Found existing rows (users: 1, asset_categories: 3, assets: 0)',
    );
    expect(result.output).not.toContain(DEMO_PASSWORD);
    expect(result.output).not.toContain('$argon2');
    expect(await getDatabaseSnapshot()).toEqual(before);
  });
});

describe('seed:demo', () => {
  let demoRun: ScriptResult;
  let demoSummary: DemoSummary;

  beforeAll(async () => {
    await resetDatabase();
    demoRun = runSeed('seed:demo', { DEMO_PASSWORD });

    if (demoRun.status !== 0) {
      throw new Error(
        `seed:demo failed (exit ${String(demoRun.status)}): ${demoRun.output}`,
      );
    }

    demoSummary = extractSummary<DemoSummary>(
      demoRun.output,
      'seed:demo complete: ',
    );
  });

  it('prints deterministic counts and Argon2id parameters without secrets', () => {
    expect(demoRun.output).not.toContain(DEMO_PASSWORD);
    expect(demoRun.output).not.toContain('$argon2');
    expect(demoRun.output).not.toContain('passwordHash');
    expect(demoRun.output).not.toContain('password_hash');

    expect(demoSummary).toEqual({
      revision: 1,
      accounts: {
        total: 50,
        systemAdmin: 10,
        viewer: 40,
        active: 40,
        inactive: 10,
      },
      categories: {
        total: 10,
        initial: 3,
        test: 7,
      },
      assets: {
        nonDeleted: 10000,
        softDeleted: 100,
        total: 10100,
        byStatus: {
          good: 6000,
          needs_maintenance: 2500,
          out_of_service: 1500,
        },
        denseCluster: 1000,
        perCategoryNonDeleted: 1000,
      },
      photos: {
        total: 500,
        png: 250,
        jpg: 250,
      },
      registrationDates: {
        from: '2026-01-01',
        to: '2026-11-30',
      },
      argon2id: EXPECTED_ARGON2_PARAMETERS,
    });
  });

  it('creates 50 accounts across both roles and statuses with Argon2id-hashed test-only passwords', async () => {
    const users = await dataSource.query<UserRow[]>(`
      SELECT id, name, username, password_hash, role, status
      FROM users
      ORDER BY username
    `);
    expect(users).toHaveLength(50);

    const roleStatusCounts = new Map<string, number>();
    for (const user of users) {
      const key = `${user.role}:${user.status}`;
      roleStatusCounts.set(key, (roleStatusCounts.get(key) ?? 0) + 1);
    }
    expect(Object.fromEntries(roleStatusCounts)).toEqual({
      'system_admin:active': 8,
      'system_admin:inactive': 2,
      'viewer:active': 32,
      'viewer:inactive': 8,
    });

    const expectedUsernames = [
      ...Array.from(
        { length: 10 },
        (_, index) => `admin.${String(index + 1).padStart(2, '0')}`,
      ),
      ...Array.from(
        { length: 40 },
        (_, index) => `viewer.${String(index + 1).padStart(2, '0')}`,
      ),
    ];
    expect(users.map((user) => user.username)).toEqual(expectedUsernames);
    expect(
      users.every(
        (user) =>
          user.name.trim().length > 0 &&
          user.username.trim().length > 0 &&
          !user.name.includes(DEMO_PASSWORD) &&
          !user.username.includes(DEMO_PASSWORD),
      ),
    ).toBe(true);

    const hashes = users.map((user) => user.password_hash);
    expect(new Set(hashes).size).toBe(50);
    expect(
      users.every(
        (user) =>
          user.password_hash !== DEMO_PASSWORD &&
          !user.password_hash.includes(DEMO_PASSWORD) &&
          user.password_hash.startsWith('$argon2id$') &&
          user.password_hash.includes('m=19456,t=2,p=1'),
      ),
    ).toBe(true);
    expect(demoRun.output).not.toContain(hashes[0]);
    expect(demoRun.output).not.toContain(hashes[49]);

    const verificationResults = await Promise.all(
      hashes.map((hash) => argon2.verify(hash, DEMO_PASSWORD)),
    );
    expect(verificationResults.every(Boolean)).toBe(true);
    expect(await argon2.verify(hashes[0], WRONG_PASSWORD)).toBe(false);
  });

  it('creates 10 bilingual categories including the three initial ones', async () => {
    const categories = await dataSource.query<CategoryRow[]>(`
      SELECT id, name_ar, name_en, description FROM asset_categories
    `);
    expect(categories).toHaveLength(10);
    expect(new Set(categories.map((row) => row.name_ar)).size).toBe(10);
    expect(
      new Set(categories.map((row) => row.name_en.toLowerCase())).size,
    ).toBe(10);

    const byEnglishName = new Map(categories.map((row) => [row.name_en, row]));
    for (const expected of EXPECTED_INITIAL_CATEGORIES) {
      expect(byEnglishName.get(expected.nameEn)?.name_ar).toBe(expected.nameAr);
    }
    const initialEnglishNames = new Set<string>(
      EXPECTED_INITIAL_CATEGORIES.map((category) => category.nameEn),
    );
    expect(
      categories.filter((row) => !initialEnglishNames.has(row.name_en)),
    ).toHaveLength(7);

    for (const category of categories) {
      expect(category.name_ar).toMatch(/[\u0600-\u06FF]/);
      expect(category.name_en).toMatch(/[A-Za-z]/);
      expect(category.description).not.toBeNull();
      expect((category.description ?? '').trim().length).toBeGreaterThan(0);
      expect(category.description).toMatch(/[\u0600-\u06FF]/);
      expect(category.description).toMatch(/[A-Za-z]/);
    }
  });

  it('creates 10,000 non-deleted assets across all categories and statuses plus 100 soft-deleted rows', async () => {
    const totals = await dataSource.query<
      Array<{
        total: number;
        non_deleted: number;
        soft_deleted: number;
        distinct_asset_numbers: number;
      }>
    >(`
      SELECT count(*)::int AS total,
             count(*) FILTER (WHERE deleted_at IS NULL)::int AS non_deleted,
             count(*) FILTER (WHERE deleted_at IS NOT NULL)::int AS soft_deleted,
             count(DISTINCT asset_number)::int AS distinct_asset_numbers
      FROM assets
    `);
    expect(totals[0]).toEqual({
      total: 10100,
      non_deleted: 10000,
      soft_deleted: 100,
      distinct_asset_numbers: 10100,
    });

    const statusRows = await dataSource.query<
      Array<{ status: string; count: number }>
    >(`
      SELECT status::text AS status, count(*)::int AS count
      FROM assets
      WHERE deleted_at IS NULL
      GROUP BY status
    `);
    expect(
      Object.fromEntries(statusRows.map((row) => [row.status, row.count])),
    ).toEqual({
      good: 6000,
      needs_maintenance: 2500,
      out_of_service: 1500,
    });

    const nonDeletedCategories = await dataSource.query<
      Array<{ category_id: string; count: number }>
    >(`
      SELECT category_id, count(*)::int AS count
      FROM assets
      WHERE deleted_at IS NULL
      GROUP BY category_id
    `);
    expect(nonDeletedCategories).toHaveLength(10);
    expect(nonDeletedCategories.every((row) => row.count === 1000)).toBe(true);

    const softDeletedCategories = await dataSource.query<
      Array<{ category_id: string; count: number }>
    >(`
      SELECT category_id, count(*)::int AS count
      FROM assets
      WHERE deleted_at IS NOT NULL
      GROUP BY category_id
    `);
    expect(softDeletedCategories).toHaveLength(10);
    expect(softDeletedCategories.every((row) => row.count === 10)).toBe(true);

    const invalidRows = await dataSource.query<Array<{ count: number }>>(`
      SELECT count(*)::int AS count
      FROM assets a
      JOIN users u ON u.id = a.created_by_user_id
      WHERE btrim(a.name) = ''
         OR btrim(a.name_search) = ''
         OR a.asset_number !~ '^AST-[0-9]{6}$'
         OR (a.deleted_at IS NOT NULL AND a.deleted_at <= a.created_at)
         OR u.role <> 'system_admin'
         OR u.status <> 'active'
    `);
    expect(invalidRows[0]?.count).toBe(0);

    const creatorRows = await dataSource.query<Array<{ count: number }>>(`
      SELECT count(DISTINCT created_by_user_id)::int AS count FROM assets
    `);
    expect(creatorRows[0]?.count).toBe(8);
  });

  it('stores normalized searchable names for seeded assets', async () => {
    const rows = await dataSource.query<
      Array<{ name: string; name_search: string }>
    >(`SELECT name, name_search FROM assets`);

    expect(rows).toHaveLength(10100);
    expect(
      rows.every(
        (row) => row.name_search === normalizeAssetNameForSearch(row.name),
      ),
    ).toBe(true);
    expect(
      rows.some((row) => row.name.includes('\u0625\u0646\u0627\u0631\u0629')),
    ).toBe(true);
    expect(
      rows.some((row) =>
        normalizeAssetNameForSearch(row.name).includes(
          '\u0639\u0645\u0648\u062f \u0627\u0646\u0627\u0631\u0647',
        ),
      ),
    ).toBe(true);
  });

  it('stores valid KSA coordinates with a 1,000-asset dense Riyadh cluster and registration dates across 11 months', async () => {
    const points = await dataSource.query<
      Array<{ latitude: number; longitude: number; srid: number }>
    >(`
      SELECT ST_Y(location::geometry) AS latitude,
             ST_X(location::geometry) AS longitude,
             ST_SRID(location::geometry) AS srid
      FROM assets
    `);
    expect(points).toHaveLength(10100);
    expect(
      points.every(
        (point) =>
          point.srid === 4326 &&
          isPointInsideKsa(Number(point.latitude), Number(point.longitude)),
      ),
    ).toBe(true);

    const denseCluster = await dataSource.query<Array<{ count: number }>>(`
      SELECT count(*)::int AS count
      FROM assets
      WHERE deleted_at IS NULL
        AND ST_DWithin(
          location,
          ST_SetSRID(ST_MakePoint(46.6753, 24.7136), 4326)::geography,
          1000
        )
    `);
    expect(denseCluster[0]?.count).toBe(1000);

    const monthRows = await dataSource.query<Array<{ month: string }>>(`
      SELECT DISTINCT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month
      FROM assets
      WHERE deleted_at IS NULL
      ORDER BY month
    `);
    expect(monthRows.map((row) => row.month)).toEqual(
      EXPECTED_REGISTRATION_MONTHS,
    );

    const bounds = await dataSource.query<
      Array<{ min_created: Date | string; max_created: Date | string }>
    >(`
      SELECT min(created_at) AS min_created, max(created_at) AS max_created
      FROM assets
      WHERE deleted_at IS NULL
    `);
    expect(new Date(bounds[0].min_created).getTime()).toBeGreaterThanOrEqual(
      Date.UTC(2026, 0, 1),
    );
    expect(new Date(bounds[0].max_created).getTime()).toBeLessThan(
      Date.UTC(2026, 11, 1),
    );
  });

  it('stores 500 deterministic small valid PNG/JPG photos under UPLOADS_DIR and none for other assets', async () => {
    const photoCounts = await dataSource.query<
      Array<{
        with_photo: number;
        png: number;
        jpg: number;
        without_photo: number;
      }>
    >(`
      SELECT count(*) FILTER (WHERE photo_path IS NOT NULL)::int AS with_photo,
             count(*) FILTER (WHERE photo_path LIKE '%.png')::int AS png,
             count(*) FILTER (WHERE photo_path LIKE '%.jpg')::int AS jpg,
             count(*) FILTER (WHERE photo_path IS NULL)::int AS without_photo
      FROM assets
      WHERE deleted_at IS NULL
    `);
    expect(photoCounts[0]).toEqual({
      with_photo: 500,
      png: 250,
      jpg: 250,
      without_photo: 9500,
    });

    const softDeletedPhotos = await dataSource.query<Array<{ count: number }>>(`
      SELECT count(*)::int AS count
      FROM assets
      WHERE deleted_at IS NOT NULL AND photo_path IS NOT NULL
    `);
    expect(softDeletedPhotos[0]?.count).toBe(0);

    const photoRows = await dataSource.query<PhotoRow[]>(`
      SELECT id, photo_path
      FROM assets
      WHERE deleted_at IS NULL AND photo_path IS NOT NULL
      ORDER BY asset_number
    `);
    expect(photoRows).toHaveLength(500);

    const uploadsRoot = path.resolve(uploadsDir);
    const seenPaths = new Set<string>();
    for (const row of photoRows) {
      const photoPath = row.photo_path;
      expect(photoPath).not.toBeNull();
      if (photoPath === null) {
        continue;
      }
      expect(photoPath).toMatch(FLAT_PHOTO_KEY_PATTERN);
      expect(isValidPhotoKey(photoPath)).toBe(true);
      expect(seenPaths.has(photoPath)).toBe(false);
      seenPaths.add(photoPath);

      const absolutePath = path.resolve(uploadsRoot, photoPath);
      expect(path.dirname(absolutePath)).toBe(uploadsRoot);
      const bytes = await readFile(absolutePath);
      expect(bytes.length).toBeGreaterThan(0);
      expect(bytes.length).toBeLessThan(4096);
      expect(
        validatePhotoFile({
          originalname: path.basename(photoPath),
          size: bytes.length,
          buffer: bytes,
        }),
      ).toBeNull();

      if (photoPath.endsWith('.png')) {
        expect(Array.from(bytes.subarray(0, 8))).toEqual([
          0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
        ]);
      } else {
        expect(Array.from(bytes.subarray(0, 3))).toEqual([0xff, 0xd8, 0xff]);
      }
    }

    const uploadedFiles = await listFilesRecursive(uploadsRoot);
    expect(uploadedFiles).toHaveLength(500);

    const rootEntries = await readdir(uploadsRoot, { withFileTypes: true });
    expect(rootEntries).toHaveLength(500);
    expect(rootEntries.every((entry) => entry.isFile())).toBe(true);
  });

  it('serves seeded flat-key photos from the authenticated photo endpoint', async () => {
    const samples = await dataSource.query<
      Array<{ photo_path: string; extension: string }>
    >(`
      SELECT DISTINCT ON (right(photo_path, 4))
             photo_path,
             right(photo_path, 4) AS extension
      FROM assets
      WHERE deleted_at IS NULL AND photo_path IS NOT NULL
      ORDER BY right(photo_path, 4), asset_number
    `);
    expect(samples.map((sample) => sample.extension).sort()).toEqual([
      '.jpg',
      '.png',
    ]);

    process.env.DATABASE_URL = testDatabaseUrl;
    process.env.UPLOADS_DIR = uploadsDir;
    process.env.LOG_DIR = logDir;
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app: INestApplication<App> = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    try {
      const server = app.getHttpServer();
      const signIn = await request(server)
        .post('/api/v1/auth/sign-in')
        .set('Origin', ORIGIN)
        .send({ username: DEMO_SIGN_IN_USERNAME, password: DEMO_PASSWORD })
        .expect(200);
      const sessionCookie = extractSessionCookie(signIn);
      if (!sessionCookie) {
        throw new Error('Expected a demo sign-in session cookie');
      }

      for (const sample of samples) {
        const key = sample.photo_path;
        expect(key).toMatch(FLAT_PHOTO_KEY_PATTERN);
        const expectedContentType =
          sample.extension === '.png' ? 'image/png' : 'image/jpeg';
        const storedBytes = await readFile(path.resolve(uploadsDir, key));

        const anonymous = await request(server)
          .get(`/api/v1/photos/${key}`)
          .expect(401);
        expect(anonymous.body).toEqual({
          error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
        });

        const response = await request(server)
          .get(`/api/v1/photos/${key}`)
          .set('Cookie', sessionCookie)
          .expect(200);
        expect(response.headers['content-type']).toBe(expectedContentType);
        expect(Buffer.isBuffer(response.body)).toBe(true);
        expect((response.body as Buffer).equals(storedBytes)).toBe(true);
        expect((response.body as Buffer).length).toBeGreaterThan(0);
      }
    } finally {
      await app.close();
    }
  });

  it('refuses a second demo run with the documented reset procedure and duplicates nothing', async () => {
    const before = await getDatabaseSnapshot();
    expect(before).toEqual({
      users: 50,
      asset_categories: 10,
      assets: 10100,
      max_asset_number: 'AST-010100',
    });

    const rerun = runSeed('seed:demo', { DEMO_PASSWORD });

    expect(rerun.status).not.toBe(0);
    expect(rerun.output).toContain('Reset procedure:');
    expect(rerun.output).toContain('DROP DATABASE');
    expect(rerun.output).toContain('yarn migration:run');
    expect(rerun.output).toContain('yarn seed:demo');
    expect(rerun.output).toContain(
      'Found existing rows (users: 50, asset_categories: 10, assets: 10100)',
    );
    expect(rerun.output).not.toContain(DEMO_PASSWORD);
    expect(rerun.output).not.toContain('$argon2');

    expect(await getDatabaseSnapshot()).toEqual(before);
    expect(await listFilesRecursive(uploadsDir)).toHaveLength(500);
  });
});
