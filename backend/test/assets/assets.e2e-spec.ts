import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { ASSET_PHOTO_MAX_BYTES } from '../../src/common/validation';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/main';
import {
  AssetsService,
  type AssetAggregates,
  type AssetResponse,
} from '../../src/modules/assets/assets.service';
import { PasswordHasher } from '../../src/modules/auth/password-hasher.service';
import { SignInThrottle } from '../../src/modules/auth/sign-in-throttle';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../database/helpers/test-database';
import { prepareFreshMigratedDatabase } from './helpers/assets-test-database';

const ORIGIN = 'http://localhost:5173';
const PASSWORD = 'CorrectHorse1';
const BASE_TIME = new Date('2026-12-17T08:00:00.000Z');
const OLD_TIME = new Date(Date.now() - 24 * 60 * 60 * 1000);

const ADMIN_ID = '0192f0c4-0000-7000-8000-000000000201';
const VIEWER_ID = '0192f0c4-0000-7000-8000-000000000202';
const CATEGORY_1_ID = '0192f0c4-0000-7000-8000-000000000301';
const CATEGORY_2_ID = '0192f0c4-0000-7000-8000-000000000302';
const CATEGORY_3_ID = '0192f0c4-0000-7000-8000-000000000303';
const MISSING_ID = '0192f0c4-0000-7000-8000-000000000999';

const ARABIC_CATEGORY_NAME = 'أعمدة الإنارة';
const ENGLISH_CATEGORY_NAME = 'Light poles';
const ARABIC_CATEGORY_NAME_2 = 'الأشجار';
const ENGLISH_CATEGORY_NAME_2 = 'Trees';
const ARABIC_CATEGORY_NAME_3 = 'اللوحات الإرشادية';
const ENGLISH_CATEGORY_NAME_3 = 'Guide signs';

const RIYADH = { latitude: 24.7136, longitude: 46.6753 };
const JEDDAH = { latitude: 21.4858, longitude: 39.1925 };
const DAMMAM = { latitude: 26.4333, longitude: 50.1 };
const CAIRO = { latitude: 30.0444, longitude: 31.2357 };

const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const UUID_V7_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ASSET_NUMBER_PATTERN = /^AST-\d{6,}$/;
const PHOTO_KEY_PATTERN = /^[0-9a-f]{64}\.(?:jpg|jpeg|png)$/;

const ASSET_KEYS = [
  'assetNumber',
  'category',
  'createdAt',
  'createdByUserId',
  'id',
  'location',
  'name',
  'notes',
  'photoUrl',
  'status',
  'updatedAt',
];

const JPEG_HEADER = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const PNG_HEADER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const UNAUTHORIZED_BODY = {
  error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
};

const NOT_AUTHORIZED_BODY = {
  error: { code: 'NOT_AUTHORIZED', message: 'Not authorized' },
};

const ASSET_NOT_FOUND_BODY = {
  error: { code: 'ASSET_NOT_FOUND', message: 'Asset not found' },
};

const CATEGORY_NOT_FOUND_BODY = {
  error: { code: 'CATEGORY_NOT_FOUND', message: 'Category not found' },
};

const PHOTO_NOT_FOUND_BODY = {
  error: { code: 'PHOTO_NOT_FOUND', message: 'Photo not found' },
};

const PHOTO_TOO_LARGE_BODY = {
  error: {
    code: 'PHOTO_TOO_LARGE',
    message: 'The photo must be 5 MB or smaller',
  },
};

const PHOTO_TYPE_INVALID_BODY = {
  error: {
    code: 'PHOTO_TYPE_INVALID',
    message: 'The photo must be a JPEG or PNG image',
  },
};

const PHOTO_REQUIRED_BODY = {
  error: { code: 'PHOTO_REQUIRED', message: 'A photo file is required' },
};

const PHOTO_COUNT_INVALID_BODY = {
  error: {
    code: 'PHOTO_COUNT_INVALID',
    message: 'Only one photo file can be uploaded',
  },
};

const INTERNAL_ERROR_BODY = {
  error: { code: 'INTERNAL_SERVER_ERROR', message: 'Internal server error' },
};

const CSRF_REJECTED_BODY = {
  error: {
    code: 'CSRF_ORIGIN_REJECTED',
    message: 'The request origin is not allowed',
  },
};

type AssetStatusValue = 'good' | 'needs_maintenance' | 'out_of_service';

const STATUSES: readonly AssetStatusValue[] = [
  'good',
  'needs_maintenance',
  'out_of_service',
];

function jpegBytes(marker = 'jpeg-body'): Buffer {
  return Buffer.concat([JPEG_HEADER, Buffer.from(marker, 'utf8')]);
}

function pngBytes(marker = 'png-body'): Buffer {
  return Buffer.concat([PNG_HEADER, Buffer.from(marker, 'utf8')]);
}

function jpegOfExactSize(size: number, marker = 'max-size'): Buffer {
  const buffer = Buffer.alloc(size);
  JPEG_HEADER.copy(buffer, 0);
  buffer.write(marker, JPEG_HEADER.length, 'utf8');
  return buffer;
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

interface RawStoredAsset {
  id: string;
  assetNumber: string;
  name: string;
  nameSearch: string;
  categoryId: string;
  status: AssetStatusValue;
  latitude: number | string;
  longitude: number | string;
  photoPath: string | null;
  notes: string | null;
  createdByUserId: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt: Date | string | null;
}

interface StoredAsset {
  id: string;
  assetNumber: string;
  name: string;
  nameSearch: string;
  categoryId: string;
  status: AssetStatusValue;
  latitude: number;
  longitude: number;
  photoPath: string | null;
  notes: string | null;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

interface SeedAccountInput {
  id: string;
  name: string;
  username: string;
  role: 'system_admin' | 'viewer';
}

interface SeedCategoryInput {
  id?: string;
  nameAr: string;
  nameEn: string;
  description?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

interface SeededCategory {
  id: string;
  nameAr: string;
  nameEn: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface SeedAssetInput {
  id?: string;
  name?: string;
  categoryId: string;
  createdBy?: string;
  status?: AssetStatusValue;
  latitude?: number;
  longitude?: number;
  photoPath?: string | null;
  notes?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

function toIsoString(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function toNullableIsoString(value: Date | string | null): string | null {
  return value === null ? null : toIsoString(value);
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

function expectAssetShape(asset: AssetResponse): void {
  expect(Object.keys(asset).sort()).toEqual(ASSET_KEYS);
  expect(Object.keys(asset.category).sort()).toEqual([
    'id',
    'nameAr',
    'nameEn',
  ]);
  expect(Object.keys(asset.location).sort()).toEqual(['latitude', 'longitude']);
  expect(asset.id).toMatch(UUID_V7_PATTERN);
  expect(asset.assetNumber).toMatch(ASSET_NUMBER_PATTERN);
  expect(asset.createdAt).toMatch(ISO_PATTERN);
  expect(asset.updatedAt).toMatch(ISO_PATTERN);
  expect(typeof asset.category.id).toBe('string');
  expect(typeof asset.category.nameAr).toBe('string');
  expect(typeof asset.category.nameEn).toBe('string');
  expect(typeof asset.location.latitude).toBe('number');
  expect(typeof asset.location.longitude).toBe('number');
  expect(
    asset.photoUrl === null || asset.photoUrl.startsWith('/api/v1/photos/'),
  ).toBe(true);
}

function createAssetPayload(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    name: 'عمود إنارة - طريق الملك فهد',
    categoryId: CATEGORY_1_ID,
    location: { ...RIYADH },
    ...overrides,
  };
}

describe('Assets backend (e2e)', () => {
  jest.setTimeout(120000);

  let app: INestApplication<App>;
  let dataSource: DataSource;
  let assetsService: AssetsService;
  let passwordHash: string;
  let testRootDir: string;
  let logDir: string;
  let uploadsDir: string;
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

  async function insertCategory(
    input: SeedCategoryInput,
  ): Promise<SeededCategory> {
    const id = input.id ?? CATEGORY_1_ID;
    const createdAt = input.createdAt ?? new Date();
    const updatedAt = input.updatedAt ?? createdAt;
    const description = input.description ?? null;
    await dataSource.query(
      `INSERT INTO asset_categories (id, name_ar, name_en, description, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, input.nameAr, input.nameEn, description, createdAt, updatedAt],
    );
    return {
      id,
      nameAr: input.nameAr,
      nameEn: input.nameEn,
      description,
      createdAt,
      updatedAt,
    };
  }

  async function seedAsset(input: SeedAssetInput): Promise<StoredAsset> {
    const id = input.id ?? nextSeedAssetId();
    const name = input.name ?? 'أصل مزروع';
    const createdAt = input.createdAt ?? new Date();
    const updatedAt = input.updatedAt ?? createdAt;
    await dataSource.query(
      `INSERT INTO assets (id, name, name_search, category_id, status, location,
                           photo_path, notes, created_by_user_id,
                           created_at, updated_at, deleted_at)
       VALUES ($1, $2, $3, $4, $5::asset_status,
               ST_SetSRID(ST_MakePoint($6, $7), 4326)::geography,
               $8, $9, $10, $11, $12, $13)`,
      [
        id,
        name,
        name.toLowerCase(),
        input.categoryId,
        input.status ?? 'good',
        input.longitude ?? RIYADH.longitude,
        input.latitude ?? RIYADH.latitude,
        input.photoPath ?? null,
        input.notes ?? null,
        input.createdBy ?? ADMIN_ID,
        createdAt,
        updatedAt,
        input.deletedAt ?? null,
      ],
    );
    const row = await findAssetRow(id);
    if (!row) {
      throw new Error('Seeded asset was not found');
    }
    return row;
  }

  async function findAssetRow(id: string): Promise<StoredAsset | null> {
    const rows = await dataSource.query<RawStoredAsset[]>(
      `SELECT "id",
              "asset_number" AS "assetNumber",
              "name",
              "name_search" AS "nameSearch",
              "category_id" AS "categoryId",
              "status",
              ST_Y("location"::geometry) AS "latitude",
              ST_X("location"::geometry) AS "longitude",
              "photo_path" AS "photoPath",
              "notes",
              "created_by_user_id" AS "createdByUserId",
              "created_at" AS "createdAt",
              "updated_at" AS "updatedAt",
              "deleted_at" AS "deletedAt"
       FROM "assets"
       WHERE "id" = $1`,
      [id],
    );
    const row = rows[0];
    if (!row) {
      return null;
    }
    return {
      id: row.id,
      assetNumber: row.assetNumber,
      name: row.name,
      nameSearch: row.nameSearch,
      categoryId: row.categoryId,
      status: row.status,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      photoPath: row.photoPath,
      notes: row.notes,
      createdByUserId: row.createdByUserId,
      createdAt: toIsoString(row.createdAt),
      updatedAt: toIsoString(row.updatedAt),
      deletedAt: toNullableIsoString(row.deletedAt),
    };
  }

  async function countAssets(): Promise<number> {
    const rows = await dataSource.query<Array<{ count: string }>>(
      'SELECT count(*)::text AS count FROM "assets"',
    );
    return Number(rows[0]?.count ?? '0');
  }

  async function countCategories(): Promise<number> {
    const rows = await dataSource.query<Array<{ count: string }>>(
      'SELECT count(*)::text AS count FROM "asset_categories"',
    );
    return Number(rows[0]?.count ?? '0');
  }

  function uploadedNames(): string[] {
    try {
      return readdirSync(uploadsDir).sort();
    } catch {
      return [];
    }
  }

  function clearUploads(): void {
    if (!existsSync(uploadsDir)) {
      mkdirSync(uploadsDir, { recursive: true });
      return;
    }
    for (const name of readdirSync(uploadsDir)) {
      rmSync(join(uploadsDir, name), { recursive: true, force: true });
    }
  }

  async function signIn(username = 'admin.user'): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('Origin', ORIGIN)
      .send({ username, password: PASSWORD })
      .expect(200);
    return sessionCookie(response);
  }

  async function createAsset(
    cookie: string,
    overrides: Record<string, unknown> = {},
  ): Promise<AssetResponse> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/assets')
      .set('Origin', ORIGIN)
      .set('Cookie', cookie)
      .send(createAssetPayload(overrides))
      .expect(201);
    const body = response.body as AssetResponse;
    expectAssetShape(body);
    return body;
  }

  function spyOnAssetQuery(
    shouldFail: (sql: string) => boolean,
  ): jest.SpyInstance {
    const original = dataSource.query.bind(dataSource);
    const spy = jest.spyOn(dataSource, 'query');
    spy.mockImplementation((async (sql: string, parameters?: unknown[]) => {
      if (shouldFail(String(sql))) {
        throw new Error('Simulated database failure');
      }
      return original(sql, parameters);
    }) as DataSource['query']);
    return spy;
  }

  function findSecurityEvent(
    requestId: string,
    event: string,
  ): Record<string, unknown> | undefined {
    return readLogLines(logDir).find(
      (line) => line.requestId === requestId && line.event === event,
    );
  }

  function photoKey(asset: AssetResponse): string {
    expect(asset.photoUrl).not.toBeNull();
    const url = asset.photoUrl as string;
    const prefix = '/api/v1/photos/';
    expect(url.startsWith(prefix)).toBe(true);
    const key = url.slice(prefix.length);
    expect(key).toMatch(PHOTO_KEY_PATTERN);
    return key;
  }

  beforeAll(async () => {
    const testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);
    await prepareFreshMigratedDatabase(testDatabaseUrl);
    process.env.DATABASE_URL = testDatabaseUrl;

    testRootDir = mkdtempSync(join(tmpdir(), 'geowathiq-asset-test-'));
    logDir = join(testRootDir, 'logs');
    uploadsDir = join(testRootDir, 'uploads');
    process.env.LOG_DIR = logDir;
    process.env.UPLOADS_DIR = uploadsDir;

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
    const passwordHasher = app.get(PasswordHasher);
    passwordHash = await passwordHasher.hash(PASSWORD);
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
    clearUploads();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('authorization, route surface, and OpenAPI', () => {
    it('returns 401 UNAUTHORIZED for unauthenticated calls to every asset endpoint', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const seeded = await seedAsset({ categoryId: CATEGORY_1_ID });
      const server = app.getHttpServer();

      const responses = [
        await request(server).get(`/api/v1/assets/${seeded.id}`).expect(401),
        await request(server)
          .post('/api/v1/assets')
          .set('Origin', ORIGIN)
          .send(createAssetPayload())
          .expect(401),
        await request(server)
          .patch(`/api/v1/assets/${seeded.id}`)
          .set('Origin', ORIGIN)
          .send({ name: 'اسم جديد' })
          .expect(401),
        await request(server)
          .delete(`/api/v1/assets/${seeded.id}`)
          .set('Origin', ORIGIN)
          .expect(401),
        await request(server)
          .post(`/api/v1/assets/${seeded.id}/photo`)
          .set('Origin', ORIGIN)
          .attach('photo', jpegBytes('anon'), {
            filename: 'photo.jpg',
            contentType: 'image/jpeg',
          })
          .expect(401),
        await request(server)
          .delete(`/api/v1/assets/${seeded.id}/photo`)
          .set('Origin', ORIGIN)
          .expect(401),
      ];

      for (const response of responses) {
        expect(response.body).toEqual(UNAUTHORIZED_BODY);
      }
      expect(await countAssets()).toBe(1);
      expect(uploadedNames()).toEqual([]);
    });

    it('allows a Viewer to read asset detail but rejects every asset mutation with 403', async () => {
      await seedDefaultAdmin();
      await seedViewer();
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
      const adminCookie = await signIn('admin.user');
      const viewerCookie = await signIn('viewer.one');
      const created = await createAsset(adminCookie, {
        notes: 'Original notes',
      });
      const attached = await request(app.getHttpServer())
        .post(`/api/v1/assets/${created.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', adminCookie)
        .attach('photo', jpegBytes('existing'), {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
        })
        .expect(200);
      const existingPhotoKey = photoKey(attached.body as AssetResponse);
      const before = await findAssetRow(created.id);
      const server = app.getHttpServer();

      const detail = await request(server)
        .get(`/api/v1/assets/${created.id}`)
        .set('Cookie', viewerCookie)
        .expect(200);
      expectAssetShape(detail.body as AssetResponse);
      expect((detail.body as AssetResponse).id).toBe(created.id);

      const responses = [
        await request(server)
          .post('/api/v1/assets')
          .set('Origin', ORIGIN)
          .set('Cookie', viewerCookie)
          .send(createAssetPayload({ name: 'أصل جديد' }))
          .expect(403),
        await request(server)
          .post('/api/v1/assets')
          .set('Origin', ORIGIN)
          .set('Cookie', viewerCookie)
          .field('name', 'أصل جديد')
          .field('categoryId', CATEGORY_1_ID)
          .field('location', JSON.stringify(RIYADH))
          .attach('photo', jpegBytes('blocked'), {
            filename: 'photo.jpg',
            contentType: 'image/jpeg',
          })
          .expect(403),
        await request(server)
          .patch(`/api/v1/assets/${created.id}`)
          .set('Origin', ORIGIN)
          .set('Cookie', viewerCookie)
          .send({ name: 'اسم مرفوض', status: 'out_of_service' })
          .expect(403),
        await request(server)
          .delete(`/api/v1/assets/${created.id}`)
          .set('Origin', ORIGIN)
          .set('Cookie', viewerCookie)
          .expect(403),
        await request(server)
          .post(`/api/v1/assets/${created.id}/photo`)
          .set('Origin', ORIGIN)
          .set('Cookie', viewerCookie)
          .attach('photo', jpegBytes('blocked'), {
            filename: 'photo.jpg',
            contentType: 'image/jpeg',
          })
          .expect(403),
        await request(server)
          .delete(`/api/v1/assets/${created.id}/photo`)
          .set('Origin', ORIGIN)
          .set('Cookie', viewerCookie)
          .expect(403),
      ];

      for (const response of responses) {
        expect(response.body).toEqual(NOT_AUTHORIZED_BODY);
      }
      expect(await countAssets()).toBe(1);
      expect(await findAssetRow(created.id)).toEqual(before);
      expect(uploadedNames()).toEqual([existingPhotoKey]);
    });

    it('rejects asset mutations without an allowed Origin or Referer with 403 CSRF_ORIGIN_REJECTED', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      const missingOrigin = await request(server)
        .post('/api/v1/assets')
        .set('Cookie', cookie)
        .send(createAssetPayload())
        .expect(403);
      expect(missingOrigin.body).toEqual(CSRF_REJECTED_BODY);

      const badOrigin = await request(server)
        .post('/api/v1/assets')
        .set('Origin', 'http://evil.example')
        .set('Cookie', cookie)
        .send(createAssetPayload())
        .expect(403);
      expect(badOrigin.body).toEqual(CSRF_REJECTED_BODY);
      expect(await countAssets()).toBe(0);
    });

    it('returns 400 ID_INVALID for malformed asset ids on every id route', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

      const responses = [
        await request(server)
          .get('/api/v1/assets/not-a-uuid')
          .set('Cookie', cookie)
          .expect(400),
        await request(server)
          .patch('/api/v1/assets/not-a-uuid')
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send({ name: 'اسم' })
          .expect(400),
        await request(server)
          .delete('/api/v1/assets/not-a-uuid')
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .expect(400),
        await request(server)
          .post('/api/v1/assets/not-a-uuid/photo')
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .expect(400),
        await request(server)
          .delete('/api/v1/assets/not-a-uuid/photo')
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .expect(400),
      ];

      for (const response of responses) {
        const body = response.body as ErrorEnvelope;
        expectValidationDetail(body, 'id', 'ID_INVALID');
        expect(body.error.details?.[0]?.message).toBe(
          'id must be a valid UUID',
        );
      }
    });

    it('returns 404 ASSET_NOT_FOUND for a missing asset on detail, update, delete, and photo routes', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      const detail = await request(server)
        .get(`/api/v1/assets/${MISSING_ID}`)
        .set('Cookie', cookie)
        .expect(404);
      expect(detail.body).toEqual(ASSET_NOT_FOUND_BODY);

      const update = await request(server)
        .patch(`/api/v1/assets/${MISSING_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'غير موجود' })
        .expect(404);
      expect(update.body).toEqual(ASSET_NOT_FOUND_BODY);

      const remove = await request(server)
        .delete(`/api/v1/assets/${MISSING_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(404);
      expect(remove.body).toEqual(ASSET_NOT_FOUND_BODY);

      const attachPhoto = await request(server)
        .post(`/api/v1/assets/${MISSING_ID}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', jpegBytes('missing'), {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
        })
        .expect(404);
      expect(attachPhoto.body).toEqual(ASSET_NOT_FOUND_BODY);

      const removePhoto = await request(server)
        .delete(`/api/v1/assets/${MISSING_ID}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(404);
      expect(removePhoto.body).toEqual(ASSET_NOT_FOUND_BODY);

      expect(await countAssets()).toBe(0);
      expect(uploadedNames()).toEqual([]);
    });

    it('documents the asset endpoints and DTOs in the OpenAPI document', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);
      const document = response.body as {
        paths: Record<string, Record<string, unknown>>;
        components?: { schemas?: Record<string, Record<string, unknown>> };
      };
      const paths = Object.keys(document.paths);

      const collectionPath = paths.find((path) =>
        path.endsWith('/assets'),
      ) as string;
      expect(collectionPath).toBeDefined();
      expect(document.paths[collectionPath]).toHaveProperty('post');
      const createOperation = document.paths[collectionPath].post as {
        requestBody?: { content?: Record<string, unknown> };
      };
      expect(Object.keys(createOperation.requestBody?.content ?? {})).toEqual(
        expect.arrayContaining(['application/json', 'multipart/form-data']),
      );

      const itemPath = paths.find((path) =>
        path.endsWith('/assets/{id}'),
      ) as string;
      expect(itemPath).toBeDefined();
      expect(document.paths[itemPath]).toHaveProperty('get');
      expect(document.paths[itemPath]).toHaveProperty('patch');
      expect(document.paths[itemPath]).toHaveProperty('delete');

      const photoPath = paths.find((path) =>
        path.endsWith('/assets/{id}/photo'),
      ) as string;
      expect(photoPath).toBeDefined();
      expect(document.paths[photoPath]).toHaveProperty('post');
      expect(document.paths[photoPath]).toHaveProperty('delete');

      const schemas = document.components?.schemas ?? {};
      expect(schemas).toHaveProperty('AssetResponseDto');
      expect(schemas).toHaveProperty('AssetLocationDto');
      expect(schemas).toHaveProperty('AssetCategorySummaryDto');
      expect(schemas).toHaveProperty('CreateAssetDto');
      expect(schemas).toHaveProperty('UpdateAssetDto');
      const assetSchema = schemas.AssetResponseDto as {
        properties?: Record<string, unknown>;
      };
      expect(Object.keys(assetSchema.properties ?? {})).toEqual(
        expect.arrayContaining([
          'assetNumber',
          'category',
          'photoUrl',
          'createdByUserId',
        ]),
      );
    });
  });

  describe('POST /api/v1/assets', () => {
    it('creates an asset with default good status, database-generated number and registration date, trimmed name, and security log', async () => {
      await seedDefaultAdmin();
      const category = await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
        description: 'Street lighting',
      });
      const cookie = await signIn();
      const beforeRequest = Date.now();

      const response = await request(app.getHttpServer())
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(
          createAssetPayload({
            name: '  عمود إنارة - طريق الملك فهد  ',
            notes: 'ملاحظة أولى\nملاحظة ثانية',
          }),
        )
        .expect(201);

      const asset = response.body as AssetResponse;
      expectAssetShape(asset);
      expect(asset).toMatchObject({
        assetNumber: 'AST-000001',
        name: 'عمود إنارة - طريق الملك فهد',
        category: {
          id: category.id,
          nameAr: ARABIC_CATEGORY_NAME,
          nameEn: ENGLISH_CATEGORY_NAME,
        },
        status: 'good',
        location: { latitude: RIYADH.latitude, longitude: RIYADH.longitude },
        photoUrl: null,
        notes: 'ملاحظة أولى\nملاحظة ثانية',
        createdByUserId: ADMIN_ID,
      });
      expect(asset.updatedAt).toBe(asset.createdAt);
      expect(new Date(asset.createdAt).getTime()).toBeGreaterThanOrEqual(
        beforeRequest - 1000,
      );
      expect(new Date(asset.createdAt).getTime()).toBeLessThanOrEqual(
        Date.now() + 1000,
      );
      expect(JSON.stringify(response.body)).not.toMatch(
        /name_search|nameSearch|photo_path|photoPath|deleted_at|deletedAt/,
      );

      const row = await findAssetRow(asset.id);
      expect(row).toMatchObject({
        id: asset.id,
        assetNumber: 'AST-000001',
        name: 'عمود إنارة - طريق الملك فهد',
        categoryId: CATEGORY_1_ID,
        status: 'good',
        latitude: RIYADH.latitude,
        longitude: RIYADH.longitude,
        photoPath: null,
        notes: 'ملاحظة أولى\nملاحظة ثانية',
        createdByUserId: ADMIN_ID,
        createdAt: asset.createdAt,
        updatedAt: asset.updatedAt,
        deletedAt: null,
      });
      expect(row?.nameSearch).toBe('عمود اناره - طريق الملك فهد');

      const requestId = String(response.headers['x-request-id']);
      const event = findSecurityEvent(requestId, 'asset_created');
      expect(event).toMatchObject({
        category: 'security',
        actorId: ADMIN_ID,
        actorRole: 'system_admin',
        targetAssetId: asset.id,
        action: 'create_asset',
        statusCode: 201,
        method: 'POST',
      });
      expect(typeof event?.route).toBe('string');
      expect(String(event?.route).length).toBeGreaterThan(0);
      expect(typeof event?.clientIp).toBe('string');
    });

    it('generates sequential unique asset numbers widening naturally', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();

      const first = await createAsset(cookie);
      const second = await createAsset(cookie, { name: 'أصل ثانٍ' });

      expect(first.assetNumber).toBe('AST-000001');
      expect(second.assetNumber).toBe('AST-000002');
      expect(first.id).not.toBe(second.id);
      expect((await findAssetRow(first.id))?.assetNumber).toBe('AST-000001');
      expect((await findAssetRow(second.id))?.assetNumber).toBe('AST-000002');
    });

    it('accepts each explicit status at creation and defaults to good when omitted', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();

      const defaulted = await createAsset(cookie);
      expect(defaulted.status).toBe('good');

      for (const status of STATUSES) {
        const created = await createAsset(cookie, {
          name: `أصل بحالة ${status}`,
          status,
        });
        expect(created.status).toBe(status);
        expect((await findAssetRow(created.id))?.status).toBe(status);
      }

      const invalid = await request(app.getHttpServer())
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(createAssetPayload({ status: 'broken' }))
        .expect(400);
      const body = invalid.body as ErrorEnvelope;
      expectValidationDetail(body, 'status', 'ASSET_STATUS_INVALID');

      const nullStatus = await request(app.getHttpServer())
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(createAssetPayload({ status: null }))
        .expect(400);
      expectValidationDetail(
        nullStatus.body as ErrorEnvelope,
        'status',
        'ASSET_STATUS_INVALID',
      );
    });

    it('validates name required, trim, 1-100 code points, and allows duplicates', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      const missing = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ categoryId: CATEGORY_1_ID, location: RIYADH })
        .expect(400);
      expectValidationDetail(
        missing.body as ErrorEnvelope,
        'name',
        'ASSET_NAME_REQUIRED',
      );

      for (const name of [null, '', '   ']) {
        const response = await request(server)
          .post('/api/v1/assets')
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send(createAssetPayload({ name }))
          .expect(400);
        expectValidationDetail(
          response.body as ErrorEnvelope,
          'name',
          'ASSET_NAME_REQUIRED',
        );
      }

      const tooLong = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(createAssetPayload({ name: 'ع'.repeat(101) }))
        .expect(400);
      expectValidationDetail(
        tooLong.body as ErrorEnvelope,
        'name',
        'ASSET_NAME_LENGTH',
      );

      const emojiTooLong = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(createAssetPayload({ name: '😀'.repeat(101) }))
        .expect(400);
      expectValidationDetail(
        emojiTooLong.body as ErrorEnvelope,
        'name',
        'ASSET_NAME_LENGTH',
      );
      expect(await countAssets()).toBe(0);

      const arabicAtLimit = await createAsset(cookie, {
        name: 'ع'.repeat(100),
      });
      expect(arabicAtLimit.name).toBe('ع'.repeat(100));

      const emojiAtLimit = await createAsset(cookie, {
        name: '😀'.repeat(100),
      });
      expect(emojiAtLimit.name).toBe('😀'.repeat(100));

      const duplicateName = 'اسم مكرر مسموح';
      const first = await createAsset(cookie, { name: duplicateName });
      const second = await createAsset(cookie, { name: duplicateName });
      expect(first.name).toBe(duplicateName);
      expect(second.name).toBe(duplicateName);
      expect(first.id).not.toBe(second.id);
      expect(await countAssets()).toBe(4);
    });

    it('validates category id format and returns 404 CATEGORY_NOT_FOUND without writing a row or photo', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

      const missingCategory = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'أصل', location: RIYADH })
        .expect(400);
      expectValidationDetail(
        missingCategory.body as ErrorEnvelope,
        'categoryId',
        'CATEGORY_ID_INVALID',
      );

      const invalidCategory = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(createAssetPayload({ categoryId: 'not-a-uuid' }))
        .expect(400);
      expectValidationDetail(
        invalidCategory.body as ErrorEnvelope,
        'categoryId',
        'CATEGORY_ID_INVALID',
      );

      const unknownCategory = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(createAssetPayload({ categoryId: MISSING_ID }))
        .expect(404);
      expect(unknownCategory.body).toEqual(CATEGORY_NOT_FOUND_BODY);

      const unknownCategoryMultipart = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .field('name', 'أصل')
        .field('categoryId', MISSING_ID)
        .field('location', JSON.stringify(RIYADH))
        .attach('photo', jpegBytes('unsaved'), {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
        })
        .expect(404);
      expect(unknownCategoryMultipart.body).toEqual(CATEGORY_NOT_FOUND_BODY);

      expect(await countAssets()).toBe(0);
      expect(uploadedNames()).toEqual([]);
    });

    it('rejects missing, malformed, and outside-KSA locations without writing and accepts KSA cities', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      const missingLocation = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'أصل', categoryId: CATEGORY_1_ID })
        .expect(400);
      expectValidationDetail(
        missingLocation.body as ErrorEnvelope,
        'location',
        'LOCATION_REQUIRED',
      );

      for (const location of [
        null,
        'Riyadh',
        { latitude: RIYADH.latitude },
        { longitude: RIYADH.longitude },
        {},
      ]) {
        const response = await request(server)
          .post('/api/v1/assets')
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send(createAssetPayload({ location }))
          .expect(400);
        expectValidationDetail(
          response.body as ErrorEnvelope,
          'location',
          'LOCATION_REQUIRED',
        );
      }

      for (const location of [
        CAIRO,
        { latitude: 0, longitude: 0 },
        { latitude: '24.7136', longitude: '46.6753' },
      ]) {
        const response = await request(server)
          .post('/api/v1/assets')
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send(createAssetPayload({ location }))
          .expect(400);
        expectValidationDetail(
          response.body as ErrorEnvelope,
          'location',
          'LOCATION_OUTSIDE_KSA',
        );
      }
      expect(await countAssets()).toBe(0);

      for (const [index, location] of [RIYADH, JEDDAH, DAMMAM].entries()) {
        const created = await createAsset(cookie, {
          name: `مدينة ${index + 1}`,
          location,
        });
        expect(created.location).toEqual(location);
        const row = await findAssetRow(created.id);
        expect(row?.latitude).toBeCloseTo(location.latitude, 6);
        expect(row?.longitude).toBeCloseTo(location.longitude, 6);
      }
      expect(await countAssets()).toBe(3);
    });

    it('preserves exact notes up to 1,000 code points and rejects longer notes', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const server = app.getHttpServer();
      const notesAtLimit = `${'  سطر أول\n'}${'ن'.repeat(1000 - '  سطر أول\n'.length - 2)} \n`;
      expect(Array.from(notesAtLimit).length).toBe(1000);

      const withNotes = await createAsset(cookie, { notes: notesAtLimit });
      expect(withNotes.notes).toBe(notesAtLimit);
      expect((await findAssetRow(withNotes.id))?.notes).toBe(notesAtLimit);

      const emojiNotes = '😀'.repeat(1000);
      const withEmoji = await createAsset(cookie, { notes: emojiNotes });
      expect(withEmoji.notes).toBe(emojiNotes);

      const nullNotes = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(createAssetPayload({ name: 'ملاحظات فارغة', notes: null }))
        .expect(201);
      expect((nullNotes.body as AssetResponse).notes).toBeNull();

      const tooLong = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(
          createAssetPayload({
            name: 'ملاحظات طويلة',
            notes: 'ن'.repeat(1001),
          }),
        )
        .expect(400);
      expectValidationDetail(
        tooLong.body as ErrorEnvelope,
        'notes',
        'ASSET_NOTES_LENGTH',
      );

      const emojiTooLong = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(
          createAssetPayload({
            name: 'ملاحظات طويلة',
            notes: '😀'.repeat(1001),
          }),
        )
        .expect(400);
      expectValidationDetail(
        emojiTooLong.body as ErrorEnvelope,
        'notes',
        'ASSET_NOTES_LENGTH',
      );

      const nonString = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(createAssetPayload({ name: 'ملاحظات رقمية', notes: 123 }))
        .expect(400);
      expectValidationDetail(
        nonString.body as ErrorEnvelope,
        'notes',
        'ASSET_NOTES_LENGTH',
      );

      expect(await countAssets()).toBe(3);
    });

    it('rejects read-only and unknown fields with UNKNOWN_FIELD and writes nothing', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      const readOnlyFields: Array<[string, unknown]> = [
        ['assetNumber', 'AST-999999'],
        ['createdAt', BASE_TIME.toISOString()],
        ['deletedAt', BASE_TIME.toISOString()],
        ['createdByUserId', VIEWER_ID],
        ['nameSearch', 'forged'],
        ['photoPath', 'forged.jpg'],
      ];

      for (const [field, value] of readOnlyFields) {
        const response = await request(server)
          .post('/api/v1/assets')
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send(createAssetPayload({ [field]: value }))
          .expect(400);
        expectValidationDetail(
          response.body as ErrorEnvelope,
          field,
          'UNKNOWN_FIELD',
        );
      }

      const unknown = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(createAssetPayload({ unexpected: 'value' }))
        .expect(400);
      expectValidationDetail(
        unknown.body as ErrorEnvelope,
        'unexpected',
        'UNKNOWN_FIELD',
      );

      const mixed = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(
          createAssetPayload({
            name: 'أصل مرفوض',
            assetNumber: 'AST-000099',
          }),
        )
        .expect(400);
      expectValidationDetail(
        mixed.body as ErrorEnvelope,
        'assetNumber',
        'UNKNOWN_FIELD',
      );
      expect(await countAssets()).toBe(0);
    });

    it('creates an asset from multipart with one photo, location JSON, blank notes to null, and stores the photo key', async () => {
      await seedDefaultAdmin();
      const category = await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const bytes = jpegBytes('multipart-create');

      const response = await request(app.getHttpServer())
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .field('name', '  عمود إنارة متعدد الأجزاء  ')
        .field('categoryId', CATEGORY_1_ID)
        .field('status', 'needs_maintenance')
        .field('location', JSON.stringify(JEDDAH))
        .field('notes', '')
        .attach('photo', bytes, {
          filename: 'sign.jpg',
          contentType: 'image/jpeg',
        })
        .expect(201);

      const asset = response.body as AssetResponse;
      expectAssetShape(asset);
      expect(asset).toMatchObject({
        assetNumber: 'AST-000001',
        name: 'عمود إنارة متعدد الأجزاء',
        category: {
          id: category.id,
          nameAr: ARABIC_CATEGORY_NAME,
          nameEn: ENGLISH_CATEGORY_NAME,
        },
        status: 'needs_maintenance',
        location: JEDDAH,
        notes: null,
        createdByUserId: ADMIN_ID,
      });

      const key = photoKey(asset);
      expect(key.endsWith('.jpg')).toBe(true);
      const row = await findAssetRow(asset.id);
      expect(row?.photoPath).toBe(key);
      expect(row?.notes).toBeNull();
      expect(row?.nameSearch).toBe('عمود اناره متعدد الاجزا');
      expect(uploadedNames()).toEqual([key]);
      expect(readFileSync(join(uploadsDir, key)).equals(bytes)).toBe(true);

      const photoResponse = await request(app.getHttpServer())
        .get(`/api/v1/photos/${key}`)
        .set('Cookie', cookie)
        .expect(200);
      expect(photoResponse.headers['content-type']).toBe('image/jpeg');
      expect(photoResponse.headers['x-content-type-options']).toBe('nosniff');
      expect(Buffer.isBuffer(photoResponse.body)).toBe(true);
      expect((photoResponse.body as Buffer).equals(bytes)).toBe(true);
    });

    it('creates an asset from multipart without a photo and accepts a PNG photo', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      const withoutPhoto = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .field('name', 'أصل بلا صورة')
        .field('categoryId', CATEGORY_1_ID)
        .field('location', JSON.stringify(RIYADH))
        .expect(201);
      const plainAsset = withoutPhoto.body as AssetResponse;
      expectAssetShape(plainAsset);
      expect(plainAsset.photoUrl).toBeNull();
      expect(plainAsset.status).toBe('good');
      expect((await findAssetRow(plainAsset.id))?.photoPath).toBeNull();
      expect(uploadedNames()).toEqual([]);

      const png = pngBytes('multipart-png');
      const withPng = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .field('name', 'أصل بصورة')
        .field('categoryId', CATEGORY_1_ID)
        .field('location', JSON.stringify(RIYADH))
        .attach('photo', png, {
          filename: 'sign.PNG',
          contentType: 'image/png',
        })
        .expect(201);
      const pngAsset = withPng.body as AssetResponse;
      const key = photoKey(pngAsset);
      expect(key.endsWith('.png')).toBe(true);
      const photoResponse = await request(server)
        .get(`/api/v1/photos/${key}`)
        .set('Cookie', cookie)
        .expect(200);
      expect(photoResponse.headers['content-type']).toBe('image/png');
      expect((photoResponse.body as Buffer).equals(png)).toBe(true);
    });

    it('normalizes multipart body strictly: invalid location, unknown fields, and validation failures save no row or photo', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      const badLocationJson = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .field('name', 'أصل')
        .field('categoryId', CATEGORY_1_ID)
        .field('location', 'not-json')
        .expect(400);
      expectValidationDetail(
        badLocationJson.body as ErrorEnvelope,
        'location',
        'LOCATION_REQUIRED',
      );

      const outsideWithPhoto = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .field('name', 'أصل خارج الحدود')
        .field('categoryId', CATEGORY_1_ID)
        .field('location', JSON.stringify(CAIRO))
        .attach('photo', jpegBytes('rejected-by-validation'), {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
        })
        .expect(400);
      expectValidationDetail(
        outsideWithPhoto.body as ErrorEnvelope,
        'location',
        'LOCATION_OUTSIDE_KSA',
      );

      const unknownField = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .field('name', 'أصل')
        .field('categoryId', CATEGORY_1_ID)
        .field('location', JSON.stringify(RIYADH))
        .field('assetNumber', 'AST-999999')
        .attach('photo', jpegBytes('rejected-unknown-field'), {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
        })
        .expect(400);
      expectValidationDetail(
        unknownField.body as ErrorEnvelope,
        'assetNumber',
        'UNKNOWN_FIELD',
      );

      const invalidStatus = await request(server)
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .field('name', 'أصل')
        .field('categoryId', CATEGORY_1_ID)
        .field('location', JSON.stringify(RIYADH))
        .field('status', 'broken')
        .expect(400);
      expectValidationDetail(
        invalidStatus.body as ErrorEnvelope,
        'status',
        'ASSET_STATUS_INVALID',
      );

      expect(await countAssets()).toBe(0);
      expect(uploadedNames()).toEqual([]);
    });

    it('rejects invalid create photos with PHOTO_TOO_LARGE, PHOTO_TYPE_INVALID, and PHOTO_COUNT_INVALID without saving data', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      const multipartFields = (builder: request.Test): request.Test =>
        builder
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .field('name', 'أصل بصورة مرفوضة')
          .field('categoryId', CATEGORY_1_ID)
          .field('location', JSON.stringify(RIYADH));

      const tooLarge = await multipartFields(
        request(server).post('/api/v1/assets'),
      )
        .attach('photo', jpegOfExactSize(ASSET_PHOTO_MAX_BYTES + 1), {
          filename: 'large.jpg',
          contentType: 'image/jpeg',
        })
        .expect(413);
      expect(tooLarge.body).toEqual(PHOTO_TOO_LARGE_BODY);

      for (const [filename, buffer] of [
        ['photo.gif', jpegBytes('gif-ext')],
        ['photo.webp', pngBytes('webp-ext')],
        ['photo', jpegBytes('no-ext')],
        ['photo.jpg.exe', jpegBytes('double-ext')],
        ['photo.jpg', pngBytes('wrong-magic')],
        ['photo.png', jpegBytes('wrong-magic')],
        ['photo.jpg', Buffer.from('plain text')],
      ] as Array<[string, Buffer]>) {
        const response = await multipartFields(
          request(server).post('/api/v1/assets'),
        ).attach('photo', buffer, {
          filename,
          contentType: 'image/jpeg',
        });
        expect({
          filename,
          status: response.status,
          body: response.body as unknown,
        }).toEqual({
          filename,
          status: 415,
          body: PHOTO_TYPE_INVALID_BODY,
        });
      }

      const multipleFiles = await multipartFields(
        request(server).post('/api/v1/assets'),
      )
        .attach('photo', jpegBytes('first'), {
          filename: 'first.jpg',
          contentType: 'image/jpeg',
        })
        .attach('photo', jpegBytes('second'), {
          filename: 'second.jpg',
          contentType: 'image/jpeg',
        })
        .expect(400);
      expect(multipleFiles.body).toEqual(PHOTO_COUNT_INVALID_BODY);

      const wrongField = await multipartFields(
        request(server).post('/api/v1/assets'),
      )
        .attach('image', jpegBytes('wrong-field'), {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
        })
        .expect(400);
      expect(wrongField.body).toEqual(PHOTO_COUNT_INVALID_BODY);

      expect(await countAssets()).toBe(0);
      expect(uploadedNames()).toEqual([]);
    });

    it('removes the saved photo file when the database insert fails', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      spyOnAssetQuery((sql) => sql.includes('INSERT INTO "assets"'));

      const response = await request(app.getHttpServer())
        .post('/api/v1/assets')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .field('name', 'أصل سيفشل')
        .field('categoryId', CATEGORY_1_ID)
        .field('location', JSON.stringify(RIYADH))
        .attach('photo', jpegBytes('insert-failure'), {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
        })
        .expect(500);
      expect(response.body).toEqual(INTERNAL_ERROR_BODY);

      expect(await countAssets()).toBe(0);
      expect(uploadedNames()).toEqual([]);
      const requestId = String(response.headers['x-request-id']);
      const event = findSecurityEvent(requestId, 'asset_create_failed');
      expect(event).toMatchObject({
        level: 'error',
        actorId: ADMIN_ID,
        method: 'POST',
      });
    });
  });

  describe('GET /api/v1/assets/:id', () => {
    it('returns a complete asset response with category summary, location, photo URL, and creator', async () => {
      await seedDefaultAdmin();
      await seedViewer();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
        description: 'Hidden category description',
      });
      const adminCookie = await signIn('admin.user');
      const viewerCookie = await signIn('viewer.one');
      const created = await createAsset(adminCookie, {
        name: '  لوحة إرشادية  ',
        notes: 'ملاحظة\nثانية',
      });
      const attached = await request(app.getHttpServer())
        .post(`/api/v1/assets/${created.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', adminCookie)
        .attach('photo', pngBytes('detail-view'), {
          filename: 'sign.png',
          contentType: 'image/png',
        })
        .expect(200);
      const expected = attached.body as AssetResponse;
      const key = photoKey(expected);

      for (const cookie of [adminCookie, viewerCookie]) {
        const response = await request(app.getHttpServer())
          .get(`/api/v1/assets/${created.id}`)
          .set('Cookie', cookie)
          .expect(200);
        const asset = response.body as AssetResponse;
        expectAssetShape(asset);
        expect(asset).toEqual(expected);
        expect(asset).toMatchObject({
          assetNumber: 'AST-000001',
          name: 'لوحة إرشادية',
          category: {
            id: CATEGORY_1_ID,
            nameAr: ARABIC_CATEGORY_NAME,
            nameEn: ENGLISH_CATEGORY_NAME,
          },
          status: 'good',
          location: RIYADH,
          photoUrl: `/api/v1/photos/${key}`,
          notes: 'ملاحظة\nثانية',
          createdByUserId: ADMIN_ID,
        });
        expect(asset.category).not.toHaveProperty('description');
        expect(JSON.stringify(response.body)).not.toMatch(
          /name_search|nameSearch|photo_path|photoPath|deleted_at|deletedAt|Hidden category description/,
        );
      }
    });

    it('returns 404 ASSET_NOT_FOUND for a soft-deleted asset', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const seeded = await seedAsset({
        categoryId: CATEGORY_1_ID,
        deletedAt: new Date(),
      });

      const response = await request(app.getHttpServer())
        .get(`/api/v1/assets/${seeded.id}`)
        .set('Cookie', cookie)
        .expect(404);
      expect(response.body).toEqual(ASSET_NOT_FOUND_BODY);
    });
  });

  describe('PATCH /api/v1/assets/:id', () => {
    it('updates all editable fields while asset number, registration date, and creator stay unchanged', async () => {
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
      const cookie = await signIn();
      const seeded = await seedAsset({
        name: 'الاسم القديم',
        categoryId: CATEGORY_1_ID,
        status: 'good',
        notes: 'ملاحظات قديمة',
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      expect(seeded.assetNumber).toBe('AST-000001');

      const response = await request(app.getHttpServer())
        .patch(`/api/v1/assets/${seeded.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          name: '  الاسم المحدث  ',
          categoryId: CATEGORY_2_ID,
          status: 'out_of_service',
          location: JEDDAH,
          notes: 'ملاحظات محدثة\nسطر ثانٍ',
        })
        .expect(200);

      const updated = response.body as AssetResponse;
      expectAssetShape(updated);
      expect(updated).toMatchObject({
        id: seeded.id,
        assetNumber: 'AST-000001',
        name: 'الاسم المحدث',
        category: {
          id: CATEGORY_2_ID,
          nameAr: ARABIC_CATEGORY_NAME_2,
          nameEn: ENGLISH_CATEGORY_NAME_2,
        },
        status: 'out_of_service',
        location: JEDDAH,
        photoUrl: null,
        notes: 'ملاحظات محدثة\nسطر ثانٍ',
        createdByUserId: ADMIN_ID,
        createdAt: OLD_TIME.toISOString(),
      });
      expect(new Date(updated.updatedAt).getTime()).toBeGreaterThan(
        OLD_TIME.getTime(),
      );

      const row = await findAssetRow(seeded.id);
      expect(row).toMatchObject({
        id: seeded.id,
        assetNumber: 'AST-000001',
        name: 'الاسم المحدث',
        nameSearch: 'الاسم المحدث',
        categoryId: CATEGORY_2_ID,
        status: 'out_of_service',
        latitude: JEDDAH.latitude,
        longitude: JEDDAH.longitude,
        photoPath: null,
        notes: 'ملاحظات محدثة\nسطر ثانٍ',
        createdByUserId: ADMIN_ID,
        createdAt: OLD_TIME.toISOString(),
        deletedAt: null,
      });
      expect(row?.updatedAt).toBe(updated.updatedAt);

      const requestId = String(response.headers['x-request-id']);
      const event = findSecurityEvent(requestId, 'asset_updated');
      expect(event).toMatchObject({
        category: 'security',
        actorId: ADMIN_ID,
        actorRole: 'system_admin',
        targetAssetId: seeded.id,
        action: 'update_asset',
        changedFields: ['name', 'categoryId', 'status', 'location', 'notes'],
        statusCode: 200,
        method: 'PATCH',
      });
    });

    it('accepts every status-to-status transition with no reason or history and keeps immutable fields', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      for (const from of STATUSES) {
        const created = await createAsset(cookie, {
          name: `انتقال من ${from}`,
          status: from,
        });
        for (const to of STATUSES) {
          const response = await request(server)
            .patch(`/api/v1/assets/${created.id}`)
            .set('Origin', ORIGIN)
            .set('Cookie', cookie)
            .send({ status: to })
            .expect(200);
          const updated = response.body as AssetResponse;
          expect(updated.status).toBe(to);
          expect(updated.assetNumber).toBe(created.assetNumber);
          expect(updated.createdAt).toBe(created.createdAt);
          expect(updated.createdByUserId).toBe(ADMIN_ID);
          const row = await findAssetRow(created.id);
          expect(row?.status).toBe(to);
          expect(row?.assetNumber).toBe(created.assetNumber);
          expect(row?.createdAt).toBe(created.createdAt);
        }
      }
      expect(await countAssets()).toBe(3);
    });

    it('stores renamed names trimmed while keeping user characters in name and normalized text in name_search', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const server = app.getHttpServer();

      const first = await createAsset(cookie, {
        name: '  أَشْجَارُ   الأَمَانَة  ',
      });
      expect(first.name).toBe('أَشْجَارُ   الأَمَانَة');
      expect((await findAssetRow(first.id))?.nameSearch).toBe('اشجار الامانه');

      const renamed = await request(server)
        .patch(`/api/v1/assets/${first.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: '  مـسـتـشـفـى  جَديد  ' })
        .expect(200);
      expect((renamed.body as AssetResponse).name).toBe('مـسـتـشـفـى  جَديد');
      const renamedRow = await findAssetRow(first.id);
      expect(renamedRow?.name).toBe('مـسـتـشـفـى  جَديد');
      expect(renamedRow?.nameSearch).toBe('مستشفي جديد');

      const second = await createAsset(cookie, {
        name: '  سماءُ رئيسيّة مؤقتة  ',
      });
      expect(second.name).toBe('سماءُ رئيسيّة مؤقتة');
      expect((await findAssetRow(second.id))?.nameSearch).toBe(
        'سما رييسيه موقته',
      );

      const english = await createAsset(cookie, { name: '  Light Poles  ' });
      expect(english.name).toBe('Light Poles');
      expect((await findAssetRow(english.id))?.nameSearch).toBe('light poles');
    });

    it('updates location and preserves distinct latitude and longitude values', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const created = await createAsset(cookie, { location: RIYADH });

      const moved = await request(app.getHttpServer())
        .patch(`/api/v1/assets/${created.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ location: JEDDAH })
        .expect(200);
      expect((moved.body as AssetResponse).location).toEqual(JEDDAH);
      const row = await findAssetRow(created.id);
      expect(row?.latitude).toBeCloseTo(JEDDAH.latitude, 6);
      expect(row?.longitude).toBeCloseTo(JEDDAH.longitude, 6);

      for (const [location, code] of [
        [CAIRO, 'LOCATION_OUTSIDE_KSA'],
        [{ latitude: 0, longitude: 0 }, 'LOCATION_OUTSIDE_KSA'],
        [{ latitude: RIYADH.latitude }, 'LOCATION_REQUIRED'],
        [null, 'LOCATION_REQUIRED'],
        ['Riyadh', 'LOCATION_REQUIRED'],
      ] as Array<[unknown, string]>) {
        const response = await request(app.getHttpServer())
          .patch(`/api/v1/assets/${created.id}`)
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send({ location })
          .expect(400);
        expectValidationDetail(
          response.body as ErrorEnvelope,
          'location',
          code,
        );
        expect(await findAssetRow(created.id)).toEqual(row);
      }
    });

    it('validates edited name, category, status, and notes with no changes on failure', async () => {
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
      const cookie = await signIn();
      const seeded = await seedAsset({
        name: 'أصل ثابت',
        categoryId: CATEGORY_1_ID,
        notes: 'ملاحظة ثابتة',
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const before = await findAssetRow(seeded.id);
      const server = app.getHttpServer();

      const cases: Array<[Record<string, unknown>, string, string]> = [
        [{ name: '   ' }, 'name', 'ASSET_NAME_REQUIRED'],
        [{ name: 'ع'.repeat(101) }, 'name', 'ASSET_NAME_LENGTH'],
        [{ categoryId: 'not-a-uuid' }, 'categoryId', 'CATEGORY_ID_INVALID'],
        [{ status: 'broken' }, 'status', 'ASSET_STATUS_INVALID'],
        [{ notes: 'ن'.repeat(1001) }, 'notes', 'ASSET_NOTES_LENGTH'],
        [{ name: null }, 'name', 'ASSET_NAME_REQUIRED'],
      ];

      for (const [payload, field, code] of cases) {
        const response = await request(server)
          .patch(`/api/v1/assets/${seeded.id}`)
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send(payload)
          .expect(400);
        expectValidationDetail(response.body as ErrorEnvelope, field, code);
        expect(await findAssetRow(seeded.id)).toEqual(before);
      }

      const missingCategory = await request(server)
        .patch(`/api/v1/assets/${seeded.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'لن يتغير', categoryId: MISSING_ID })
        .expect(404);
      expect(missingCategory.body).toEqual(CATEGORY_NOT_FOUND_BODY);
      expect(await findAssetRow(seeded.id)).toEqual(before);

      const validNotes = await request(server)
        .patch(`/api/v1/assets/${seeded.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ notes: 'سطر أول\nسطر ثانٍ  ' })
        .expect(200);
      expect((validNotes.body as AssetResponse).notes).toBe(
        'سطر أول\nسطر ثانٍ  ',
      );
      expect((await findAssetRow(seeded.id))?.notes).toBe('سطر أول\nسطر ثانٍ  ');

      const clearedNotes = await request(server)
        .patch(`/api/v1/assets/${seeded.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ notes: null })
        .expect(200);
      expect((clearedNotes.body as AssetResponse).notes).toBeNull();
      expect((await findAssetRow(seeded.id))?.notes).toBeNull();

      const changedCategory = await request(server)
        .patch(`/api/v1/assets/${seeded.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ categoryId: CATEGORY_2_ID })
        .expect(200);
      expect((changedCategory.body as AssetResponse).category.id).toBe(
        CATEGORY_2_ID,
      );
      expect((await findAssetRow(seeded.id))?.categoryId).toBe(CATEGORY_2_ID);
      expect((await findAssetRow(seeded.id))?.createdAt).toBe(
        OLD_TIME.toISOString(),
      );
    });

    it('rejects empty updates with AT_LEAST_ONE_FIELD_REQUIRED on field body', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const seeded = await seedAsset({
        categoryId: CATEGORY_1_ID,
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const before = await findAssetRow(seeded.id);
      const server = app.getHttpServer();

      for (const payload of [{}, { notes: undefined }]) {
        const response = await request(server)
          .patch(`/api/v1/assets/${seeded.id}`)
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send(payload)
          .expect(400);
        expectValidationDetail(
          response.body as ErrorEnvelope,
          'body',
          'AT_LEAST_ONE_FIELD_REQUIRED',
        );
      }
      expect(await findAssetRow(seeded.id)).toEqual(before);
    });

    it('rejects read-only and unknown fields with UNKNOWN_FIELD and leaves the row unchanged', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const seeded = await seedAsset({
        name: 'أصل محمي',
        categoryId: CATEGORY_1_ID,
        notes: 'محمي',
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const before = await findAssetRow(seeded.id);
      const server = app.getHttpServer();

      const cases: Array<[Record<string, unknown>, string]> = [
        [{ assetNumber: 'AST-999999' }, 'assetNumber'],
        [{ createdAt: BASE_TIME.toISOString() }, 'createdAt'],
        [{ deletedAt: BASE_TIME.toISOString() }, 'deletedAt'],
        [{ createdByUserId: VIEWER_ID }, 'createdByUserId'],
        [{ updatedAt: BASE_TIME.toISOString() }, 'updatedAt'],
        [{ name: 'اسم جديد', assetNumber: 'AST-999999' }, 'assetNumber'],
        [{ unknownField: true }, 'unknownField'],
      ];

      for (const [payload, field] of cases) {
        const response = await request(server)
          .patch(`/api/v1/assets/${seeded.id}`)
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send(payload)
          .expect(400);
        expectValidationDetail(
          response.body as ErrorEnvelope,
          field,
          'UNKNOWN_FIELD',
        );
        expect(await findAssetRow(seeded.id)).toEqual(before);
      }
    });

    it('returns 404 ASSET_NOT_FOUND for missing and soft-deleted assets', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const deleted = await seedAsset({
        categoryId: CATEGORY_1_ID,
        deletedAt: new Date(),
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const before = await findAssetRow(deleted.id);
      const server = app.getHttpServer();

      const missing = await request(server)
        .patch(`/api/v1/assets/${MISSING_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'غير موجود' })
        .expect(404);
      expect(missing.body).toEqual(ASSET_NOT_FOUND_BODY);

      const softDeleted = await request(server)
        .patch(`/api/v1/assets/${deleted.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'لن يتغير' })
        .expect(404);
      expect(softDeleted.body).toEqual(ASSET_NOT_FOUND_BODY);
      expect(await findAssetRow(deleted.id)).toEqual(before);
    });
  });

  describe('DELETE /api/v1/assets/:id', () => {
    it('soft-deletes with 204, retains the row and photo, and hides all asset routes afterward', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const server = app.getHttpServer();
      const created = await createAsset(cookie, {
        name: 'أصل للحذف',
        notes: 'تبقى في الصف',
      });
      const attached = await request(server)
        .post(`/api/v1/assets/${created.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', jpegBytes('retained-photo'), {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
        })
        .expect(200);
      const key = photoKey(attached.body as AssetResponse);
      const beforeDelete = await findAssetRow(created.id);

      const deleted = await request(server)
        .delete(`/api/v1/assets/${created.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(204);
      expect(deleted.text).toBe('');
      expect(typeof deleted.headers['x-request-id']).toBe('string');

      const row = await findAssetRow(created.id);
      expect(row).not.toBeNull();
      expect(row?.deletedAt).not.toBeNull();
      expect(row).toMatchObject({
        id: beforeDelete?.id,
        assetNumber: beforeDelete?.assetNumber,
        name: beforeDelete?.name,
        categoryId: beforeDelete?.categoryId,
        status: beforeDelete?.status,
        latitude: beforeDelete?.latitude,
        longitude: beforeDelete?.longitude,
        photoPath: key,
        notes: beforeDelete?.notes,
        createdByUserId: beforeDelete?.createdByUserId,
        createdAt: beforeDelete?.createdAt,
      });
      expect(existsSync(join(uploadsDir, key))).toBe(true);
      expect(uploadedNames()).toEqual([key]);

      const requestId = String(deleted.headers['x-request-id']);
      const event = findSecurityEvent(requestId, 'asset_deleted');
      expect(event).toMatchObject({
        category: 'security',
        actorId: ADMIN_ID,
        actorRole: 'system_admin',
        targetAssetId: created.id,
        action: 'delete_asset',
        statusCode: 204,
        method: 'DELETE',
      });

      const detail = await request(server)
        .get(`/api/v1/assets/${created.id}`)
        .set('Cookie', cookie)
        .expect(404);
      expect(detail.body).toEqual(ASSET_NOT_FOUND_BODY);

      const update = await request(server)
        .patch(`/api/v1/assets/${created.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ name: 'تعديل بعد الحذف' })
        .expect(404);
      expect(update.body).toEqual(ASSET_NOT_FOUND_BODY);

      const deleteAgain = await request(server)
        .delete(`/api/v1/assets/${created.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(404);
      expect(deleteAgain.body).toEqual(ASSET_NOT_FOUND_BODY);

      const attachAfterDelete = await request(server)
        .post(`/api/v1/assets/${created.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', jpegBytes('after-delete'), {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
        })
        .expect(404);
      expect(attachAfterDelete.body).toEqual(ASSET_NOT_FOUND_BODY);

      const removePhotoAfterDelete = await request(server)
        .delete(`/api/v1/assets/${created.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(404);
      expect(removePhotoAfterDelete.body).toEqual(ASSET_NOT_FOUND_BODY);

      expect(await findAssetRow(created.id)).toEqual(row);
      expect(uploadedNames()).toEqual([key]);
      const retainedPhoto = await request(server)
        .get(`/api/v1/photos/${key}`)
        .set('Cookie', cookie)
        .expect(200);
      expect(
        (retainedPhoto.body as Buffer).equals(jpegBytes('retained-photo')),
      ).toBe(true);
    });

    it('keeps the category in use while only a soft-deleted asset references it', async () => {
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
      const cookie = await signIn();
      const server = app.getHttpServer();
      const created = await createAsset(cookie);

      await request(server)
        .delete(`/api/v1/assets/${created.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(204);

      const blocked = await request(server)
        .delete(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(409);
      expect(blocked.body).toEqual({
        error: {
          code: 'CATEGORY_IN_USE',
          message:
            'Category is in use by assets, including deleted assets, and cannot be deleted',
        },
      });
      expect(await countCategories()).toBe(2);
      expect(await countAssets()).toBe(1);

      await request(server)
        .delete(`/api/v1/asset-categories/${CATEGORY_2_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(204);
      expect(await countCategories()).toBe(1);
    });

    it('returns 400 ID_INVALID for malformed ids and 404 for unknown ids', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

      const invalid = await request(server)
        .delete('/api/v1/assets/not-a-uuid')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(400);
      expectValidationDetail(invalid.body as ErrorEnvelope, 'id', 'ID_INVALID');

      const missing = await request(server)
        .delete(`/api/v1/assets/${MISSING_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(404);
      expect(missing.body).toEqual(ASSET_NOT_FOUND_BODY);
    });
  });

  describe('asset photo attach, replace, and remove', () => {
    async function setupAssetWithAdmin(): Promise<{
      cookie: string;
      asset: AssetResponse;
    }> {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_CATEGORY_NAME,
        nameEn: ENGLISH_CATEGORY_NAME,
      });
      const cookie = await signIn();
      const asset = await createAsset(cookie);
      return { cookie, asset };
    }

    it('attaches one JPEG photo, returns its URL, serves the bytes, and logs the update', async () => {
      const { cookie, asset } = await setupAssetWithAdmin();
      const bytes = jpegBytes('attach-jpeg');
      const server = app.getHttpServer();

      const response = await request(server)
        .post(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', bytes, {
          filename: 'pole.jpg',
          contentType: 'image/jpeg',
        })
        .expect(200);

      const updated = response.body as AssetResponse;
      expectAssetShape(updated);
      expect(updated.id).toBe(asset.id);
      expect(updated.assetNumber).toBe(asset.assetNumber);
      expect(updated.createdAt).toBe(asset.createdAt);
      expect(updated.createdByUserId).toBe(ADMIN_ID);
      expect(new Date(updated.updatedAt).getTime()).toBeGreaterThanOrEqual(
        new Date(asset.updatedAt).getTime(),
      );
      const key = photoKey(updated);
      expect(key.endsWith('.jpg')).toBe(true);
      expect(updated.photoUrl).toBe(`/api/v1/photos/${key}`);

      const row = await findAssetRow(asset.id);
      expect(row?.photoPath).toBe(key);
      expect(row?.createdAt).toBe(asset.createdAt);
      expect(uploadedNames()).toEqual([key]);
      expect(readFileSync(join(uploadsDir, key)).equals(bytes)).toBe(true);

      const photoResponse = await request(server)
        .get(`/api/v1/photos/${key}`)
        .set('Cookie', cookie)
        .expect(200);
      expect(photoResponse.headers['content-type']).toBe('image/jpeg');
      expect(photoResponse.headers['cache-control']).toBe(
        'private, max-age=300',
      );
      expect((photoResponse.body as Buffer).equals(bytes)).toBe(true);

      const detail = await request(server)
        .get(`/api/v1/assets/${asset.id}`)
        .set('Cookie', cookie)
        .expect(200);
      expect((detail.body as AssetResponse).photoUrl).toBe(
        `/api/v1/photos/${key}`,
      );

      const requestId = String(response.headers['x-request-id']);
      const event = findSecurityEvent(requestId, 'asset_photo_updated');
      expect(event).toMatchObject({
        category: 'security',
        actorId: ADMIN_ID,
        actorRole: 'system_admin',
        targetAssetId: asset.id,
        action: 'update_asset_photo',
        changedFields: ['photo'],
        statusCode: 200,
        method: 'POST',
      });
    });

    it('accepts a PNG photo and rejects missing files, multiple files, wrong fields, types, and unsafe filenames', async () => {
      const { cookie, asset } = await setupAssetWithAdmin();
      const server = app.getHttpServer();

      const png = pngBytes('attach-png');
      const attached = await request(server)
        .post(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', png, {
          filename: 'pole.png',
          contentType: 'image/png',
        })
        .expect(200);
      const key = photoKey(attached.body as AssetResponse);
      expect(key.endsWith('.png')).toBe(true);

      const before = await findAssetRow(asset.id);
      const postPhoto = (): request.Test =>
        request(server)
          .post(`/api/v1/assets/${asset.id}/photo`)
          .set('Origin', ORIGIN)
          .set('Cookie', cookie);

      const missing = await postPhoto().expect(400);
      expect(missing.body).toEqual(PHOTO_REQUIRED_BODY);

      const twoFiles = await postPhoto()
        .attach('photo', jpegBytes('one'), {
          filename: 'one.jpg',
          contentType: 'image/jpeg',
        })
        .attach('photo', jpegBytes('two'), {
          filename: 'two.jpg',
          contentType: 'image/jpeg',
        })
        .expect(400);
      expect(twoFiles.body).toEqual(PHOTO_COUNT_INVALID_BODY);

      const wrongField = await postPhoto()
        .attach('image', jpegBytes('wrong'), {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
        })
        .expect(400);
      expect(wrongField.body).toEqual(PHOTO_COUNT_INVALID_BODY);

      for (const [filename, buffer] of [
        ['photo.gif', jpegBytes('gif')],
        ['photo.webp', pngBytes('webp')],
        ['photo.bmp', pngBytes('bmp')],
        ['photo', jpegBytes('no-ext')],
        ['photo.jpg.exe', jpegBytes('double-ext')],
        ['photo.jpg', pngBytes('mismatch')],
        ['photo.jpeg', pngBytes('mismatch')],
        ['photo.png', jpegBytes('mismatch')],
        ['photo.jpg', Buffer.from('text pretending to be jpeg')],
        ['photo.jpg', Buffer.alloc(0)],
      ] as Array<[string, Buffer]>) {
        const response = await postPhoto().attach('photo', buffer, {
          filename,
          contentType: 'image/jpeg',
        });
        expect({
          filename,
          status: response.status,
          body: response.body as unknown,
        }).toEqual({
          filename,
          status: 415,
          body: PHOTO_TYPE_INVALID_BODY,
        });
      }

      expect(await findAssetRow(asset.id)).toEqual(before);
      expect(uploadedNames()).toEqual([key]);
    });

    it('accepts exactly 5,242,880 bytes and rejects 5,242,881 bytes with 413 PHOTO_TOO_LARGE while keeping the old photo', async () => {
      const { cookie, asset } = await setupAssetWithAdmin();
      const server = app.getHttpServer();

      const initial = await request(server)
        .post(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', jpegBytes('initial'), {
          filename: 'initial.jpg',
          contentType: 'image/jpeg',
        })
        .expect(200);
      const oldKey = photoKey(initial.body as AssetResponse);

      const maxBytes = jpegOfExactSize(ASSET_PHOTO_MAX_BYTES, 'exact-max');
      const atLimit = await request(server)
        .post(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', maxBytes, {
          filename: 'max.jpg',
          contentType: 'image/jpeg',
        })
        .expect(200);
      const newKey = photoKey(atLimit.body as AssetResponse);
      expect(newKey).not.toBe(oldKey);
      expect(uploadedNames()).toEqual([newKey]);
      expect((await findAssetRow(asset.id))?.photoPath).toBe(newKey);

      const tooLarge = await request(server)
        .post(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach(
          'photo',
          jpegOfExactSize(ASSET_PHOTO_MAX_BYTES + 1, 'too-large'),
          {
            filename: 'large.jpg',
            contentType: 'image/jpeg',
          },
        )
        .expect(413);
      expect(tooLarge.body).toEqual(PHOTO_TOO_LARGE_BODY);
      expect((await findAssetRow(asset.id))?.photoPath).toBe(newKey);
      expect(uploadedNames()).toEqual([newKey]);

      const detail = await request(server)
        .get(`/api/v1/assets/${asset.id}`)
        .set('Cookie', cookie)
        .expect(200);
      expect((detail.body as AssetResponse).photoUrl).toBe(
        `/api/v1/photos/${newKey}`,
      );
    });

    it('replaces an existing photo, removes the previous file, and serves only the new image', async () => {
      const { cookie, asset } = await setupAssetWithAdmin();
      const server = app.getHttpServer();
      const firstBytes = jpegBytes('first-photo');
      const secondBytes = pngBytes('second-photo');

      const first = await request(server)
        .post(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', firstBytes, {
          filename: 'first.jpg',
          contentType: 'image/jpeg',
        })
        .expect(200);
      const oldKey = photoKey(first.body as AssetResponse);

      const badReplacement = await request(server)
        .post(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', Buffer.from('not-an-image'), {
          filename: 'bad.gif',
          contentType: 'image/gif',
        })
        .expect(415);
      expect(badReplacement.body).toEqual(PHOTO_TYPE_INVALID_BODY);
      expect((await findAssetRow(asset.id))?.photoPath).toBe(oldKey);
      expect(uploadedNames()).toEqual([oldKey]);

      const replaced = await request(server)
        .post(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', secondBytes, {
          filename: 'second.png',
          contentType: 'image/png',
        })
        .expect(200);
      const updated = replaced.body as AssetResponse;
      const newKey = photoKey(updated);
      expect(newKey).not.toBe(oldKey);
      expect(newKey.endsWith('.png')).toBe(true);
      expect(updated.assetNumber).toBe(asset.assetNumber);
      expect(updated.createdAt).toBe(asset.createdAt);
      expect((await findAssetRow(asset.id))?.photoPath).toBe(newKey);
      expect(uploadedNames()).toEqual([newKey]);
      expect(existsSync(join(uploadsDir, oldKey))).toBe(false);

      const oldPhoto = await request(server)
        .get(`/api/v1/photos/${oldKey}`)
        .set('Cookie', cookie)
        .expect(404);
      expect(oldPhoto.body).toEqual(PHOTO_NOT_FOUND_BODY);

      const newPhoto = await request(server)
        .get(`/api/v1/photos/${newKey}`)
        .set('Cookie', cookie)
        .expect(200);
      expect(newPhoto.headers['content-type']).toBe('image/png');
      expect((newPhoto.body as Buffer).equals(secondBytes)).toBe(true);
    });

    it('removes the newly written file and preserves the old photo when the database update fails', async () => {
      const { cookie, asset } = await setupAssetWithAdmin();
      const server = app.getHttpServer();
      const oldBytes = jpegBytes('old-intact');

      const initial = await request(server)
        .post(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', oldBytes, {
          filename: 'old.jpg',
          contentType: 'image/jpeg',
        })
        .expect(200);
      const oldKey = photoKey(initial.body as AssetResponse);
      const before = await findAssetRow(asset.id);

      spyOnAssetQuery((sql) => sql.includes('"photo_path" = $2'));
      const failed = await request(server)
        .post(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', pngBytes('new-discarded'), {
          filename: 'new.png',
          contentType: 'image/png',
        })
        .expect(500);
      expect(failed.body).toEqual(INTERNAL_ERROR_BODY);

      expect(await findAssetRow(asset.id)).toEqual(before);
      expect((await findAssetRow(asset.id))?.photoPath).toBe(oldKey);
      expect(uploadedNames()).toEqual([oldKey]);

      const oldPhoto = await request(server)
        .get(`/api/v1/photos/${oldKey}`)
        .set('Cookie', cookie)
        .expect(200);
      expect((oldPhoto.body as Buffer).equals(oldBytes)).toBe(true);

      const detail = await request(server)
        .get(`/api/v1/assets/${asset.id}`)
        .set('Cookie', cookie)
        .expect(200);
      expect((detail.body as AssetResponse).photoUrl).toBe(
        `/api/v1/photos/${oldKey}`,
      );

      const requestId = String(failed.headers['x-request-id']);
      const event = findSecurityEvent(requestId, 'asset_photo_update_failed');
      expect(event).toMatchObject({
        level: 'error',
        actorId: ADMIN_ID,
        method: 'POST',
      });
    });

    it('removes the photo with 204, clears photo_path, deletes the stored file, and is idempotent', async () => {
      const { cookie, asset } = await setupAssetWithAdmin();
      const server = app.getHttpServer();
      const bytes = jpegBytes('to-remove');

      const attached = await request(server)
        .post(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .attach('photo', bytes, {
          filename: 'remove.jpg',
          contentType: 'image/jpeg',
        })
        .expect(200);
      const key = photoKey(attached.body as AssetResponse);
      const beforeRemove = await findAssetRow(asset.id);

      const removed = await request(server)
        .delete(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(204);
      expect(removed.text).toBe('');
      expect(existsSync(join(uploadsDir, key))).toBe(false);
      expect(uploadedNames()).toEqual([]);

      const row = await findAssetRow(asset.id);
      expect(row?.photoPath).toBeNull();
      expect(row?.assetNumber).toBe(beforeRemove?.assetNumber);
      expect(row?.createdAt).toBe(beforeRemove?.createdAt);
      expect(new Date(row?.updatedAt ?? 0).getTime()).toBeGreaterThanOrEqual(
        new Date(beforeRemove?.updatedAt ?? 0).getTime(),
      );

      const detail = await request(server)
        .get(`/api/v1/assets/${asset.id}`)
        .set('Cookie', cookie)
        .expect(200);
      expect((detail.body as AssetResponse).photoUrl).toBeNull();

      const gone = await request(server)
        .get(`/api/v1/photos/${key}`)
        .set('Cookie', cookie)
        .expect(404);
      expect(gone.body).toEqual(PHOTO_NOT_FOUND_BODY);

      const requestId = String(removed.headers['x-request-id']);
      const event = findSecurityEvent(requestId, 'asset_photo_removed');
      expect(event).toMatchObject({
        category: 'security',
        actorId: ADMIN_ID,
        actorRole: 'system_admin',
        targetAssetId: asset.id,
        action: 'remove_asset_photo',
        changedFields: ['photo'],
        statusCode: 204,
        method: 'DELETE',
      });

      const again = await request(server)
        .delete(`/api/v1/assets/${asset.id}/photo`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(204);
      expect(again.text).toBe('');
      expect((await findAssetRow(asset.id))?.photoPath).toBeNull();
      expect(uploadedNames()).toEqual([]);
    });
  });

  describe('AssetsService aggregates', () => {
    it('returns zero totals, every category in created_at/id order with zero counts, and all three statuses in fixed order', async () => {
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
        createdAt: new Date('2026-12-16T08:00:00.000Z'),
      });
      await insertCategory({
        id: CATEGORY_3_ID,
        nameAr: ARABIC_CATEGORY_NAME_3,
        nameEn: ENGLISH_CATEGORY_NAME_3,
        createdAt: new Date('2026-12-16T08:00:00.000Z'),
      });

      const aggregates = await assetsService.getAssetAggregates();
      expect(aggregates).toEqual({
        total: 0,
        byCategory: [
          {
            categoryId: CATEGORY_2_ID,
            nameAr: ARABIC_CATEGORY_NAME_2,
            nameEn: ENGLISH_CATEGORY_NAME_2,
            count: 0,
          },
          {
            categoryId: CATEGORY_1_ID,
            nameAr: ARABIC_CATEGORY_NAME,
            nameEn: ENGLISH_CATEGORY_NAME,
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
          { status: 'good', count: 0 },
          { status: 'needs_maintenance', count: 0 },
          { status: 'out_of_service', count: 0 },
        ],
      });
    });

    it('counts only non-deleted assets grouped by category and status, including zero-count categories', async () => {
      await seedDefaultAdmin();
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
        createdAt: new Date('2026-12-16T08:00:00.000Z'),
      });
      await insertCategory({
        id: CATEGORY_3_ID,
        nameAr: ARABIC_CATEGORY_NAME_3,
        nameEn: ENGLISH_CATEGORY_NAME_3,
        createdAt: new Date('2026-12-16T08:00:00.000Z'),
      });

      await seedAsset({ categoryId: CATEGORY_1_ID, status: 'good' });
      await seedAsset({
        categoryId: CATEGORY_1_ID,
        status: 'needs_maintenance',
      });
      await seedAsset({
        categoryId: CATEGORY_1_ID,
        status: 'out_of_service',
        deletedAt: new Date(),
      });
      await seedAsset({
        categoryId: CATEGORY_2_ID,
        status: 'out_of_service',
      });
      await seedAsset({ categoryId: CATEGORY_2_ID, status: 'good' });
      await seedAsset({
        categoryId: CATEGORY_2_ID,
        status: 'good',
        deletedAt: new Date(),
      });

      const aggregates: AssetAggregates =
        await assetsService.getAssetAggregates();
      expect(aggregates).toEqual({
        total: 4,
        byCategory: [
          {
            categoryId: CATEGORY_2_ID,
            nameAr: ARABIC_CATEGORY_NAME_2,
            nameEn: ENGLISH_CATEGORY_NAME_2,
            count: 2,
          },
          {
            categoryId: CATEGORY_1_ID,
            nameAr: ARABIC_CATEGORY_NAME,
            nameEn: ENGLISH_CATEGORY_NAME,
            count: 2,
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
    });

    it('reflects API create, status edits, and soft delete in aggregates while retaining the deleted row', async () => {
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
      const cookie = await signIn();
      const server = app.getHttpServer();

      const first = await createAsset(cookie, {
        categoryId: CATEGORY_2_ID,
        status: 'good',
      });
      const second = await createAsset(cookie, {
        name: 'أصل ثانٍ',
        categoryId: CATEGORY_2_ID,
        status: 'out_of_service',
      });

      expect(await assetsService.getAssetAggregates()).toEqual({
        total: 2,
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
            count: 2,
          },
        ],
        byStatus: [
          { status: 'good', count: 1 },
          { status: 'needs_maintenance', count: 0 },
          { status: 'out_of_service', count: 1 },
        ],
      });

      await request(server)
        .patch(`/api/v1/assets/${first.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ status: 'needs_maintenance' })
        .expect(200);

      const afterEdit = await assetsService.getAssetAggregates();
      expect(afterEdit.byStatus).toEqual([
        { status: 'good', count: 0 },
        { status: 'needs_maintenance', count: 1 },
        { status: 'out_of_service', count: 1 },
      ]);
      expect(afterEdit.total).toBe(2);

      await request(server)
        .delete(`/api/v1/assets/${second.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(204);

      const afterDelete = await assetsService.getAssetAggregates();
      expect(afterDelete).toEqual({
        total: 1,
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
            count: 1,
          },
        ],
        byStatus: [
          { status: 'good', count: 0 },
          { status: 'needs_maintenance', count: 1 },
          { status: 'out_of_service', count: 0 },
        ],
      });
      expect(await countAssets()).toBe(2);
      expect(await findAssetRow(second.id)).not.toBeNull();
      expect((await findAssetRow(second.id))?.deletedAt).not.toBeNull();
      expect(STATUSES).toEqual(['good', 'needs_maintenance', 'out_of_service']);
    });
  });
});
