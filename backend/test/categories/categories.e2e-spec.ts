import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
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
import { CategoriesService } from '../../src/modules/categories/categories.service';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../database/helpers/test-database';
import { prepareFreshMigratedDatabase } from './helpers/categories-test-database';

const ORIGIN = 'http://localhost:5173';
const PASSWORD = 'CorrectHorse1';
const BASE_TIME = new Date('2026-12-17T08:00:00.000Z');
const OLD_TIME = new Date(Date.now() - 24 * 60 * 60 * 1000);

const ADMIN_ID = '0192f0c4-0000-7000-8000-000000000201';
const VIEWER_ID = '0192f0c4-0000-7000-8000-000000000202';
const CATEGORY_1_ID = '0192f0c4-0000-7000-8000-000000000301';
const CATEGORY_2_ID = '0192f0c4-0000-7000-8000-000000000302';
const MISSING_ID = '0192f0c4-0000-7000-8000-000000000999';

const ARABIC_NAME = 'أعمدة الإنارة';
const ENGLISH_NAME = 'Light poles';

const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const UUID_V7_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const CATEGORY_KEYS = [
  'assetCount',
  'createdAt',
  'description',
  'id',
  'nameAr',
  'nameEn',
  'updatedAt',
];

const UNAUTHORIZED_BODY = {
  error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
};

const NOT_AUTHORIZED_BODY = {
  error: { code: 'NOT_AUTHORIZED', message: 'Not authorized' },
};

const CATEGORY_NOT_FOUND_BODY = {
  error: { code: 'CATEGORY_NOT_FOUND', message: 'Category not found' },
};

const CATEGORY_IN_USE_BODY = {
  error: {
    code: 'CATEGORY_IN_USE',
    message:
      'Category is in use by assets, including deleted assets, and cannot be deleted',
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

interface CategoryBody {
  id: string;
  nameAr: string;
  nameEn: string;
  description: string | null;
  assetCount: number;
  createdAt: string;
  updatedAt: string;
}

interface CategoryListBody {
  items: CategoryBody[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

interface CategoryOptionsBody {
  items: CategoryBody[];
}

interface CategoryRow {
  id: string;
  name_ar: string;
  name_en: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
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
  name: string;
  categoryId: string;
  createdBy: string;
  status?: 'good' | 'needs_maintenance' | 'out_of_service';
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

function expectCategoryShape(category: CategoryBody): void {
  expect(Object.keys(category).sort()).toEqual(CATEGORY_KEYS);
  expect(category.id).toMatch(UUID_V7_PATTERN);
  expect(category.createdAt).toMatch(ISO_PATTERN);
  expect(category.updatedAt).toMatch(ISO_PATTERN);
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

function expectNameTaken(responseBody: ErrorEnvelope, code: string): void {
  expect(responseBody.error.code).toBe(code);
  expect(typeof responseBody.error.message).toBe('string');
  expect(JSON.stringify(responseBody)).not.toMatch(
    /uix_asset_categories|23505|duplicate key|insert into|update /i,
  );
}

function sortByCreatedAtDescIdDesc(
  categories: SeededCategory[],
): SeededCategory[] {
  return categories.slice().sort((left, right) => {
    const timeDiff = right.createdAt.getTime() - left.createdAt.getTime();
    if (timeDiff !== 0) {
      return timeDiff;
    }
    return left.id < right.id ? 1 : left.id > right.id ? -1 : 0;
  });
}

function sortByName(
  categories: SeededCategory[],
  field: 'nameAr' | 'nameEn',
  order: 'asc' | 'desc',
): SeededCategory[] {
  const sorted = categories
    .slice()
    .sort((left, right) =>
      left[field] < right[field] ? -1 : left[field] > right[field] ? 1 : 0,
    );
  return order === 'asc' ? sorted : sorted.reverse();
}

describe('Categories backend (e2e)', () => {
  jest.setTimeout(120000);

  let app: INestApplication<App>;
  let dataSource: DataSource;
  let passwordHash: string;
  let logDir: string;
  let fixtureSequence = 0;
  let assetSequence = 0;

  function nextCategoryId(): string {
    fixtureSequence += 1;
    return `0192f0c4-0000-7000-8000-${String(4000 + fixtureSequence).padStart(12, '0')}`;
  }

  function nextAssetId(): string {
    assetSequence += 1;
    return `0192f0c4-0000-7000-8000-${String(7000 + assetSequence).padStart(12, '0')}`;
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
    const id = input.id ?? nextCategoryId();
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

  async function seedAsset(input: SeedAssetInput): Promise<string> {
    const id = input.id ?? nextAssetId();
    await dataSource.query(
      `INSERT INTO assets (id, name, name_search, category_id, status, location,
                           created_by_user_id, created_at, updated_at, deleted_at)
       VALUES ($1, $2, $3, $4, $5::asset_status,
               ST_SetSRID(ST_MakePoint($6, $7), 4326)::geography,
               $8, now(), now(), $9)`,
      [
        id,
        input.name,
        input.name.toLowerCase(),
        input.categoryId,
        input.status ?? 'good',
        46.6753,
        24.7136,
        input.createdBy,
        input.deletedAt ?? null,
      ],
    );
    return id;
  }

  async function seedTwentyFiveCategories(): Promise<SeededCategory[]> {
    const categories: SeededCategory[] = [];
    for (let index = 1; index <= 25; index += 1) {
      const arRank = String(index).padStart(2, '0');
      const enRank = String(26 - index).padStart(2, '0');
      const id = `0192f0c4-0000-7000-8000-${String(6000 + index).padStart(12, '0')}`;
      const createdAt = new Date(BASE_TIME.getTime() + index * 60_000);
      const category = await insertCategory({
        id,
        nameAr: `${arRank}-تصنيف`,
        nameEn: `${enRank}-Category`,
        createdAt,
      });
      categories.push(category);
    }
    return categories;
  }

  async function findCategoryRow(id: string): Promise<CategoryRow | null> {
    const rows = await dataSource.query<CategoryRow[]>(
      `SELECT id, name_ar, name_en, description, created_at, updated_at
       FROM asset_categories
       WHERE id = $1`,
      [id],
    );
    return rows[0] ?? null;
  }

  async function countCategories(): Promise<number> {
    const rows = await dataSource.query<Array<{ count: string }>>(
      `SELECT count(*)::text AS count FROM asset_categories`,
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
      nameAr: ARABIC_NAME,
      nameEn: ENGLISH_NAME,
      ...overrides,
    };
  }

  beforeAll(async () => {
    const testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);
    await prepareFreshMigratedDatabase(testDatabaseUrl);
    process.env.DATABASE_URL = testDatabaseUrl;

    logDir = mkdtempSync(join(tmpdir(), 'geowathiq-category-test-logs-'));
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
    const passwordHasher = app.get(PasswordHasher);
    passwordHash = await passwordHasher.hash(PASSWORD);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    rmSync(logDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    await dataSource.query('DELETE FROM assets');
    await dataSource.query('DELETE FROM asset_categories');
    await dataSource.query('DELETE FROM users');
    app.get(SignInThrottle).reset();
  });

  describe('authorization and route surface', () => {
    it('returns 401 UNAUTHORIZED for unauthenticated calls to every category endpoint', async () => {
      await seedDefaultAdmin();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
      });
      const server = app.getHttpServer();

      const responses = [
        await request(server).get('/api/v1/asset-categories').expect(401),
        await request(server)
          .get('/api/v1/asset-categories/options')
          .expect(401),
        await request(server)
          .post('/api/v1/asset-categories')
          .set('Origin', ORIGIN)
          .send(createPayload())
          .expect(401),
        await request(server)
          .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
          .set('Origin', ORIGIN)
          .send({ description: 'Blocked' })
          .expect(401),
        await request(server)
          .delete(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
          .set('Origin', ORIGIN)
          .expect(401),
      ];

      for (const response of responses) {
        expect(response.body).toEqual(UNAUTHORIZED_BODY);
      }
      expect(await countCategories()).toBe(1);
    });

    it('allows both roles to read category lists and complete options', async () => {
      await seedDefaultAdmin();
      await seedViewer();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
        description: 'Lighting poles',
        createdAt: OLD_TIME,
      });

      const adminCookie = await signIn('admin.user');
      const viewerCookie = await signIn('viewer.one');
      const server = app.getHttpServer();

      for (const cookie of [adminCookie, viewerCookie]) {
        const list = await request(server)
          .get('/api/v1/asset-categories')
          .set('Cookie', cookie)
          .expect(200);
        const listBody = list.body as CategoryListBody;
        expect(listBody.meta).toEqual({
          page: 1,
          pageSize: 10,
          total: 1,
          totalPages: 1,
        });
        expect(listBody.items).toEqual([
          {
            id: CATEGORY_1_ID,
            nameAr: ARABIC_NAME,
            nameEn: ENGLISH_NAME,
            description: 'Lighting poles',
            assetCount: 0,
            createdAt: OLD_TIME.toISOString(),
            updatedAt: OLD_TIME.toISOString(),
          },
        ]);

        const options = await request(server)
          .get('/api/v1/asset-categories/options')
          .set('Cookie', cookie)
          .expect(200);
        expect((options.body as CategoryOptionsBody).items).toEqual(
          listBody.items,
        );
      }
    });

    it('returns 403 NOT_AUTHORIZED when a Viewer calls any category mutation', async () => {
      await seedDefaultAdmin();
      await seedViewer();
      const seeded = await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
        description: 'Unchanged',
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const cookie = await signIn('viewer.one');
      const before = await findCategoryRow(CATEGORY_1_ID);
      const server = app.getHttpServer();

      const responses = [
        await request(server)
          .post('/api/v1/asset-categories')
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send(createPayload({ nameAr: 'جديد', nameEn: 'New category' }))
          .expect(403),
        await request(server)
          .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send({ description: 'Blocked edit' })
          .expect(403),
        await request(server)
          .delete(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .expect(403),
      ];

      for (const response of responses) {
        expect(response.body).toEqual(NOT_AUTHORIZED_BODY);
      }
      expect(await countCategories()).toBe(1);
      expect(await findCategoryRow(CATEGORY_1_ID)).toEqual(before);
      expect(seeded.description).toBe('Unchanged');
    });

    it('returns 404 CATEGORY_NOT_FOUND for an unknown id and 400 ID_INVALID for an invalid id', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

      const patchMissing = await request(server)
        .patch(`/api/v1/asset-categories/${MISSING_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ nameAr: 'غير موجود' })
        .expect(404);
      expect(patchMissing.body).toEqual(CATEGORY_NOT_FOUND_BODY);

      const deleteMissing = await request(server)
        .delete(`/api/v1/asset-categories/${MISSING_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(404);
      expect(deleteMissing.body).toEqual(CATEGORY_NOT_FOUND_BODY);

      const invalidPatch = await request(server)
        .patch('/api/v1/asset-categories/not-a-uuid')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ nameAr: 'غير صالح' })
        .expect(400);
      expectValidationDetail(
        invalidPatch.body as ErrorEnvelope,
        'id',
        'ID_INVALID',
      );

      const invalidDelete = await request(server)
        .delete('/api/v1/asset-categories/not-a-uuid')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(400);
      expectValidationDetail(
        invalidDelete.body as ErrorEnvelope,
        'id',
        'ID_INVALID',
      );
    });

    it('documents the category endpoints and DTOs in the OpenAPI document', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);
      const document = response.body as {
        paths: Record<string, Record<string, unknown>>;
        components?: { schemas?: Record<string, unknown> };
      };
      const paths = Object.keys(document.paths);

      const collectionPath = paths.find((path) =>
        path.endsWith('/asset-categories'),
      ) as string;
      expect(collectionPath).toBeDefined();
      expect(document.paths[collectionPath]).toHaveProperty('get');
      expect(document.paths[collectionPath]).toHaveProperty('post');

      const optionsPath = paths.find((path) =>
        path.endsWith('/asset-categories/options'),
      ) as string;
      expect(optionsPath).toBeDefined();
      expect(document.paths[optionsPath]).toHaveProperty('get');

      const itemPath = paths.find((path) =>
        path.endsWith('/asset-categories/{id}'),
      ) as string;
      expect(itemPath).toBeDefined();
      expect(document.paths[itemPath]).toHaveProperty('patch');
      expect(document.paths[itemPath]).toHaveProperty('delete');

      expect(document.components?.schemas).toHaveProperty(
        'CategoryResponseDto',
      );
      expect(document.components?.schemas).toHaveProperty(
        'CategoryListResponseDto',
      );
      expect(document.components?.schemas).toHaveProperty(
        'CategoryOptionsResponseDto',
      );
      expect(document.components?.schemas).toHaveProperty('CreateCategoryDto');
      expect(document.components?.schemas).toHaveProperty('UpdateCategoryDto');
    });
  });

  describe('POST /api/v1/asset-categories', () => {
    it('creates a category with trimmed bilingual names and description null when omitted, and logs a security event', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();

      const response = await request(app.getHttpServer())
        .post('/api/v1/asset-categories')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          nameAr: `  ${ARABIC_NAME}  `,
          nameEn: `  ${ENGLISH_NAME}  `,
        })
        .expect(201);

      const body = response.body as CategoryBody;
      expect(body).toEqual({
        id: expect.stringMatching(UUID_V7_PATTERN) as string,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
        description: null,
        assetCount: 0,
        createdAt: expect.stringMatching(ISO_PATTERN) as string,
        updatedAt: expect.stringMatching(ISO_PATTERN) as string,
      });
      expectCategoryShape(body);

      const row = await findCategoryRow(body.id);
      expect(row).toMatchObject({
        id: body.id,
        name_ar: ARABIC_NAME,
        name_en: ENGLISH_NAME,
        description: null,
      });

      const requestId = String(response.headers['x-request-id']);
      const event = readLogLines(logDir).find(
        (line) =>
          line.requestId === requestId && line.event === 'category_created',
      );
      expect(event).toMatchObject({
        category: 'security',
        actorId: ADMIN_ID,
        actorRole: 'system_admin',
        targetCategoryId: body.id,
        action: 'create_category',
        statusCode: 201,
        method: 'POST',
      });
      expect(typeof event?.route).toBe('string');
      expect(String(event?.route).length).toBeGreaterThan(0);
    });

    it('stores trimmed descriptions, nulls whitespace-only descriptions, and never auto-translates names', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

      const withDescription = await request(server)
        .post('/api/v1/asset-categories')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          nameAr: '  تصنيف مختلف  ',
          nameEn: '  Different label  ',
          description: '  Street lighting details  ',
        })
        .expect(201);
      expect(withDescription.body).toMatchObject({
        nameAr: 'تصنيف مختلف',
        nameEn: 'Different label',
        description: 'Street lighting details',
      });

      const whitespaceDescription = await request(server)
        .post('/api/v1/asset-categories')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          nameAr: 'وصف فارغ',
          nameEn: 'Empty description',
          description: '   \n\t  ',
        })
        .expect(201);
      expect(whitespaceDescription.body).toMatchObject({
        description: null,
      });

      const explicitNull = await request(server)
        .post('/api/v1/asset-categories')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          nameAr: 'وصف صريح',
          nameEn: 'Explicit null description',
          description: null,
        })
        .expect(201);
      expect(explicitNull.body).toMatchObject({ description: null });

      const rows = await dataSource.query<
        Array<{ name_ar: string; name_en: string; description: string | null }>
      >(
        `SELECT name_ar, name_en, description FROM asset_categories ORDER BY name_en`,
      );
      expect(rows).toEqual(
        expect.arrayContaining([
          {
            name_ar: 'تصنيف مختلف',
            name_en: 'Different label',
            description: 'Street lighting details',
          },
          {
            name_ar: 'وصف فارغ',
            name_en: 'Empty description',
            description: null,
          },
          {
            name_ar: 'وصف صريح',
            name_en: 'Explicit null description',
            description: null,
          },
        ]),
      );
    });

    it('accepts exact 100-code-point names and 500-code-point descriptions, and rejects 101/501 limits with field codes', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

      const accepted = await request(server)
        .post('/api/v1/asset-categories')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          nameAr: '😀'.repeat(100),
          nameEn: 'A'.repeat(100),
          description: 'd'.repeat(500),
        })
        .expect(201);
      const acceptedBody = accepted.body as CategoryBody;
      expect(acceptedBody.nameAr).toBe('😀'.repeat(100));
      expect(acceptedBody.nameEn).toBe('A'.repeat(100));
      expect(acceptedBody.description).toBe('d'.repeat(500));
      expectCategoryShape(acceptedBody);

      const rejected = await request(server)
        .post('/api/v1/asset-categories')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          nameAr: '😀'.repeat(101),
          nameEn: 'A'.repeat(101),
          description: 'd'.repeat(501),
        })
        .expect(400);
      const rejectedBody = rejected.body as ErrorEnvelope;
      expectValidationDetail(rejectedBody, 'nameAr', 'CATEGORY_NAME_AR_LENGTH');
      expectValidationDetail(rejectedBody, 'nameEn', 'CATEGORY_NAME_EN_LENGTH');
      expectValidationDetail(
        rejectedBody,
        'description',
        'CATEGORY_DESCRIPTION_LENGTH',
      );

      expect(await countCategories()).toBe(1);
    });

    it('rejects missing, empty, whitespace-only, and non-string fields with required or length codes', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

      const missing = await request(server)
        .post('/api/v1/asset-categories')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({})
        .expect(400);
      const missingBody = missing.body as ErrorEnvelope;
      expectValidationDetail(
        missingBody,
        'nameAr',
        'CATEGORY_NAME_AR_REQUIRED',
      );
      expectValidationDetail(
        missingBody,
        'nameEn',
        'CATEGORY_NAME_EN_REQUIRED',
      );

      const whitespace = await request(server)
        .post('/api/v1/asset-categories')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ nameAr: '   ', nameEn: ' \t\n ' })
        .expect(400);
      const whitespaceBody = whitespace.body as ErrorEnvelope;
      expectValidationDetail(
        whitespaceBody,
        'nameAr',
        'CATEGORY_NAME_AR_REQUIRED',
      );
      expectValidationDetail(
        whitespaceBody,
        'nameEn',
        'CATEGORY_NAME_EN_REQUIRED',
      );

      const wrongTypes = await request(server)
        .post('/api/v1/asset-categories')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ nameAr: 42, nameEn: [], description: 123 })
        .expect(400);
      const wrongTypesBody = wrongTypes.body as ErrorEnvelope;
      expectValidationDetail(
        wrongTypesBody,
        'nameAr',
        'CATEGORY_NAME_AR_LENGTH',
      );
      expectValidationDetail(
        wrongTypesBody,
        'nameEn',
        'CATEGORY_NAME_EN_LENGTH',
      );
      expectValidationDetail(
        wrongTypesBody,
        'description',
        'CATEGORY_DESCRIPTION_LENGTH',
      );
      expect(await countCategories()).toBe(0);
    });

    it('rejects unknown properties without creating a row', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();

      const response = await request(app.getHttpServer())
        .post('/api/v1/asset-categories')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(
          createPayload({
            name: 'Legacy single name',
            id: CATEGORY_1_ID,
            createdAt: BASE_TIME.toISOString(),
          }),
        )
        .expect(400);

      const body = response.body as ErrorEnvelope;
      expectValidationDetail(body, 'name', 'UNKNOWN_FIELD');
      expectValidationDetail(body, 'id', 'UNKNOWN_FIELD');
      expectValidationDetail(body, 'createdAt', 'UNKNOWN_FIELD');
      expect(await countCategories()).toBe(0);
    });

    it('rejects duplicate Arabic names after trimming with 409 CATEGORY_NAME_AR_TAKEN and leaves rows unchanged', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const seeded = await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
      });
      const before = await findCategoryRow(seeded.id);

      const response = await request(app.getHttpServer())
        .post('/api/v1/asset-categories')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send(
          createPayload({
            nameAr: `  ${ARABIC_NAME}  `,
            nameEn: 'Different English',
          }),
        )
        .expect(409);

      expectNameTaken(response.body as ErrorEnvelope, 'CATEGORY_NAME_AR_TAKEN');
      expect(await countCategories()).toBe(1);
      expect(await findCategoryRow(seeded.id)).toEqual(before);
    });

    it('rejects English names differing only by case or surrounding spaces with 409 CATEGORY_NAME_EN_TAKEN', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const seeded = await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
      });
      const before = await findCategoryRow(seeded.id);

      for (const duplicateNameEn of [
        'light poles',
        'LIGHT POLES',
        `  ${ENGLISH_NAME}  `,
        '  lIgHt PoLeS  ',
      ]) {
        const response = await request(app.getHttpServer())
          .post('/api/v1/asset-categories')
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send(
            createPayload({
              nameAr: 'اسم مختلف',
              nameEn: duplicateNameEn,
            }),
          )
          .expect(409);
        expectNameTaken(
          response.body as ErrorEnvelope,
          'CATEGORY_NAME_EN_TAKEN',
        );
      }

      expect(await countCategories()).toBe(1);
      expect(await findCategoryRow(seeded.id)).toEqual(before);
    });
  });

  describe('PATCH /api/v1/asset-categories/:id', () => {
    it('updates trimmed names and description, clears description with null or whitespace, and preserves omitted fields', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
        description: 'Old description',
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const before = await findCategoryRow(CATEGORY_1_ID);
      const server = app.getHttpServer();

      const described = await request(server)
        .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ description: '  New description  ' })
        .expect(200);
      const describedBody = described.body as CategoryBody;
      expect(describedBody).toMatchObject({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
        description: 'New description',
        createdAt: OLD_TIME.toISOString(),
      });
      expectCategoryShape(describedBody);
      expect(new Date(describedBody.updatedAt).getTime()).toBeGreaterThan(
        OLD_TIME.getTime(),
      );

      const requestId = String(described.headers['x-request-id']);
      const event = readLogLines(logDir).find(
        (line) =>
          line.requestId === requestId && line.event === 'category_updated',
      );
      expect(event).toMatchObject({
        category: 'security',
        actorId: ADMIN_ID,
        actorRole: 'system_admin',
        targetCategoryId: CATEGORY_1_ID,
        action: 'update_category',
        changedFields: ['description'],
        statusCode: 200,
        method: 'PATCH',
      });

      const renamed = await request(server)
        .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          nameAr: '  أعمدة الإنارة الجديدة  ',
          nameEn: '  New Light Poles  ',
        })
        .expect(200);
      expect((renamed.body as CategoryBody).nameAr).toBe(
        'أعمدة الإنارة الجديدة',
      );
      expect((renamed.body as CategoryBody).nameEn).toBe('New Light Poles');

      const nulled = await request(server)
        .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ description: null })
        .expect(200);
      expect((nulled.body as CategoryBody).description).toBeNull();
      expect((nulled.body as CategoryBody).nameEn).toBe('New Light Poles');

      const setAgain = await request(server)
        .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ description: 'Temporary description' })
        .expect(200);
      expect((setAgain.body as CategoryBody).description).toBe(
        'Temporary description',
      );

      const whitespaceCleared = await request(server)
        .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ description: '   \t  ' })
        .expect(200);
      expect((whitespaceCleared.body as CategoryBody).description).toBeNull();

      const row = await findCategoryRow(CATEGORY_1_ID);
      expect(row).toMatchObject({
        id: CATEGORY_1_ID,
        name_ar: 'أعمدة الإنارة الجديدة',
        name_en: 'New Light Poles',
        description: null,
      });
      expect(row?.created_at.getTime()).toBe(OLD_TIME.getTime());
      expect(row?.updated_at.getTime()).toBeGreaterThan(OLD_TIME.getTime());
      expect(row?.name_ar).not.toBe(before?.name_ar);
    });

    it('succeeds when a category keeps or adjusts only the case of its own names', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const server = app.getHttpServer();

      const same = await request(server)
        .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ nameAr: ARABIC_NAME, nameEn: ENGLISH_NAME })
        .expect(200);
      expect(same.body).toMatchObject({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
      });

      const ownCase = await request(server)
        .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ nameEn: '  light POLES  ' })
        .expect(200);
      expect((ownCase.body as CategoryBody).nameEn).toBe('light POLES');
      expect(await countCategories()).toBe(1);
    });

    it('rejects duplicate Arabic and English names on edit, excludes the current row, and leaves the row unchanged', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
        description: 'First category',
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      await insertCategory({
        id: CATEGORY_2_ID,
        nameAr: 'الأشجار',
        nameEn: 'Trees',
        description: 'Second category',
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const before = await findCategoryRow(CATEGORY_2_ID);
      const server = app.getHttpServer();

      const arabicDuplicate = await request(server)
        .patch(`/api/v1/asset-categories/${CATEGORY_2_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          nameAr: `  ${ARABIC_NAME}  `,
          description: 'Should not be saved',
        })
        .expect(409);
      expectNameTaken(
        arabicDuplicate.body as ErrorEnvelope,
        'CATEGORY_NAME_AR_TAKEN',
      );
      expect(await findCategoryRow(CATEGORY_2_ID)).toEqual(before);

      for (const duplicateNameEn of [
        'light poles',
        'LIGHT POLES',
        `  ${ENGLISH_NAME}  `,
        '  lIgHt PoLeS  ',
      ]) {
        const englishDuplicate = await request(server)
          .patch(`/api/v1/asset-categories/${CATEGORY_2_ID}`)
          .set('Origin', ORIGIN)
          .set('Cookie', cookie)
          .send({
            nameEn: duplicateNameEn,
            description: 'Should not be saved',
          })
          .expect(409);
        expectNameTaken(
          englishDuplicate.body as ErrorEnvelope,
          'CATEGORY_NAME_EN_TAKEN',
        );
        expect(await findCategoryRow(CATEGORY_2_ID)).toEqual(before);
      }

      expect(await countCategories()).toBe(2);
    });

    it('rejects empty, unknown-field, and out-of-limit edit payloads with field codes', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
        description: 'Unchanged',
        createdAt: OLD_TIME,
        updatedAt: OLD_TIME,
      });
      const before = await findCategoryRow(CATEGORY_1_ID);
      const server = app.getHttpServer();

      const empty = await request(server)
        .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({})
        .expect(400);
      const emptyBody = empty.body as ErrorEnvelope;
      expect(emptyBody.error.code).toBe('VALIDATION_FAILED');
      expectValidationDetail(emptyBody, 'body', 'AT_LEAST_ONE_FIELD_REQUIRED');

      const unknown = await request(server)
        .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ description: 'Valid', name: 'Unknown legacy field' })
        .expect(400);
      expectValidationDetail(
        unknown.body as ErrorEnvelope,
        'name',
        'UNKNOWN_FIELD',
      );

      const tooLong = await request(server)
        .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({
          nameAr: 'أ'.repeat(101),
          nameEn: 'A'.repeat(101),
          description: 'd'.repeat(501),
        })
        .expect(400);
      const tooLongBody = tooLong.body as ErrorEnvelope;
      expectValidationDetail(tooLongBody, 'nameAr', 'CATEGORY_NAME_AR_LENGTH');
      expectValidationDetail(tooLongBody, 'nameEn', 'CATEGORY_NAME_EN_LENGTH');
      expectValidationDetail(
        tooLongBody,
        'description',
        'CATEGORY_DESCRIPTION_LENGTH',
      );

      const emptyNames = await request(server)
        .patch(`/api/v1/asset-categories/${CATEGORY_1_ID}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ nameAr: '   ', nameEn: '  ' })
        .expect(400);
      const emptyNamesBody = emptyNames.body as ErrorEnvelope;
      expectValidationDetail(
        emptyNamesBody,
        'nameAr',
        'CATEGORY_NAME_AR_REQUIRED',
      );
      expectValidationDetail(
        emptyNamesBody,
        'nameEn',
        'CATEGORY_NAME_EN_REQUIRED',
      );

      expect(await findCategoryRow(CATEGORY_1_ID)).toEqual(before);
    });
  });

  describe('GET /api/v1/asset-categories', () => {
    it('lists 10 newest categories first by default and returns an empty page when no categories exist', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

      const empty = await request(server)
        .get('/api/v1/asset-categories?page=5&sort=name&lang=en')
        .set('Cookie', cookie)
        .expect(200);
      expect(empty.body).toEqual({
        items: [],
        meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
      });

      const categories = await seedTwentyFiveCategories();
      const expectedDefault = sortByCreatedAtDescIdDesc(categories);

      const firstPage = await request(server)
        .get('/api/v1/asset-categories')
        .set('Cookie', cookie)
        .expect(200);
      const firstBody = firstPage.body as CategoryListBody;
      expect(firstBody.meta).toEqual({
        page: 1,
        pageSize: 10,
        total: 25,
        totalPages: 3,
      });
      expect(firstBody.items).toHaveLength(10);
      expect(firstBody.items.map((item) => item.id)).toEqual(
        expectedDefault.slice(0, 10).map((category) => category.id),
      );
      for (const item of firstBody.items) {
        expectCategoryShape(item);
      }

      const secondPage = await request(server)
        .get('/api/v1/asset-categories?page=2')
        .set('Cookie', cookie)
        .expect(200);
      expect(
        (secondPage.body as CategoryListBody).items.map((item) => item.id),
      ).toEqual(expectedDefault.slice(10, 20).map((category) => category.id));
    });

    it('uses id as a deterministic tiebreaker when created_at values match', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const lowId = '0192f0c4-0000-7000-8000-000000000401';
      const highId = '0192f0c4-0000-7000-8000-000000000402';
      await insertCategory({
        id: lowId,
        nameAr: 'أول',
        nameEn: 'First',
        createdAt: BASE_TIME,
        updatedAt: BASE_TIME,
      });
      await insertCategory({
        id: highId,
        nameAr: 'ثاني',
        nameEn: 'Second',
        createdAt: BASE_TIME,
        updatedAt: BASE_TIME,
      });

      const response = await request(app.getHttpServer())
        .get('/api/v1/asset-categories')
        .set('Cookie', cookie)
        .expect(200);
      expect(
        (response.body as CategoryListBody).items.map((item) => item.id),
      ).toEqual([highId, lowId]);
    });

    it('clamps page 99 to the last page and sorts by the active-language name ascending', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const categories = await seedTwentyFiveCategories();
      const arAsc = sortByName(categories, 'nameAr', 'asc');
      const enAsc = sortByName(categories, 'nameEn', 'asc');
      const server = app.getHttpServer();

      const clamped = await request(server)
        .get('/api/v1/asset-categories?page=99&sort=name&order=asc&lang=ar')
        .set('Cookie', cookie)
        .expect(200);
      const clampedBody = clamped.body as CategoryListBody;
      expect(clampedBody.meta).toEqual({
        page: 3,
        pageSize: 10,
        total: 25,
        totalPages: 3,
      });
      expect(clampedBody.items).toHaveLength(5);
      expect(clampedBody.items.map((item) => item.id)).toEqual(
        arAsc.slice(20).map((category) => category.id),
      );

      const arabicFirstPage = await request(server)
        .get('/api/v1/asset-categories?sort=name&order=asc&lang=ar')
        .set('Cookie', cookie)
        .expect(200);
      expect(
        (arabicFirstPage.body as CategoryListBody).items.map((item) => item.id),
      ).toEqual(arAsc.slice(0, 10).map((category) => category.id));

      const englishFirstPage = await request(server)
        .get('/api/v1/asset-categories?sort=name&order=asc&lang=en')
        .set('Cookie', cookie)
        .expect(200);
      expect(
        (englishFirstPage.body as CategoryListBody).items.map(
          (item) => item.id,
        ),
      ).toEqual(enAsc.slice(0, 10).map((category) => category.id));
      expect(
        (englishFirstPage.body as CategoryListBody).items.map(
          (item) => item.id,
        ),
      ).not.toEqual(
        (arabicFirstPage.body as CategoryListBody).items.map((item) => item.id),
      );

      const collected: string[] = [];
      for (let page = 1; page <= 3; page += 1) {
        const response = await request(server)
          .get(
            `/api/v1/asset-categories?sort=name&order=asc&lang=en&page=${page}`,
          )
          .set('Cookie', cookie)
          .expect(200);
        const body = response.body as CategoryListBody;
        expect(body.meta.page).toBe(page);
        collected.push(...body.items.map((item) => item.id));
      }
      expect(collected).toEqual(enAsc.map((category) => category.id));
      expect(new Set(collected).size).toBe(25);

      const descending = await request(server)
        .get('/api/v1/asset-categories?sort=name&order=desc&lang=ar')
        .set('Cookie', cookie)
        .expect(200);
      expect(
        (descending.body as CategoryListBody).items.map((item) => item.id),
      ).toEqual(
        arAsc
          .slice()
          .reverse()
          .slice(0, 10)
          .map((category) => category.id),
      );
    });

    it('returns per-category assetCount including soft-deleted assets across list, options, and mutations', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();
      const used = await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
        createdAt: new Date('2026-12-15T08:00:00.000Z'),
      });
      const unused = await insertCategory({
        id: CATEGORY_2_ID,
        nameAr: 'غير مستخدم',
        nameEn: 'Unused',
        createdAt: new Date('2026-12-16T08:00:00.000Z'),
      });
      await seedAsset({
        name: 'Active pole 1',
        categoryId: used.id,
        createdBy: ADMIN_ID,
      });
      await seedAsset({
        name: 'Active pole 2',
        categoryId: used.id,
        createdBy: ADMIN_ID,
      });
      await seedAsset({
        name: 'Deleted pole',
        categoryId: used.id,
        createdBy: ADMIN_ID,
        deletedAt: new Date('2026-12-16T10:00:00.000Z'),
      });

      const list = await request(server)
        .get('/api/v1/asset-categories?sort=created_at&order=asc')
        .set('Cookie', cookie)
        .expect(200);
      const listItems = (list.body as CategoryListBody).items;
      expect(
        listItems.map((item) => ({ id: item.id, assetCount: item.assetCount })),
      ).toEqual([
        { id: used.id, assetCount: 3 },
        { id: unused.id, assetCount: 0 },
      ]);

      const options = await request(server)
        .get('/api/v1/asset-categories/options')
        .set('Cookie', cookie)
        .expect(200);
      expect(
        (options.body as CategoryOptionsBody).items.map((item) => ({
          id: item.id,
          assetCount: item.assetCount,
        })),
      ).toEqual([
        { id: used.id, assetCount: 3 },
        { id: unused.id, assetCount: 0 },
      ]);

      const updated = await request(server)
        .patch(`/api/v1/asset-categories/${used.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ description: 'Still in use' })
        .expect(200);
      expect((updated.body as CategoryBody).assetCount).toBe(3);

      const created = await request(server)
        .post('/api/v1/asset-categories')
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .send({ nameAr: 'تصنيف جديد', nameEn: 'New category' })
        .expect(201);
      expect((created.body as CategoryBody).assetCount).toBe(0);
    });

    it('rejects invalid query parameters with field codes', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const server = app.getHttpServer();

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
          .get(`/api/v1/asset-categories?${invalidQuery.query}`)
          .set('Cookie', cookie)
          .expect(400);
        expectValidationDetail(
          response.body as ErrorEnvelope,
          invalidQuery.field,
          invalidQuery.code,
        );
      }
    });
  });

  describe('GET /api/v1/asset-categories/options', () => {
    it('returns every category unpaginated in deterministic created_at ASC, id ASC order for both roles and via the exported service method', async () => {
      await seedDefaultAdmin();
      await seedViewer();
      const categories = await seedTwentyFiveCategories();
      const sameTimeLow = await insertCategory({
        id: '0192f0c4-0000-7000-8000-000000000501',
        nameAr: 'متزامن أول',
        nameEn: 'Tied first',
        createdAt: BASE_TIME,
        updatedAt: BASE_TIME,
      });
      const sameTimeHigh = await insertCategory({
        id: '0192f0c4-0000-7000-8000-000000000502',
        nameAr: 'متزامن ثاني',
        nameEn: 'Tied second',
        createdAt: BASE_TIME,
        updatedAt: BASE_TIME,
      });
      const expected = [sameTimeLow, sameTimeHigh, ...categories]
        .slice()
        .sort((left, right) => {
          const timeDiff = left.createdAt.getTime() - right.createdAt.getTime();
          if (timeDiff !== 0) {
            return timeDiff;
          }
          return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
        })
        .map((category) => category.id);

      const adminCookie = await signIn('admin.user');
      const viewerCookie = await signIn('viewer.one');
      const server = app.getHttpServer();

      for (const cookie of [adminCookie, viewerCookie]) {
        const response = await request(server)
          .get('/api/v1/asset-categories/options')
          .set('Cookie', cookie)
          .expect(200);
        const body = response.body as CategoryOptionsBody;
        expect(Object.keys(body).sort()).toEqual(['items']);
        expect(body.items).toHaveLength(27);
        expect(body.items.map((item) => item.id)).toEqual(expected);
        for (const item of body.items) {
          expectCategoryShape(item);
        }
      }

      const categoriesService = app.get(CategoriesService);
      const all = await categoriesService.listAllCategories();
      expect(all.map((category) => category.id)).toEqual(expected);
      await expect(categoriesService.listOptions()).resolves.toEqual({
        items: all,
      });
    });
  });

  describe('DELETE /api/v1/asset-categories/:id', () => {
    it('deletes an unused category with 204, removes it from list and options, and logs a security event', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const kept = await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
        createdAt: OLD_TIME,
      });
      const removed = await insertCategory({
        id: CATEGORY_2_ID,
        nameAr: 'قابل للحذف',
        nameEn: 'Deletable',
        createdAt: BASE_TIME,
      });
      const server = app.getHttpServer();

      const response = await request(server)
        .delete(`/api/v1/asset-categories/${removed.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(204);
      expect(response.text).toBe('');

      expect(await findCategoryRow(removed.id)).toBeNull();
      expect(await countCategories()).toBe(1);

      const list = await request(server)
        .get('/api/v1/asset-categories')
        .set('Cookie', cookie)
        .expect(200);
      expect(
        (list.body as CategoryListBody).items.map((item) => item.id),
      ).toEqual([kept.id]);

      const options = await request(server)
        .get('/api/v1/asset-categories/options')
        .set('Cookie', cookie)
        .expect(200);
      expect(
        (options.body as CategoryOptionsBody).items.map((item) => item.id),
      ).toEqual([kept.id]);

      const requestId = String(response.headers['x-request-id']);
      const event = readLogLines(logDir).find(
        (line) =>
          line.requestId === requestId && line.event === 'category_deleted',
      );
      expect(event).toMatchObject({
        category: 'security',
        actorId: ADMIN_ID,
        actorRole: 'system_admin',
        targetCategoryId: removed.id,
        action: 'delete_category',
        statusCode: 204,
        method: 'DELETE',
      });
    });

    it('blocks deletion with 409 CATEGORY_IN_USE while an active asset references the category and succeeds after the asset is removed', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const category = await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
        createdAt: OLD_TIME,
      });
      const assetId = await seedAsset({
        name: 'Light pole 1',
        categoryId: category.id,
        createdBy: ADMIN_ID,
      });
      const server = app.getHttpServer();

      const blocked = await request(server)
        .delete(`/api/v1/asset-categories/${category.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(409);
      expect(blocked.body).toEqual(CATEGORY_IN_USE_BODY);
      expect(await findCategoryRow(category.id)).not.toBeNull();
      expect(await countCategories()).toBe(1);
      const assets = await dataSource.query<Array<{ id: string }>>(
        `SELECT id FROM assets WHERE id = $1`,
        [assetId],
      );
      expect(assets).toHaveLength(1);

      await dataSource.query(`DELETE FROM assets WHERE id = $1`, [assetId]);
      await request(server)
        .delete(`/api/v1/asset-categories/${category.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(204);
      expect(await findCategoryRow(category.id)).toBeNull();
    });

    it('blocks deletion with 409 CATEGORY_IN_USE when only soft-deleted assets reference the category', async () => {
      await seedDefaultAdmin();
      const cookie = await signIn();
      const category = await insertCategory({
        id: CATEGORY_1_ID,
        nameAr: ARABIC_NAME,
        nameEn: ENGLISH_NAME,
        createdAt: OLD_TIME,
      });
      await seedAsset({
        name: 'Deleted light pole',
        categoryId: category.id,
        createdBy: ADMIN_ID,
        deletedAt: new Date('2026-12-16T10:00:00.000Z'),
      });
      const before = await findCategoryRow(category.id);
      const server = app.getHttpServer();

      const blocked = await request(server)
        .delete(`/api/v1/asset-categories/${category.id}`)
        .set('Origin', ORIGIN)
        .set('Cookie', cookie)
        .expect(409);
      expect(blocked.body).toEqual(CATEGORY_IN_USE_BODY);

      expect(await findCategoryRow(category.id)).toEqual(before);
      expect(await countCategories()).toBe(1);
      const options = await request(server)
        .get('/api/v1/asset-categories/options')
        .set('Cookie', cookie)
        .expect(200);
      expect(
        (options.body as CategoryOptionsBody).items.map((item) => item.id),
      ).toContain(category.id);
    });
  });
});
