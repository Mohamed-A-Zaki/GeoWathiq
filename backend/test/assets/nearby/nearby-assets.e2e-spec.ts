import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../../src/app.module';
import { configureApp } from '../../../src/main';
import { PasswordHasher } from '../../../src/modules/auth/password-hasher.service';
import { SignInThrottle } from '../../../src/modules/auth/sign-in-throttle';
import { NEARBY_ASSETS_SQL } from '../../../src/modules/assets/data-access/proximity/nearby-assets.query';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../../database/helpers/test-database';
import { prepareFreshMigratedDatabase } from '../helpers/assets-test-database';

const ORIGIN = 'http://localhost:5173';
const PASSWORD = 'CorrectHorse1';
const OLD_TIME = new Date(Date.now() - 24 * 60 * 60 * 1000);

const ADMIN_ID = '0192f0c4-0000-7000-8000-000000000211';
const VIEWER_ID = '0192f0c4-0000-7000-8000-000000000212';
const CATEGORY_1_ID = '0192f0c4-0000-7000-8000-000000000311';
const CATEGORY_2_ID = '0192f0c4-0000-7000-8000-000000000312';
const MISSING_ID = '0192f0c4-0000-7000-8000-000000000919';

const RIYADH = { latitude: 24.7136, longitude: 46.6753 };
const CAIRO = { latitude: 30.0444, longitude: 31.2357 };

const ARABIC_CATEGORY_NAME = 'أعمدة الإنارة';
const ENGLISH_CATEGORY_NAME = 'Light poles';
const ARABIC_CATEGORY_NAME_2 = 'الأشجار';
const ENGLISH_CATEGORY_NAME_2 = 'Trees';

const UNAUTHORIZED_BODY = {
  error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
};

const NOT_AUTHORIZED_BODY = {
  error: { code: 'NOT_AUTHORIZED', message: 'Not authorized' },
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

interface NearbyItem {
  id: string;
  assetNumber: string;
  name: string;
  distanceMeters: number;
}

interface NearbyResponseBody {
  items: NearbyItem[];
}

interface Coordinate {
  latitude: number;
  longitude: number;
}

interface SeedAssetInput {
  id?: string;
  assetNumber?: string;
  name?: string;
  categoryId: string;
  latitude: number;
  longitude: number;
  deletedAt?: Date | null;
}

function headerValues(response: { headers: unknown }, name: string): string[] {
  const headers = response.headers as Record<string, unknown>;
  const raw = headers[name];
  if (Array.isArray(raw)) {
    return (raw as unknown[]).filter(
      (entry): entry is string => typeof entry === 'string',
    );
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

function nearbyUrl(query: Record<string, string | number>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    params.set(key, String(value));
  }
  const encoded = params.toString();
  return encoded.length > 0
    ? `/api/v1/assets/nearby?${encoded}`
    : '/api/v1/assets/nearby';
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

function expectNearbyItemShape(item: NearbyItem): void {
  expect(Object.keys(item).sort()).toEqual([
    'assetNumber',
    'distanceMeters',
    'id',
    'name',
  ]);
  expect(typeof item.id).toBe('string');
  expect(typeof item.assetNumber).toBe('string');
  expect(typeof item.name).toBe('string');
  expect(typeof item.distanceMeters).toBe('number');
}

describe('Nearby assets backend (e2e)', () => {
  jest.setTimeout(120000);

  let app: INestApplication<App>;
  let dataSource: DataSource;
  let passwordHash: string;
  let testRootDir: string;
  let seedAssetSequence = 0;

  function nextSeedAssetId(): string {
    seedAssetSequence += 1;
    return `0192f0c4-0000-7000-8000-${String(8200 + seedAssetSequence).padStart(12, '0')}`;
  }

  async function seedAccount(input: {
    id: string;
    name: string;
    username: string;
    role: 'system_admin' | 'viewer';
  }): Promise<void> {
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
    return seedAccount({
      id: ADMIN_ID,
      name: 'System Admin',
      username: 'admin.user',
      role: 'system_admin',
    });
  }

  function seedViewer(): Promise<void> {
    return seedAccount({
      id: VIEWER_ID,
      name: 'Field Viewer',
      username: 'viewer.one',
      role: 'viewer',
    });
  }

  async function seedCategory(input: {
    id: string;
    nameAr: string;
    nameEn: string;
  }): Promise<void> {
    await dataSource.query(
      `INSERT INTO asset_categories (id, name_ar, name_en, description, created_at, updated_at)
       VALUES ($1, $2, $3, NULL, $4, $4)`,
      [input.id, input.nameAr, input.nameEn, OLD_TIME],
    );
  }

  async function seedAsset(input: SeedAssetInput): Promise<{ id: string }> {
    const id = input.id ?? nextSeedAssetId();
    const name = input.name ?? 'Field asset';
    if (input.assetNumber !== undefined) {
      await dataSource.query(
        `INSERT INTO assets (
           "id", "asset_number", "name", "name_search", "category_id",
           "location", "created_by_user_id", "created_at", "updated_at",
           "deleted_at"
         )
         VALUES (
           $1, $2, $3, $4, $5,
           ST_SetSRID(ST_MakePoint($6, $7), 4326)::geography,
           $8, $9, $9, $10
         )`,
        [
          id,
          input.assetNumber,
          name,
          name.toLowerCase(),
          input.categoryId,
          input.longitude,
          input.latitude,
          ADMIN_ID,
          OLD_TIME,
          input.deletedAt ?? null,
        ],
      );
    } else {
      await dataSource.query(
        `INSERT INTO assets (
           "id", "name", "name_search", "category_id", "location",
           "created_by_user_id", "created_at", "updated_at", "deleted_at"
         )
         VALUES (
           $1, $2, $3, $4,
           ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography,
           $7, $8, $8, $9
         )`,
        [
          id,
          name,
          name.toLowerCase(),
          input.categoryId,
          input.longitude,
          input.latitude,
          ADMIN_ID,
          OLD_TIME,
          input.deletedAt ?? null,
        ],
      );
    }

    return { id };
  }

  async function pointAtDistance(
    center: Coordinate,
    distanceMeters: number,
  ): Promise<Coordinate> {
    const rows = await dataSource.query<
      Array<{ latitude: number | string; longitude: number | string }>
    >(
      `SELECT
         ST_Y(ST_Project(
           ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
           $3::double precision,
           0::double precision
         )::geometry) AS "latitude",
         ST_X(ST_Project(
           ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
           $3::double precision,
           0::double precision
         )::geometry) AS "longitude"`,
      [center.longitude, center.latitude, distanceMeters],
    );
    const row = rows[0];
    if (!row) {
      throw new Error('ST_Project returned no point');
    }
    return {
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
    };
  }

  async function signIn(username: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('Origin', ORIGIN)
      .send({ username, password: PASSWORD })
      .expect(200);
    return sessionCookie(response);
  }

  beforeAll(async () => {
    const testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);
    await prepareFreshMigratedDatabase(testDatabaseUrl);
    process.env.DATABASE_URL = testDatabaseUrl;

    testRootDir = mkdtempSync(join(tmpdir(), 'geowathiq-nearby-test-'));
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

  it('lists same-category assets at 0, 9.99, and 10.0 metres, excludes 10.01 metres, and orders by distance then asset number', async () => {
    await seedDefaultAdmin();
    await seedCategory({
      id: CATEGORY_1_ID,
      nameAr: ARABIC_CATEGORY_NAME,
      nameEn: ENGLISH_CATEGORY_NAME,
    });
    await seedCategory({
      id: CATEGORY_2_ID,
      nameAr: ARABIC_CATEGORY_NAME_2,
      nameEn: ENGLISH_CATEGORY_NAME_2,
    });
    const cookie = await signIn('admin.user');

    const at999 = await pointAtDistance(RIYADH, 9.99);
    // ST_Project at 10.0 can land a few floating-point ulps beyond the
    // spheroid distance used by ST_DWithin, so the boundary asset is placed
    // within 1e-9 m of 10.0 m (still 10.0 m at 6 decimal places).
    const at10 = await pointAtDistance(RIYADH, 10 - 1e-9);
    const at1001 = await pointAtDistance(RIYADH, 10.01);

    const zeroLate = await seedAsset({
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-000004',
      name: 'Zero late',
      latitude: RIYADH.latitude,
      longitude: RIYADH.longitude,
    });
    const zeroEarly = await seedAsset({
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-000001',
      name: 'Zero early',
      latitude: RIYADH.latitude,
      longitude: RIYADH.longitude,
    });
    const near = await seedAsset({
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-000002',
      name: 'At 9.99 m',
      latitude: at999.latitude,
      longitude: at999.longitude,
    });
    const boundary = await seedAsset({
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-000003',
      name: 'At 10.0 m',
      latitude: at10.latitude,
      longitude: at10.longitude,
    });
    const beyond = await seedAsset({
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-000005',
      name: 'At 10.01 m',
      latitude: at1001.latitude,
      longitude: at1001.longitude,
    });
    await seedAsset({
      categoryId: CATEGORY_2_ID,
      assetNumber: 'AST-000006',
      name: 'Different category at 0 m',
      latitude: RIYADH.latitude,
      longitude: RIYADH.longitude,
    });

    const response = await request(app.getHttpServer())
      .get(
        nearbyUrl({
          latitude: RIYADH.latitude,
          longitude: RIYADH.longitude,
          categoryId: CATEGORY_1_ID,
        }),
      )
      .set('Cookie', cookie)
      .expect(200);

    const body = response.body as NearbyResponseBody;
    expect(Object.keys(body)).toEqual(['items']);
    expect(body.items.map((item) => item.id)).toEqual([
      zeroEarly.id,
      zeroLate.id,
      near.id,
      boundary.id,
    ]);
    expect(body.items.map((item) => item.assetNumber)).toEqual([
      'AST-000001',
      'AST-000004',
      'AST-000002',
      'AST-000003',
    ]);
    expect(body.items.map((item) => item.name)).toEqual([
      'Zero early',
      'Zero late',
      'At 9.99 m',
      'At 10.0 m',
    ]);
    for (const item of body.items) {
      expectNearbyItemShape(item);
    }
    expect(body.items[0].distanceMeters).toBeCloseTo(0, 9);
    expect(body.items[1].distanceMeters).toBeCloseTo(0, 9);
    expect(body.items[2].distanceMeters).toBeCloseTo(9.99, 6);
    expect(body.items[3].distanceMeters).toBeLessThanOrEqual(10);
    expect(body.items[3].distanceMeters).toBeCloseTo(10, 6);
    expect(body.items.map((item) => item.id)).not.toContain(beyond.id);
    expect(JSON.stringify(body)).not.toMatch(
      /deletedAt|location|categoryId|nameSearch/,
    );
  });

  it('excludes different-category and soft-deleted assets, and excludes only excludeAssetId while returning other matches', async () => {
    await seedDefaultAdmin();
    await seedCategory({
      id: CATEGORY_1_ID,
      nameAr: ARABIC_CATEGORY_NAME,
      nameEn: ENGLISH_CATEGORY_NAME,
    });
    await seedCategory({
      id: CATEGORY_2_ID,
      nameAr: ARABIC_CATEGORY_NAME_2,
      nameEn: ENGLISH_CATEGORY_NAME_2,
    });
    const cookie = await signIn('admin.user');

    const keepPoint = await pointAtDistance(RIYADH, 4);
    const otherPoint = await pointAtDistance(RIYADH, 6);
    const foreignPoint = await pointAtDistance(RIYADH, 1);
    const deletedPoint = await pointAtDistance(RIYADH, 2);

    const keep = await seedAsset({
      categoryId: CATEGORY_1_ID,
      name: 'Keep me',
      latitude: keepPoint.latitude,
      longitude: keepPoint.longitude,
    });
    const excluded = await seedAsset({
      categoryId: CATEGORY_1_ID,
      name: 'Asset being edited',
      latitude: otherPoint.latitude,
      longitude: otherPoint.longitude,
    });
    const otherCategory = await seedAsset({
      categoryId: CATEGORY_2_ID,
      name: 'Different category',
      latitude: foreignPoint.latitude,
      longitude: foreignPoint.longitude,
    });
    const softDeleted = await seedAsset({
      categoryId: CATEGORY_1_ID,
      name: 'Soft deleted',
      latitude: deletedPoint.latitude,
      longitude: deletedPoint.longitude,
      deletedAt: new Date('2026-12-17T09:00:00.000Z'),
    });

    const excludedResponse = await request(app.getHttpServer())
      .get(
        nearbyUrl({
          latitude: RIYADH.latitude,
          longitude: RIYADH.longitude,
          categoryId: CATEGORY_1_ID,
          excludeAssetId: excluded.id,
        }),
      )
      .set('Cookie', cookie)
      .expect(200);

    const excludedBody = excludedResponse.body as NearbyResponseBody;
    expect(excludedBody.items.map((item) => item.id)).toEqual([keep.id]);
    for (const item of excludedBody.items) {
      expectNearbyItemShape(item);
    }

    const unfilteredResponse = await request(app.getHttpServer())
      .get(
        nearbyUrl({
          latitude: RIYADH.latitude,
          longitude: RIYADH.longitude,
          categoryId: CATEGORY_1_ID,
        }),
      )
      .set('Cookie', cookie)
      .expect(200);

    const unfilteredBody = unfilteredResponse.body as NearbyResponseBody;
    expect(unfilteredBody.items.map((item) => item.id)).toEqual([
      keep.id,
      excluded.id,
    ]);
    expect(unfilteredBody.items[0].distanceMeters).toBeCloseTo(4, 6);
    expect(unfilteredBody.items[1].distanceMeters).toBeCloseTo(6, 6);
    expect(unfilteredBody.items.map((item) => item.id)).not.toContain(
      otherCategory.id,
    );
    expect(unfilteredBody.items.map((item) => item.id)).not.toContain(
      softDeleted.id,
    );
  });

  it('rejects missing, malformed, outside-KSA, and unknown query parameters with 400 validation details', async () => {
    await seedDefaultAdmin();
    await seedCategory({
      id: CATEGORY_1_ID,
      nameAr: ARABIC_CATEGORY_NAME,
      nameEn: ENGLISH_CATEGORY_NAME,
    });
    const cookie = await signIn('admin.user');
    const server = app.getHttpServer();
    const validQuery = {
      latitude: RIYADH.latitude,
      longitude: RIYADH.longitude,
      categoryId: CATEGORY_1_ID,
    };

    async function expectBadRequest(
      query: Record<string, string | number>,
      field: string,
      code: string,
    ): Promise<void> {
      const response = await request(server)
        .get(nearbyUrl(query))
        .set('Cookie', cookie)
        .expect(400);
      expectValidationDetail(response.body as ErrorEnvelope, field, code);
    }

    await expectBadRequest(
      {
        longitude: RIYADH.longitude,
        categoryId: CATEGORY_1_ID,
      },
      'latitude',
      'LATITUDE_REQUIRED',
    );
    await expectBadRequest(
      {
        latitude: RIYADH.latitude,
        categoryId: CATEGORY_1_ID,
      },
      'longitude',
      'LONGITUDE_REQUIRED',
    );
    await expectBadRequest(
      {
        latitude: RIYADH.latitude,
        longitude: RIYADH.longitude,
      },
      'categoryId',
      'CATEGORY_ID_INVALID',
    );
    await expectBadRequest(
      { ...validQuery, latitude: 'abc' },
      'latitude',
      'LATITUDE_INVALID',
    );
    await expectBadRequest(
      { ...validQuery, longitude: '1e999' },
      'longitude',
      'LONGITUDE_INVALID',
    );
    await expectBadRequest(
      { ...validQuery, latitude: '' },
      'latitude',
      'LATITUDE_INVALID',
    );
    await expectBadRequest(
      {
        ...validQuery,
        latitude: CAIRO.latitude,
        longitude: CAIRO.longitude,
      },
      'latitude',
      'LOCATION_OUTSIDE_KSA',
    );
    await expectBadRequest(
      { ...validQuery, categoryId: 'not-a-uuid' },
      'categoryId',
      'CATEGORY_ID_INVALID',
    );
    await expectBadRequest(
      { ...validQuery, excludeAssetId: 'not-a-uuid' },
      'excludeAssetId',
      'EXCLUDE_ASSET_ID_INVALID',
    );
    await expectBadRequest(
      { ...validQuery, radius: '50' },
      'radius',
      'UNKNOWN_FIELD',
    );

    const repeated = await request(server)
      .get(
        `/api/v1/assets/nearby?latitude=${RIYADH.latitude}&latitude=${RIYADH.latitude + 0.001}&longitude=${RIYADH.longitude}&categoryId=${CATEGORY_1_ID}`,
      )
      .set('Cookie', cookie)
      .expect(400);
    expectValidationDetail(
      repeated.body as ErrorEnvelope,
      'latitude',
      'LATITUDE_INVALID',
    );
  });

  it('returns 401 without a session and 403 for a Viewer, while allowing System Admin', async () => {
    await seedDefaultAdmin();
    await seedViewer();
    await seedCategory({
      id: CATEGORY_1_ID,
      nameAr: ARABIC_CATEGORY_NAME,
      nameEn: ENGLISH_CATEGORY_NAME,
    });
    const server = app.getHttpServer();
    const url = nearbyUrl({
      latitude: RIYADH.latitude,
      longitude: RIYADH.longitude,
      categoryId: CATEGORY_1_ID,
    });

    const unauthenticated = await request(server).get(url).expect(401);
    expect(unauthenticated.body).toEqual(UNAUTHORIZED_BODY);

    const viewerCookie = await signIn('viewer.one');
    const forbidden = await request(server)
      .get(url)
      .set('Cookie', viewerCookie)
      .expect(403);
    expect(forbidden.body).toEqual(NOT_AUTHORIZED_BODY);

    const adminCookie = await signIn('admin.user');
    const allowed = await request(server)
      .get(url)
      .set('Cookie', adminCookie)
      .expect(200);
    expect(allowed.body).toEqual({ items: [] });
  });

  it('binds all client inputs as parameters and documents the endpoint in OpenAPI', async () => {
    await seedDefaultAdmin();
    await seedCategory({
      id: CATEGORY_1_ID,
      nameAr: ARABIC_CATEGORY_NAME,
      nameEn: ENGLISH_CATEGORY_NAME,
    });
    await seedAsset({
      categoryId: CATEGORY_1_ID,
      latitude: RIYADH.latitude,
      longitude: RIYADH.longitude,
    });
    const cookie = await signIn('admin.user');

    const originalQuery = dataSource.query.bind(dataSource);
    const spy = jest
      .spyOn(dataSource, 'query')
      .mockImplementation((async (sql: string, parameters?: unknown[]) =>
        originalQuery(sql, parameters)) as DataSource['query']);

    try {
      await request(app.getHttpServer())
        .get(
          nearbyUrl({
            latitude: RIYADH.latitude,
            longitude: RIYADH.longitude,
            categoryId: CATEGORY_1_ID,
            excludeAssetId: MISSING_ID,
          }),
        )
        .set('Cookie', cookie)
        .expect(200);

      const call = spy.mock.calls.find(
        ([sql]) => typeof sql === 'string' && sql.includes('ST_DWithin'),
      );
      expect(call).toBeDefined();
      const sql = String(call?.[0]);
      expect(call?.[1]).toEqual([
        RIYADH.latitude,
        RIYADH.longitude,
        CATEGORY_1_ID,
        MISSING_ID,
      ]);
      expect(sql).toContain('ST_DWithin(');
      expect(sql).toContain(
        'ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography',
      );
      expect(sql).toContain('"deleted_at" IS NULL');
      expect(sql).toContain('"category_id" = $3');
      expect(sql).toContain('"id" <> $4');
      expect(sql).toContain(
        'ORDER BY "distanceMeters" ASC, "asset_number" ASC',
      );
      expect(sql).toMatch(/ST_DWithin\([\s\S]*,\s*10\s*\)/);
      expect(sql).not.toContain(String(RIYADH.latitude));
      expect(sql).not.toContain(String(RIYADH.longitude));
      expect(sql).not.toContain(CATEGORY_1_ID);
      expect(sql).not.toContain(MISSING_ID);

      spy.mockClear();
      await request(app.getHttpServer())
        .get(
          nearbyUrl({
            latitude: RIYADH.latitude,
            longitude: RIYADH.longitude,
            categoryId: CATEGORY_1_ID,
          }),
        )
        .set('Cookie', cookie)
        .expect(200);
      const optionalCall = spy.mock.calls.find(
        ([candidate]) =>
          typeof candidate === 'string' && candidate.includes('ST_DWithin'),
      );
      expect(optionalCall?.[1]).toEqual([
        RIYADH.latitude,
        RIYADH.longitude,
        CATEGORY_1_ID,
        null,
      ]);
    } finally {
      spy.mockRestore();
    }

    const docsResponse = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);
    const document = docsResponse.body as {
      paths: Record<string, Record<string, unknown>>;
      components?: { schemas?: Record<string, unknown> };
    };
    const nearbyPath = Object.keys(document.paths).find((path) =>
      path.endsWith('/assets/nearby'),
    );
    expect(nearbyPath).toBeDefined();
    const operation = document.paths[nearbyPath as string].get as {
      parameters?: Array<{ name?: string; required?: boolean }>;
      responses?: Record<string, unknown>;
    };
    expect(operation).toBeDefined();
    const parameters = operation.parameters ?? [];
    expect(parameters.map((parameter) => parameter.name).sort()).toEqual([
      'categoryId',
      'excludeAssetId',
      'latitude',
      'longitude',
    ]);
    expect(
      parameters
        .filter((parameter) => parameter.required)
        .map((parameter) => parameter.name)
        .sort(),
    ).toEqual(['categoryId', 'latitude', 'longitude']);
    expect(operation.responses).toHaveProperty('200');
    expect(operation.responses).toHaveProperty('400');
    expect(operation.responses).toHaveProperty('401');
    expect(operation.responses).toHaveProperty('403');
    const schemas = document.components?.schemas ?? {};
    expect(schemas).toHaveProperty('NearbyAssetsResponseDto');
    expect(schemas).toHaveProperty('NearbyAssetDto');
  });

  it('uses the partial GiST location index for the nearby query plan', async () => {
    await seedDefaultAdmin();
    await seedCategory({
      id: CATEGORY_1_ID,
      nameAr: ARABIC_CATEGORY_NAME,
      nameEn: ENGLISH_CATEGORY_NAME,
    });

    await dataSource.query(
      `INSERT INTO "assets" (
         "id", "name", "name_search", "category_id", "location",
         "created_by_user_id"
       )
       SELECT
         gen_random_uuid(),
         'Grid asset ' || i,
         'grid asset ' || i,
         $1,
         ST_SetSRID(
           ST_MakePoint($2 + (i % 25) * 0.05, $3 + floor(i / 25) * 0.05),
           4326
         )::geography,
         $4
       FROM generate_series(1, 500) AS i`,
      [CATEGORY_1_ID, 46.0, 24.0, ADMIN_ID],
    );
    await dataSource.query('ANALYZE "assets"');

    const runner = dataSource.createQueryRunner();
    await runner.connect();
    let plan = '';
    try {
      await runner.startTransaction();
      await runner.query('SET LOCAL enable_seqscan = off');
      await runner.query(
        `PREPARE nearby_explain (double precision, double precision, uuid, uuid) AS ${NEARBY_ASSETS_SQL}`,
      );
      const rows: unknown = await runner.query(
        `EXPLAIN (FORMAT JSON) EXECUTE nearby_explain(${RIYADH.latitude}, ${RIYADH.longitude}, '${CATEGORY_1_ID}', NULL)`,
      );
      plan = JSON.stringify(rows);
    } finally {
      await runner.rollbackTransaction().catch(() => undefined);
      await runner.release();
    }

    expect(plan).toContain('gix_assets_location');
  });
});
