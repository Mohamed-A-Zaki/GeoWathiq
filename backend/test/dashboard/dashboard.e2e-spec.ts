import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource, EntityManager } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/main';
import { AssetsService } from '../../src/modules/assets/assets.service';
import { PasswordHasher } from '../../src/modules/auth/password-hasher.service';
import { SignInThrottle } from '../../src/modules/auth/sign-in-throttle';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../database/helpers/test-database';
import { prepareFreshMigratedDatabase } from './helpers/dashboard-test-database';

const ORIGIN = 'http://localhost:5173';
const PASSWORD = 'CorrectHorse1';
const OLD_TIME = new Date(Date.now() - 24 * 60 * 60 * 1000);

const ADMIN_ID = '0192f0c4-0000-7000-8000-000000000201';
const VIEWER_ID = '0192f0c4-0000-7000-8000-000000000202';

const CATEGORY_1_ID = '0192f0c4-0000-7000-8000-000000000301';
const CATEGORY_2_ID = '0192f0c4-0000-7000-8000-000000000302';
const CATEGORY_3_ID = '0192f0c4-0000-7000-8000-000000000303';
const CATEGORY_4_ID = '0192f0c4-0000-7000-8000-000000000304';
const CATEGORY_5_ID = '0192f0c4-0000-7000-8000-000000000305';

const ARABIC_CATEGORY_NAME = 'أعمدة الإنارة';
const ENGLISH_CATEGORY_NAME = 'Light poles';
const ARABIC_CATEGORY_NAME_2 = 'الأشجار';
const ENGLISH_CATEGORY_NAME_2 = 'Trees';
const ARABIC_CATEGORY_NAME_3 = 'اللوحات الإرشادية';
const ENGLISH_CATEGORY_NAME_3 = 'Guide signs';
const ARABIC_CATEGORY_NAME_4 = 'مقاعد الحدائق';
const ENGLISH_CATEGORY_NAME_4 = 'Park benches';
const ARABIC_CATEGORY_NAME_5 = 'صناديق النفايات';
const ENGLISH_CATEGORY_NAME_5 = 'Waste bins';

const RIYADH = { latitude: 24.7136, longitude: 46.6753 };

const UNAUTHORIZED_BODY = {
  error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
};

const INTERNAL_ERROR_BODY = {
  error: { code: 'INTERNAL_SERVER_ERROR', message: 'Internal server error' },
};

const SUMMARY_KEYS = ['byCategory', 'byStatus', 'total'];
const CATEGORY_KEYS = ['categoryId', 'count', 'nameAr', 'nameEn'];
const STATUS_KEYS = ['count', 'status'];

type DashboardStatus = 'good' | 'needs_maintenance' | 'out_of_service';

interface DashboardCategoryCount {
  categoryId: string;
  nameAr: string;
  nameEn: string;
  count: number;
}

interface DashboardStatusCount {
  status: DashboardStatus;
  count: number;
}

interface DashboardSummary {
  total: number;
  byCategory: DashboardCategoryCount[];
  byStatus: DashboardStatusCount[];
}

interface SeedAccountInput {
  id: string;
  name: string;
  username: string;
  role: 'system_admin' | 'viewer';
}

interface SeedCategoryInput {
  id: string;
  nameAr: string;
  nameEn: string;
  createdAt?: Date;
}

interface SeedAssetInput {
  id?: string;
  categoryId: string;
  status?: DashboardStatus;
  createdBy?: string;
  deletedAt?: Date | null;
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

function sessionCookie(response: { headers: unknown }): string {
  const header = headerValues(response, 'set-cookie').find((value) =>
    value.startsWith('gw_session='),
  );
  if (!header) {
    throw new Error('Expected a session cookie');
  }
  return header.split(';')[0];
}

function expectCountsAreIntegers(summary: DashboardSummary): void {
  expect(Number.isInteger(summary.total)).toBe(true);
  expect(summary.total).toBeGreaterThanOrEqual(0);
  for (const category of summary.byCategory) {
    expect(typeof category.count).toBe('number');
    expect(Number.isInteger(category.count)).toBe(true);
    expect(category.count).toBeGreaterThanOrEqual(0);
  }
  for (const status of summary.byStatus) {
    expect(typeof status.count).toBe('number');
    expect(Number.isInteger(status.count)).toBe(true);
    expect(status.count).toBeGreaterThanOrEqual(0);
  }
}

function expectSummaryShape(summary: DashboardSummary): void {
  expect(Object.keys(summary).sort()).toEqual(SUMMARY_KEYS);
  for (const category of summary.byCategory) {
    expect(Object.keys(category).sort()).toEqual(CATEGORY_KEYS);
    expect(typeof category.categoryId).toBe('string');
    expect(typeof category.nameAr).toBe('string');
    expect(typeof category.nameEn).toBe('string');
  }
  for (const status of summary.byStatus) {
    expect(Object.keys(status).sort()).toEqual(STATUS_KEYS);
  }
}

function expectConsistentTotals(summary: DashboardSummary): void {
  const categorySum = summary.byCategory.reduce(
    (sum, category) => sum + category.count,
    0,
  );
  const statusSum = summary.byStatus.reduce(
    (sum, status) => sum + status.count,
    0,
  );
  expect(summary.total).toBe(categorySum);
  expect(summary.total).toBe(statusSum);
}

describe('Dashboard backend (e2e)', () => {
  jest.setTimeout(120000);

  let app: INestApplication<App>;
  let dataSource: DataSource;
  let assetsService: AssetsService;
  let passwordHash: string;
  let testRootDir: string;
  let seedAssetSequence = 0;

  function nextSeedAssetId(): string {
    seedAssetSequence += 1;
    return `0192f0c4-0000-7000-8000-${String(8000 + seedAssetSequence).padStart(12, '0')}`;
  }

  async function insertAccount(input: SeedAccountInput): Promise<void> {
    await dataSource.query(
      `INSERT INTO users (id, name, username, password_hash, role, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5::user_role, 'active'::account_status, $6, $6)`,
      [
        input.id,
        input.name,
        input.username,
        passwordHash,
        input.role,
        OLD_TIME,
      ],
    );
  }

  function seedDefaultAdmin(): Promise<void> {
    return insertAccount({
      id: ADMIN_ID,
      name: 'System Admin',
      username: 'admin.user',
      role: 'system_admin',
    });
  }

  function seedViewer(): Promise<void> {
    return insertAccount({
      id: VIEWER_ID,
      name: 'Field Viewer',
      username: 'viewer.one',
      role: 'viewer',
    });
  }

  async function insertCategory(input: SeedCategoryInput): Promise<void> {
    const createdAt = input.createdAt ?? new Date();
    await dataSource.query(
      `INSERT INTO asset_categories (id, name_ar, name_en, description, created_at, updated_at)
       VALUES ($1, $2, $3, NULL, $4, $4)`,
      [input.id, input.nameAr, input.nameEn, createdAt],
    );
  }

  async function seedAsset(input: SeedAssetInput): Promise<string> {
    const id = input.id ?? nextSeedAssetId();
    await dataSource.query(
      `INSERT INTO assets (id, name, name_search, category_id, status, location,
                           photo_path, notes, created_by_user_id,
                           created_at, updated_at, deleted_at)
       VALUES ($1, $2, $2, $3, $4::asset_status,
               ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography,
               NULL, NULL, $7, $8, $8, $9)`,
      [
        id,
        'أصل تجريبي',
        input.categoryId,
        input.status ?? 'good',
        RIYADH.longitude,
        RIYADH.latitude,
        input.createdBy ?? ADMIN_ID,
        OLD_TIME,
        input.deletedAt ?? null,
      ],
    );
    return id;
  }

  async function signIn(username = 'admin.user'): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('Origin', ORIGIN)
      .send({ username, password: PASSWORD })
      .expect(200);
    return sessionCookie(response);
  }

  async function getSummary(cookie: string): Promise<DashboardSummary> {
    const response = await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary')
      .set('Cookie', cookie)
      .expect(200);
    const summary = response.body as DashboardSummary;
    expectSummaryShape(summary);
    expectCountsAreIntegers(summary);
    return summary;
  }

  beforeAll(async () => {
    const testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);
    await prepareFreshMigratedDatabase(testDatabaseUrl);
    process.env.DATABASE_URL = testDatabaseUrl;

    testRootDir = mkdtempSync(join(tmpdir(), 'geowathiq-dashboard-test-'));
    process.env.LOG_DIR = join(testRootDir, 'logs');
    process.env.UPLOADS_DIR = join(testRootDir, 'uploads');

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
    assetsService = app.get(AssetsService);
    passwordHash = await app.get(PasswordHasher).hash(PASSWORD);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    rmSync(testRootDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    await dataSource.query('DELETE FROM "assets"');
    await dataSource.query('DELETE FROM "asset_categories"');
    await dataSource.query('DELETE FROM "users"');
    await dataSource.query('ALTER SEQUENCE "asset_number_seq" RESTART WITH 1');
    seedAssetSequence = 0;
    app.get(SignInThrottle).reset();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('authentication, roles, and OpenAPI', () => {
    it('returns 401 UNAUTHORIZED with the shared error envelope for unauthenticated requests', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      await seedAsset({ categoryId: CATEGORY_1_ID });

      const response = await request(app.getHttpServer())
        .get('/api/v1/dashboard/summary')
        .expect(401);

      expect(response.body).toEqual(UNAUTHORIZED_BODY);
      expect(JSON.stringify(response.body)).not.toMatch(/total|byCategory/);
    });

    it('returns 200 with the same summary contract for System Admin and Viewer', async () => {
      await seedDefaultAdmin();
      await seedViewer();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
        createdAt: new Date('2026-12-15T08:00:00.000Z'),
      });
      await insertCategory({
        id: CATEGORY_2_ID,
        nameAr: ARABIC_CATEGORY_NAME_2,
        nameEn: ENGLISH_CATEGORY_NAME_2,
        createdAt: new Date('2026-12-16T08:00:00.000Z'),
      });
      await seedAsset({ categoryId: CATEGORY_1_ID, status: 'out_of_service' });
      await seedAsset({ categoryId: CATEGORY_1_ID, status: 'good' });
      await seedAsset({
        categoryId: CATEGORY_2_ID,
        status: 'needs_maintenance',
        deletedAt: new Date('2026-12-17T09:00:00.000Z'),
      });

      const adminSummary = await getSummary(await signIn('admin.user'));
      const viewerSummary = await getSummary(await signIn('viewer.one'));

      expect(adminSummary).toEqual(viewerSummary);
      expect(adminSummary).toEqual({
        total: 2,
        byCategory: [
          {
            categoryId: CATEGORY_1_ID,
            nameAr: ARABIC_CATEGORY_NAME,
            nameEn: ENGLISH_CATEGORY_NAME,
            count: 2,
          },
          {
            categoryId: CATEGORY_2_ID,
            nameAr: ARABIC_CATEGORY_NAME_2,
            nameEn: ENGLISH_CATEGORY_NAME_2,
            count: 0,
          },
        ],
        byStatus: [
          { status: 'good', count: 1 },
          { status: 'needs_maintenance', count: 0 },
          { status: 'out_of_service', count: 1 },
        ],
      });
    });

    it('documents GET /api/dashboard/summary in the OpenAPI document', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);
      const document = response.body as {
        paths: Record<string, Record<string, unknown>>;
        components?: { schemas?: Record<string, Record<string, unknown>> };
      };
      const summaryPath = Object.keys(document.paths).find((path) =>
        path.endsWith('/dashboard/summary'),
      ) as string;

      expect(summaryPath).toBeDefined();
      expect(document.paths[summaryPath]).toHaveProperty('get');

      const schemas = document.components?.schemas ?? {};
      expect(schemas).toHaveProperty('DashboardSummaryResponseDto');
      expect(schemas).toHaveProperty('DashboardCategoryCountDto');
      expect(schemas).toHaveProperty('DashboardStatusCountDto');
      const summarySchema = schemas.DashboardSummaryResponseDto as {
        properties?: Record<string, unknown>;
      };
      expect(Object.keys(summarySchema.properties ?? {})).toEqual(
        expect.arrayContaining(['total', 'byCategory', 'byStatus']),
      );
    });

    it('returns the shared 500 envelope without SQL or stack traces when aggregation fails', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      jest
        .spyOn(assetsService, 'getAssetAggregates')
        .mockRejectedValue(
          new Error(
            'SELECT "secret" FROM "assets"; at Object.<anonymous> (/app/assets.service.ts:12:3)',
          ),
        );

      const response = await request(app.getHttpServer())
        .get('/api/v1/dashboard/summary')
        .set('Cookie', cookie)
        .expect(500);

      expect(response.body).toEqual(INTERNAL_ERROR_BODY);
      const serialized = JSON.stringify(response.body);
      expect(serialized).not.toContain('SELECT');
      expect(serialized).not.toContain('assets.service.ts');
      expect(serialized).not.toContain('stack');
    });
  });

  describe('aggregate scope, zero filling, and ordering', () => {
    it('counts only non-deleted assets across all statuses and includes empty and soft-deleted-only categories with zero', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
        createdAt: new Date('2026-12-15T08:00:00.000Z'),
      });
      await insertCategory({
        id: CATEGORY_2_ID,
        nameAr: ARABIC_CATEGORY_NAME_2,
        nameEn: ENGLISH_CATEGORY_NAME_2,
        createdAt: new Date('2026-12-16T08:00:00.000Z'),
      });
      await insertCategory({
        id: CATEGORY_3_ID,
        nameAr: ARABIC_CATEGORY_NAME_3,
        nameEn: ENGLISH_CATEGORY_NAME_3,
        createdAt: new Date('2026-12-17T08:00:00.000Z'),
      });

      await seedAsset({ categoryId: CATEGORY_1_ID, status: 'good' });
      await seedAsset({ categoryId: CATEGORY_1_ID, status: 'good' });
      await seedAsset({
        categoryId: CATEGORY_1_ID,
        status: 'needs_maintenance',
      });
      await seedAsset({ categoryId: CATEGORY_1_ID, status: 'out_of_service' });
      await seedAsset({
        categoryId: CATEGORY_1_ID,
        status: 'good',
        deletedAt: new Date('2026-12-18T08:00:00.000Z'),
      });
      await seedAsset({
        categoryId: CATEGORY_3_ID,
        status: 'out_of_service',
        deletedAt: new Date('2026-12-18T09:00:00.000Z'),
      });

      const summary = await getSummary(await signIn());

      expect(summary).toEqual({
        total: 4,
        byCategory: [
          {
            categoryId: CATEGORY_1_ID,
            nameAr: ARABIC_CATEGORY_NAME,
            nameEn: ENGLISH_CATEGORY_NAME,
            count: 4,
          },
          {
            categoryId: CATEGORY_2_ID,
            nameAr: ARABIC_CATEGORY_NAME_2,
            nameEn: ENGLISH_CATEGORY_NAME_2,
            count: 0,
          },
          {
            categoryId: CATEGORY_3_ID,
            nameAr: ARABIC_CATEGORY_NAME_3,
            nameEn: ENGLISH_CATEGORY_NAME_3,
            count: 0,
          },
        ],
        byStatus: [
          { status: 'good', count: 2 },
          { status: 'needs_maintenance', count: 1 },
          { status: 'out_of_service', count: 1 },
        ],
      });
      expectConsistentTotals(summary);
    });

    it('returns all three statuses in fixed order with numeric zeros for missing statuses', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      await seedAsset({ categoryId: CATEGORY_1_ID, status: 'good' });
      await seedAsset({ categoryId: CATEGORY_1_ID, status: 'good' });
      await seedAsset({
        categoryId: CATEGORY_1_ID,
        status: 'out_of_service',
        deletedAt: new Date('2026-12-18T08:00:00.000Z'),
      });

      const summary = await getSummary(await signIn());

      expect(summary.byStatus).toEqual([
        { status: 'good', count: 2 },
        { status: 'needs_maintenance', count: 0 },
        { status: 'out_of_service', count: 0 },
      ]);
      expect(summary.byStatus.map((entry) => entry.status)).toEqual([
        'good',
        'needs_maintenance',
        'out_of_service',
      ]);
      expectConsistentTotals(summary);
    });

    it('returns zeros for every category and status when categories exist but there are no assets', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
        createdAt: new Date('2026-12-15T08:00:00.000Z'),
      });
      await insertCategory({
        id: CATEGORY_2_ID,
        nameAr: ARABIC_CATEGORY_NAME_2,
        nameEn: ENGLISH_CATEGORY_NAME_2,
        createdAt: new Date('2026-12-16T08:00:00.000Z'),
      });

      const summary = await getSummary(await signIn());

      expect(summary).toEqual({
        total: 0,
        byCategory: [
          {
            categoryId: CATEGORY_1_ID,
            nameAr: ARABIC_CATEGORY_NAME,
            nameEn: ENGLISH_CATEGORY_NAME,
            count: 0,
          },
          {
            categoryId: CATEGORY_2_ID,
            nameAr: ARABIC_CATEGORY_NAME_2,
            nameEn: ENGLISH_CATEGORY_NAME_2,
            count: 0,
          },
        ],
        byStatus: [
          { status: 'good', count: 0 },
          { status: 'needs_maintenance', count: 0 },
          { status: 'out_of_service', count: 0 },
        ],
      });
    });

    it('returns total 0, no categories, and zero statuses for an empty database', async () => {
      await seedDefaultAdmin();

      const summary = await getSummary(await signIn());

      expect(summary).toEqual({
        total: 0,
        byCategory: [],
        byStatus: [
          { status: 'good', count: 0 },
          { status: 'needs_maintenance', count: 0 },
          { status: 'out_of_service', count: 0 },
        ],
      });
      expectConsistentTotals(summary);
    });

    it('orders categories by created_at ascending then id ascending with bilingual names', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_5_ID,
        nameAr: ARABIC_CATEGORY_NAME_5,
        nameEn: ENGLISH_CATEGORY_NAME_5,
        createdAt: new Date('2026-12-17T08:00:00.000Z'),
      });
      await insertCategory({
        id: CATEGORY_3_ID,
        nameAr: ARABIC_CATEGORY_NAME_3,
        nameEn: ENGLISH_CATEGORY_NAME_3,
        createdAt: new Date('2026-12-16T08:00:00.000Z'),
      });
      await insertCategory({
        id: CATEGORY_2_ID,
        nameAr: ARABIC_CATEGORY_NAME_2,
        nameEn: ENGLISH_CATEGORY_NAME_2,
        createdAt: new Date('2026-12-15T08:00:00.000Z'),
      });
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
        createdAt: new Date('2026-12-15T08:00:00.000Z'),
      });
      await insertCategory({
        id: CATEGORY_4_ID,
        nameAr: ARABIC_CATEGORY_NAME_4,
        nameEn: ENGLISH_CATEGORY_NAME_4,
        createdAt: new Date('2026-12-16T08:00:00.000Z'),
      });

      const summary = await getSummary(await signIn());

      expect(summary.byCategory).toEqual([
        {
          categoryId: CATEGORY_1_ID,
          nameAr: ARABIC_CATEGORY_NAME,
          nameEn: ENGLISH_CATEGORY_NAME,
          count: 0,
        },
        {
          categoryId: CATEGORY_2_ID,
          nameAr: ARABIC_CATEGORY_NAME_2,
          nameEn: ENGLISH_CATEGORY_NAME_2,
          count: 0,
        },
        {
          categoryId: CATEGORY_3_ID,
          nameAr: ARABIC_CATEGORY_NAME_3,
          nameEn: ENGLISH_CATEGORY_NAME_3,
          count: 0,
        },
        {
          categoryId: CATEGORY_4_ID,
          nameAr: ARABIC_CATEGORY_NAME_4,
          nameEn: ENGLISH_CATEGORY_NAME_4,
          count: 0,
        },
        {
          categoryId: CATEGORY_5_ID,
          nameAr: ARABIC_CATEGORY_NAME_5,
          nameEn: ENGLISH_CATEGORY_NAME_5,
          count: 0,
        },
      ]);
      expect(summary.byCategory.map((entry) => entry.categoryId)).toEqual([
        CATEGORY_1_ID,
        CATEGORY_2_ID,
        CATEGORY_3_ID,
        CATEGORY_4_ID,
        CATEGORY_5_ID,
      ]);
    });
  });

  describe('consistent snapshot transaction', () => {
    it('computes every aggregate inside one active read-only REPEATABLE READ transaction with internally consistent totals', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      await insertCategory({
        id: CATEGORY_2_ID,
        nameAr: ARABIC_CATEGORY_NAME_2,
        nameEn: ENGLISH_CATEGORY_NAME_2,
      });
      await seedAsset({ categoryId: CATEGORY_1_ID, status: 'good' });
      await seedAsset({
        categoryId: CATEGORY_1_ID,
        status: 'needs_maintenance',
      });
      await seedAsset({
        categoryId: CATEGORY_2_ID,
        status: 'out_of_service',
      });
      await seedAsset({
        categoryId: CATEGORY_2_ID,
        status: 'good',
        deletedAt: new Date('2026-12-18T08:00:00.000Z'),
      });

      const originalGetAggregates =
        assetsService.getAssetAggregates.bind(assetsService);
      const snapshots: Array<{
        active: boolean;
        isolation: string;
        readOnly: string;
      }> = [];
      const aggregateSpy = jest
        .spyOn(assetsService, 'getAssetAggregates')
        .mockImplementation(async (manager?: EntityManager) => {
          if (!(manager instanceof EntityManager)) {
            throw new Error('Expected a transaction-bound EntityManager');
          }
          const isolationRows = await manager.query<
            Array<Record<string, unknown>>
          >('SHOW transaction_isolation');
          const readOnlyRows = await manager.query<
            Array<Record<string, unknown>>
          >('SHOW transaction_read_only');
          const isolation = isolationRows[0]
            ? Object.values(isolationRows[0])[0]
            : undefined;
          const readOnly = readOnlyRows[0]
            ? Object.values(readOnlyRows[0])[0]
            : undefined;
          snapshots.push({
            active: manager.queryRunner?.isTransactionActive ?? false,
            isolation: typeof isolation === 'string' ? isolation : '',
            readOnly: typeof readOnly === 'string' ? readOnly : '',
          });
          return originalGetAggregates(manager);
        });

      const summary = await getSummary(await signIn());

      expect(aggregateSpy).toHaveBeenCalledTimes(1);
      expect(snapshots).toEqual([
        { active: true, isolation: 'repeatable read', readOnly: 'on' },
      ]);
      expect(summary.total).toBe(3);
      const categorySum = summary.byCategory.reduce(
        (sum, category) => sum + category.count,
        0,
      );
      const statusSum = summary.byStatus.reduce(
        (sum, status) => sum + status.count,
        0,
      );
      expect(summary.total).toBe(categorySum);
      expect(summary.total).toBe(statusSum);
    });
  });
});
