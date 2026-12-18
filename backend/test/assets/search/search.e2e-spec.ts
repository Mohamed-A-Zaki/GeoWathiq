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
import { normalizeAssetNameForSearch } from '../../../src/modules/assets/asset-name-normalizer';
import {
  buildAssetCountSql,
  buildAssetListSql,
} from '../../../src/modules/assets/data-access/search/asset-search.query';
import { AssetStatus } from '../../../src/modules/assets/entities/asset.entity';
import { PasswordHasher } from '../../../src/modules/auth/password-hasher.service';
import { SignInThrottle } from '../../../src/modules/auth/sign-in-throttle';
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

const RIYADH = { latitude: 24.7136, longitude: 46.6753 };

const UNAUTHORIZED_BODY = {
  error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
};

type AssetStatusValue = 'good' | 'needs_maintenance' | 'out_of_service';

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

interface AssetItem {
  id: string;
  assetNumber: string;
  name: string;
  category: { id: string; nameAr: string; nameEn: string };
  status: AssetStatusValue;
  location: { latitude: number; longitude: number };
  photoUrl: string | null;
  notes: string | null;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

interface ListMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

interface ListResponseBody {
  items: AssetItem[];
  meta: ListMeta;
}

interface MapItem {
  id: string;
  assetNumber: string;
  name: string;
  status: AssetStatusValue;
  categoryId: string;
  latitude: number;
  longitude: number;
}

interface MapResponseBody {
  items: MapItem[];
}

interface SeedAssetInput {
  id?: string;
  assetNumber?: string;
  name: string;
  categoryId: string;
  status?: AssetStatusValue;
  latitude?: number;
  longitude?: number;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
  photoPath?: string | null;
  notes?: string | null;
  createdByUserId?: string;
}

type QueryValue = string | number | undefined;
type QueryRecord = Record<string, QueryValue>;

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

function toQueryString(query: QueryRecord): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      params.set(key, String(value));
    }
  }
  const encoded = params.toString();
  return encoded.length > 0 ? `?${encoded}` : '';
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

function expectAssetItemShape(item: AssetItem): void {
  expect(Object.keys(item).sort()).toEqual([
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
  ]);
  expect(Object.keys(item.category).sort()).toEqual(['id', 'nameAr', 'nameEn']);
  expect(Object.keys(item.location).sort()).toEqual(['latitude', 'longitude']);
  expect(typeof item.id).toBe('string');
  expect(typeof item.assetNumber).toBe('string');
  expect(typeof item.name).toBe('string');
  expect(typeof item.status).toBe('string');
  expect(typeof item.location.latitude).toBe('number');
  expect(typeof item.location.longitude).toBe('number');
  expect(typeof item.createdAt).toBe('string');
  expect(typeof item.updatedAt).toBe('string');
}

function expectMapItemShape(item: MapItem): void {
  expect(Object.keys(item).sort()).toEqual([
    'assetNumber',
    'categoryId',
    'id',
    'latitude',
    'longitude',
    'name',
    'status',
  ]);
  expect(typeof item.id).toBe('string');
  expect(typeof item.assetNumber).toBe('string');
  expect(typeof item.name).toBe('string');
  expect(typeof item.status).toBe('string');
  expect(typeof item.categoryId).toBe('string');
  expect(typeof item.latitude).toBe('number');
  expect(typeof item.longitude).toBe('number');
}

describe('Asset search, filters, sorting, and pagination backend (e2e)', () => {
  jest.setTimeout(120000);

  let app: INestApplication<App>;
  let dataSource: DataSource;
  let passwordHash: string;
  let testRootDir: string;
  let seedAssetSequence = 0;

  function nextAssetId(): string {
    seedAssetSequence += 1;
    return `0192f0c4-0000-7000-8000-${String(9000 + seedAssetSequence).padStart(12, '0')}`;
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
    const id = input.id ?? nextAssetId();
    const createdAt = input.createdAt ?? OLD_TIME;
    const updatedAt = input.updatedAt ?? createdAt;
    const latitude = input.latitude ?? RIYADH.latitude;
    const longitude = input.longitude ?? RIYADH.longitude;
    const status = input.status ?? 'good';
    const createdByUserId = input.createdByUserId ?? ADMIN_ID;
    const nameSearch = normalizeAssetNameForSearch(input.name);
    const params = [
      id,
      input.name,
      nameSearch,
      input.categoryId,
      status,
      longitude,
      latitude,
      input.photoPath ?? null,
      input.notes ?? null,
      createdByUserId,
      createdAt,
      updatedAt,
      input.deletedAt ?? null,
    ];

    if (input.assetNumber !== undefined) {
      await dataSource.query(
        `INSERT INTO assets (
           "id", "asset_number", "name", "name_search", "category_id", "status",
           "location", "photo_path", "notes", "created_by_user_id",
           "created_at", "updated_at", "deleted_at"
         )
         VALUES (
           $1, $14, $2, $3, $4, $5::asset_status,
           ST_SetSRID(ST_MakePoint($6, $7), 4326)::geography,
           $8, $9, $10, $11, $12, $13
         )`,
        [...params, input.assetNumber],
      );
    } else {
      await dataSource.query(
        `INSERT INTO assets (
           "id", "name", "name_search", "category_id", "status",
           "location", "photo_path", "notes", "created_by_user_id",
           "created_at", "updated_at", "deleted_at"
         )
         VALUES (
           $1, $2, $3, $4, $5::asset_status,
           ST_SetSRID(ST_MakePoint($6, $7), 4326)::geography,
           $8, $9, $10, $11, $12, $13
         )`,
        params,
      );
    }

    return { id };
  }

  async function signIn(username: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('Origin', ORIGIN)
      .send({ username, password: PASSWORD })
      .expect(200);
    return sessionCookie(response);
  }

  function getList(
    cookie: string | undefined,
    query: QueryRecord = {},
  ): request.Test {
    const req = request(app.getHttpServer()).get(
      `/api/v1/assets${toQueryString(query)}`,
    );
    if (cookie !== undefined) {
      req.set('Cookie', cookie);
    }
    return req;
  }

  function getMap(
    cookie: string | undefined,
    query: QueryRecord = {},
  ): request.Test {
    const req = request(app.getHttpServer()).get(
      `/api/v1/assets/map${toQueryString(query)}`,
    );
    if (cookie !== undefined) {
      req.set('Cookie', cookie);
    }
    return req;
  }

  beforeAll(async () => {
    const testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);
    await prepareFreshMigratedDatabase(testDatabaseUrl);
    process.env.DATABASE_URL = testDatabaseUrl;

    testRootDir = mkdtempSync(join(tmpdir(), 'geowathiq-search-test-'));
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

    await seedAccount({
      id: ADMIN_ID,
      name: 'System Admin',
      username: 'admin.user',
      role: 'system_admin',
    });
    await seedAccount({
      id: VIEWER_ID,
      name: 'Field Viewer',
      username: 'viewer.one',
      role: 'viewer',
    });
    await seedCategory({
      id: CATEGORY_1_ID,
      nameAr: 'أعمدة الإنارة',
      nameEn: 'Light poles',
    });
    await seedCategory({
      id: CATEGORY_2_ID,
      nameAr: 'الأشجار',
      nameEn: 'Trees',
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('matches Arabic normalization variants without changing stored or displayed names', async () => {
    const hamza = await seedAsset({
      name: 'أَحْمَد',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-100001',
      createdAt: new Date('2026-03-01T10:00:00.000Z'),
    });
    const taa = await seedAsset({
      name: 'فاطمة',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-100002',
    });
    const alefMaksura = await seedAsset({
      name: 'مصطفى',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-100003',
    });
    const waw = await seedAsset({
      name: 'مؤمن',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-100004',
    });
    const cookie = await signIn('admin.user');

    const hamzaList = await getList(cookie, { search: 'احمد' }).expect(200);
    const hamzaBody = hamzaList.body as ListResponseBody;
    expect(hamzaBody.items.map((item) => item.id)).toEqual([hamza.id]);
    expect(hamzaBody.items[0]?.name).toBe('أَحْمَد');

    const tashkeelList = await getList(cookie, {
      search: 'أَحْمَد',
    }).expect(200);
    expect((tashkeelList.body as ListResponseBody).items[0]?.name).toBe('أَحْمَد');

    const taaList = await getList(cookie, { search: 'فاطمه' }).expect(200);
    expect((taaList.body as ListResponseBody).items.map((i) => i.id)).toEqual([
      taa.id,
    ]);
    expect((taaList.body as ListResponseBody).items[0]?.name).toBe('فاطمة');

    const maksuraList = await getList(cookie, {
      search: 'مصطفي',
    }).expect(200);
    expect(
      (maksuraList.body as ListResponseBody).items.map((i) => i.id),
    ).toEqual([alefMaksura.id]);

    const wawList = await getList(cookie, { search: 'مومن' }).expect(200);
    expect((wawList.body as ListResponseBody).items.map((i) => i.id)).toEqual([
      waw.id,
    ]);
  });

  it('searches partial case-insensitive names and asset numbers, treats % and _ literally, and ignores notes and category names', async () => {
    const solar = await seedAsset({
      name: 'Solar Lamp',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-200001',
      notes: 'zebra note only',
      photoPath: 'photo-key.jpg',
    });
    const pump = await seedAsset({
      name: 'Water Pump',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-000123',
    });
    const percent = await seedAsset({
      name: '100% Pure',
      categoryId: CATEGORY_2_ID,
      assetNumber: 'AST-200003',
    });
    const underscore = await seedAsset({
      name: 'A_B Thing',
      categoryId: CATEGORY_2_ID,
      assetNumber: 'AST-200004',
    });
    const cookie = await signIn('admin.user');

    const byName = await getList(cookie, { search: '  sOlAr  ' }).expect(200);
    const byNameBody = byName.body as ListResponseBody;
    expect(byNameBody.items.map((item) => item.id)).toEqual([solar.id]);
    expectAssetItemShape(byNameBody.items[0]);
    expect(byNameBody.items[0]?.name).toBe('Solar Lamp');
    expect(byNameBody.items[0]?.photoUrl).toBe('/api/v1/photos/photo-key.jpg');
    expect(byNameBody.items[0]?.notes).toBe('zebra note only');
    expect(byNameBody.items[0]?.category).toEqual({
      id: CATEGORY_1_ID,
      nameAr: 'أعمدة الإنارة',
      nameEn: 'Light poles',
    });

    const byNumber = await getList(cookie, { search: 'ast-0' }).expect(200);
    expect((byNumber.body as ListResponseBody).items.map((i) => i.id)).toEqual([
      pump.id,
    ]);

    const byPercent = await getList(cookie, { search: '%' }).expect(200);
    expect((byPercent.body as ListResponseBody).items.map((i) => i.id)).toEqual(
      [percent.id],
    );

    const byUnderscore = await getList(cookie, { search: '_' }).expect(200);
    expect(
      (byUnderscore.body as ListResponseBody).items.map((i) => i.id),
    ).toEqual([underscore.id]);

    const byNote = await getList(cookie, { search: 'zebra' }).expect(200);
    expect((byNote.body as ListResponseBody).items).toEqual([]);

    const byCategory = await getList(cookie, { search: 'Light poles' }).expect(
      200,
    );
    expect((byCategory.body as ListResponseBody).items).toEqual([]);
  });

  it('combines search, category, status, and date filters with AND and excludes soft-deleted assets', async () => {
    const a = await seedAsset({
      name: 'Alpha one',
      categoryId: CATEGORY_1_ID,
      status: 'good',
      assetNumber: 'AST-210001',
      createdAt: new Date('2026-03-01T10:00:00.000Z'),
    });
    const b = await seedAsset({
      name: 'Alpha two',
      categoryId: CATEGORY_1_ID,
      status: 'needs_maintenance',
      assetNumber: 'AST-210002',
      createdAt: new Date('2026-03-02T10:00:00.000Z'),
    });
    const c = await seedAsset({
      name: 'Alpha three',
      categoryId: CATEGORY_2_ID,
      status: 'good',
      assetNumber: 'AST-210003',
      createdAt: new Date('2026-03-01T12:00:00.000Z'),
    });
    const d = await seedAsset({
      name: 'Beta four',
      categoryId: CATEGORY_1_ID,
      status: 'good',
      assetNumber: 'AST-210004',
      createdAt: new Date('2026-03-05T10:00:00.000Z'),
    });
    await seedAsset({
      name: 'Alpha deleted',
      categoryId: CATEGORY_1_ID,
      status: 'needs_maintenance',
      assetNumber: 'AST-210005',
      createdAt: new Date('2026-03-02T11:00:00.000Z'),
      deletedAt: new Date('2026-03-03T00:00:00.000Z'),
    });
    const cookie = await signIn('admin.user');

    const ids = async (query: QueryRecord): Promise<string[]> => {
      const response = await getList(cookie, query).expect(200);
      return (response.body as ListResponseBody).items.map((item) => item.id);
    };

    expect(await ids({ status: 'needs_maintenance' })).toEqual([b.id]);
    expect(await ids({ categoryId: CATEGORY_2_ID })).toEqual([c.id]);
    expect(await ids({ search: 'alpha' })).toEqual([b.id, c.id, a.id]);
    expect(await ids({ from: '2026-03-02', to: '2026-03-05' })).toEqual([
      d.id,
      b.id,
    ]);
    expect(
      await ids({
        search: 'alpha',
        categoryId: CATEGORY_1_ID,
        status: 'needs_maintenance',
        from: '2026-03-02',
        to: '2026-03-02',
      }),
    ).toEqual([b.id]);
    expect(
      await ids({
        search: 'alpha',
        categoryId: CATEGORY_1_ID,
        status: 'good',
        from: '2026-03-02',
      }),
    ).toEqual([]);

    const mapResponse = await getMap(cookie, { search: 'alpha' }).expect(200);
    expect(
      (mapResponse.body as MapResponseBody).items.map((i) => i.id).sort(),
    ).toEqual([a.id, b.id, c.id].sort());
  });

  it('uses inclusive Asia/Riyadh day bounds, supports one-sided ranges, and rejects invalid or inverted dates', async () => {
    const beforeDay = await seedAsset({
      name: 'Before Riyadh day',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-220001',
      createdAt: new Date('2026-02-28T20:59:59.999Z'),
    });
    const dayStart = await seedAsset({
      name: 'Riyadh day start',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-220002',
      createdAt: new Date('2026-02-28T21:00:00.000Z'),
    });
    const dayEnd = await seedAsset({
      name: 'Riyadh day end',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-220003',
      createdAt: new Date('2026-03-01T20:59:59.999Z'),
    });
    const nextDayStart = await seedAsset({
      name: 'Next Riyadh day start',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-220004',
      createdAt: new Date('2026-03-01T21:00:00.000Z'),
    });
    const cookie = await signIn('admin.user');

    const ids = async (query: QueryRecord): Promise<string[]> => {
      const response = await getList(cookie, {
        sort: 'asset_number',
        order: 'asc',
        ...query,
      }).expect(200);
      return (response.body as ListResponseBody).items.map((item) => item.id);
    };

    expect(await ids({ from: '2026-03-01', to: '2026-03-01' })).toEqual([
      dayStart.id,
      dayEnd.id,
    ]);
    expect(await ids({ to: '2026-03-01' })).toEqual([
      beforeDay.id,
      dayStart.id,
      dayEnd.id,
    ]);
    expect(await ids({ from: '2026-03-02' })).toEqual([nextDayStart.id]);
    expect(await ids({ from: '2026-03-01' })).toEqual([
      dayStart.id,
      dayEnd.id,
      nextDayStart.id,
    ]);
    expect(await ids({ from: '2026-02-28', to: '2026-02-28' })).toEqual([
      beforeDay.id,
    ]);

    const mapResponse = await getMap(cookie, {
      from: '2026-03-01',
      to: '2026-03-01',
    }).expect(200);
    expect(
      (mapResponse.body as MapResponseBody).items.map((i) => i.id),
    ).toEqual([dayStart.id, dayEnd.id]);

    const invalidFrom = await getList(cookie, {
      from: '2026-02-30',
    }).expect(400);
    expectValidationDetail(
      invalidFrom.body as ErrorEnvelope,
      'from',
      'DATE_INVALID',
    );

    const nonLeap = await getList(cookie, { from: '2025-02-29' }).expect(400);
    expectValidationDetail(
      nonLeap.body as ErrorEnvelope,
      'from',
      'DATE_INVALID',
    );

    const invalidTo = await getList(cookie, { to: '2026-13-01' }).expect(400);
    expectValidationDetail(
      invalidTo.body as ErrorEnvelope,
      'to',
      'DATE_INVALID',
    );

    const badFormat = await getList(cookie, { from: '2026-3-1' }).expect(400);
    expectValidationDetail(
      badFormat.body as ErrorEnvelope,
      'from',
      'DATE_INVALID',
    );

    const inverted = await getList(cookie, {
      from: '2026-03-02',
      to: '2026-03-01',
    }).expect(400);
    expectValidationDetail(
      inverted.body as ErrorEnvelope,
      'to',
      'DATE_RANGE_INVALID',
    );

    const invertedMap = await getMap(cookie, {
      from: '2026-03-02',
      to: '2026-03-01',
    }).expect(400);
    expectValidationDetail(
      invertedMap.body as ErrorEnvelope,
      'to',
      'DATE_RANGE_INVALID',
    );

    const leapDay = await getList(cookie, {
      from: '2024-02-29',
      to: '2024-02-29',
    }).expect(200);
    expect((leapDay.body as ListResponseBody).items).toEqual([]);
  });

  it('paginates fixed 10-row pages, clamps out-of-range pages, supports column sorts, and returns the zero-result shape', async () => {
    const idsByNumber: string[] = [];
    for (let index = 1; index <= 23; index += 1) {
      const suffix = String(index).padStart(2, '0');
      const created = await seedAsset({
        name: `Name ${suffix}`,
        categoryId: CATEGORY_1_ID,
        assetNumber: `AST-3000${suffix}`,
        createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, index)),
      });
      idsByNumber.push(created.id);
    }
    const newestFirst = [...idsByNumber].reverse();
    const cookie = await signIn('admin.user');

    const page1 = await getList(cookie, { page: 1 }).expect(200);
    const page1Body = page1.body as ListResponseBody;
    expect(page1Body.meta).toEqual({
      page: 1,
      pageSize: 10,
      total: 23,
      totalPages: 3,
    });
    expect(page1Body.items.map((item) => item.id)).toEqual(
      newestFirst.slice(0, 10),
    );
    expectAssetItemShape(page1Body.items[0]);

    const page2 = await getList(cookie, { page: 2 }).expect(200);
    expect(
      (page2.body as ListResponseBody).items.map((item) => item.id),
    ).toEqual(newestFirst.slice(10, 20));

    const page3 = await getList(cookie, { page: 3 }).expect(200);
    const page3Body = page3.body as ListResponseBody;
    expect(page3Body.meta).toEqual({
      page: 3,
      pageSize: 10,
      total: 23,
      totalPages: 3,
    });
    expect(page3Body.items.map((item) => item.id)).toEqual(
      newestFirst.slice(20),
    );

    const clamped = await getList(cookie, { page: 99 }).expect(200);
    const clampedBody = clamped.body as ListResponseBody;
    expect(clampedBody.meta.page).toBe(3);
    expect(clampedBody.items.map((item) => item.id)).toEqual(
      newestFirst.slice(20),
    );

    const sortedName = await getList(cookie, {
      sort: 'name',
      order: 'asc',
      page: 3,
    }).expect(200);
    expect(
      (sortedName.body as ListResponseBody).items.map((item) => item.name),
    ).toEqual(['Name 21', 'Name 22', 'Name 23']);

    const sortedNameClamped = await getList(cookie, {
      sort: 'name',
      order: 'asc',
      page: 99,
    }).expect(200);
    expect((sortedNameClamped.body as ListResponseBody).meta.page).toBe(3);

    const sortedNumberDesc = await getList(cookie, {
      sort: 'asset_number',
      order: 'desc',
    }).expect(200);
    expect(
      (sortedNumberDesc.body as ListResponseBody).items.map(
        (item) => item.assetNumber,
      ),
    ).toEqual(
      Array.from({ length: 10 }, (_value, offset) => `AST-3000${23 - offset}`),
    );

    const sortedCreatedAsc = await getList(cookie, {
      sort: 'created_at',
      order: 'asc',
    }).expect(200);
    expect(
      (sortedCreatedAsc.body as ListResponseBody).items.map((item) => item.id),
    ).toEqual(idsByNumber.slice(0, 10));

    const zero = await getList(cookie, {
      search: 'does-not-exist',
      page: 7,
    }).expect(200);
    expect(zero.body).toEqual({
      items: [],
      meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
    });
  });

  it('orders sort=relevance by exact, prefix, then partial name matches and ignores order', async () => {
    const exact = await seedAsset({
      name: 'Light pole 14',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-500014',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    const prefix = await seedAsset({
      name: 'Light pole 140',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-500140',
      createdAt: new Date('2026-02-01T00:00:00.000Z'),
    });
    const partial = await seedAsset({
      name: 'Old light pole 14',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-500999',
      createdAt: new Date('2026-03-01T00:00:00.000Z'),
    });
    const cookie = await signIn('admin.user');

    const defaultOrder = await getList(cookie, {
      search: 'Light pole 14',
    }).expect(200);
    expect(
      (defaultOrder.body as ListResponseBody).items.map((i) => i.id),
    ).toEqual([partial.id, prefix.id, exact.id]);

    const relevanceDesc = await getList(cookie, {
      search: 'Light pole 14',
      sort: 'relevance',
      order: 'desc',
    }).expect(200);
    expect(
      (relevanceDesc.body as ListResponseBody).items.map((i) => i.id),
    ).toEqual([exact.id, prefix.id, partial.id]);

    const relevanceAsc = await getList(cookie, {
      search: 'Light pole 14',
      sort: 'relevance',
      order: 'asc',
    }).expect(200);
    expect(
      (relevanceAsc.body as ListResponseBody).items.map((i) => i.id),
    ).toEqual([exact.id, prefix.id, partial.id]);
  });

  it('ranks exact complete asset-number matches before prefix and partial number matches case-insensitively', async () => {
    const exact = await seedAsset({
      name: 'Other one',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-777777',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    const prefix = await seedAsset({
      name: 'Other two',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-7777770',
      createdAt: new Date('2026-02-01T00:00:00.000Z'),
    });
    const partial = await seedAsset({
      name: 'Other three',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'OLD-AST-777777',
      createdAt: new Date('2026-03-01T00:00:00.000Z'),
    });
    const cookie = await signIn('admin.user');

    const response = await getList(cookie, {
      search: 'ast-777777',
      sort: 'relevance',
    }).expect(200);
    expect(
      (response.body as ListResponseBody).items.map((item) => item.id),
    ).toEqual([exact.id, prefix.id, partial.id]);
  });

  it('uses the best relevance tier across name and asset number with newest-first same-tier ties', async () => {
    const exactNumberPartialName = await seedAsset({
      name: 'Turbo pump',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'TURBO',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    const exactName = await seedAsset({
      name: 'Turbo',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-910002',
      createdAt: new Date('2026-02-01T00:00:00.000Z'),
    });
    const prefixNumberPartialName = await seedAsset({
      name: 'Super turbo',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'TURBO-9',
      createdAt: new Date('2026-03-01T00:00:00.000Z'),
    });
    const partialName = await seedAsset({
      name: 'My turbo thing',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-910004',
      createdAt: new Date('2026-04-01T00:00:00.000Z'),
    });
    const cookie = await signIn('admin.user');

    const response = await getList(cookie, {
      search: 'Turbo',
      sort: 'relevance',
    }).expect(200);
    expect(
      (response.body as ListResponseBody).items.map((item) => item.id),
    ).toEqual([
      exactName.id,
      exactNumberPartialName.id,
      prefixNumberPartialName.id,
      partialName.id,
    ]);
  });

  it('ranks Arabic-normalized exact matches in the exact relevance tier while keeping displayed names unchanged', async () => {
    const exact = await seedAsset({
      name: 'أَحْمَد',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-920001',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    const prefix = await seedAsset({
      name: 'أحمد علي',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-920002',
      createdAt: new Date('2026-02-01T00:00:00.000Z'),
    });
    const partial = await seedAsset({
      name: 'محمد أحمد',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-920003',
      createdAt: new Date('2026-03-01T00:00:00.000Z'),
    });
    const cookie = await signIn('admin.user');

    const response = await getList(cookie, {
      search: 'احمد',
      sort: 'relevance',
    }).expect(200);
    const body = response.body as ListResponseBody;
    expect(body.items.map((item) => item.id)).toEqual([
      exact.id,
      prefix.id,
      partial.id,
    ]);
    expect(body.items.map((item) => item.name)).toEqual([
      'أَحْمَد',
      'أحمد علي',
      'محمد أحمد',
    ]);
  });

  it('keeps same-tier relevance ordering newest-first with stable paging, ignores order, and falls back to created_at desc without effective search', async () => {
    const tieIds: string[] = [];
    for (let index = 1; index <= 12; index += 1) {
      const suffix = String(index).padStart(2, '0');
      const created = await seedAsset({
        name: `Tie item ${suffix}`,
        categoryId: CATEGORY_1_ID,
        assetNumber: `AST-4000${suffix}`,
        createdAt: new Date(Date.UTC(2026, 0, 1, 0, index, 0)),
      });
      tieIds.push(created.id);
    }
    const cookie = await signIn('admin.user');

    const page1Desc = await getList(cookie, {
      search: 'Tie item',
      sort: 'relevance',
      order: 'desc',
      page: 1,
    }).expect(200);
    const page1Asc = await getList(cookie, {
      search: 'Tie item',
      sort: 'relevance',
      order: 'asc',
      page: 1,
    }).expect(200);
    const page2Desc = await getList(cookie, {
      search: 'Tie item',
      sort: 'relevance',
      order: 'desc',
      page: 2,
    }).expect(200);
    const page2Asc = await getList(cookie, {
      search: 'Tie item',
      sort: 'relevance',
      order: 'asc',
      page: 2,
    }).expect(200);

    const expected = [...tieIds].reverse();
    const descIds = [
      ...(page1Desc.body as ListResponseBody).items.map((item) => item.id),
      ...(page2Desc.body as ListResponseBody).items.map((item) => item.id),
    ];
    const ascIds = [
      ...(page1Asc.body as ListResponseBody).items.map((item) => item.id),
      ...(page2Asc.body as ListResponseBody).items.map((item) => item.id),
    ];
    expect(descIds).toEqual(expected);
    expect(ascIds).toEqual(expected);
    expect(new Set(descIds).size).toBe(12);

    const invalidOrder = await getList(cookie, {
      sort: 'relevance',
      order: 'sideways',
    }).expect(400);
    expectValidationDetail(
      invalidOrder.body as ErrorEnvelope,
      'order',
      'ORDER_INVALID',
    );
  });

  it('falls back to created_at desc for sort=relevance with missing, empty, or whitespace-only search', async () => {
    const oldGood = await seedAsset({
      name: 'Empty fallback old',
      categoryId: CATEGORY_1_ID,
      status: 'good',
      assetNumber: 'AST-410001',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    const newGood = await seedAsset({
      name: 'Empty fallback new',
      categoryId: CATEGORY_1_ID,
      status: 'good',
      assetNumber: 'AST-410002',
      createdAt: new Date('2026-03-01T00:00:00.000Z'),
    });
    await seedAsset({
      name: 'Empty fallback maintenance',
      categoryId: CATEGORY_1_ID,
      status: 'needs_maintenance',
      assetNumber: 'AST-410003',
      createdAt: new Date('2026-02-15T00:00:00.000Z'),
    });
    await seedAsset({
      name: 'Empty fallback other category',
      categoryId: CATEGORY_2_ID,
      status: 'good',
      assetNumber: 'AST-410004',
      createdAt: new Date('2026-02-20T00:00:00.000Z'),
    });
    await seedAsset({
      name: 'Empty fallback deleted',
      categoryId: CATEGORY_1_ID,
      status: 'good',
      assetNumber: 'AST-410005',
      createdAt: new Date('2026-04-01T00:00:00.000Z'),
      deletedAt: new Date('2026-04-02T00:00:00.000Z'),
    });
    const cookie = await signIn('admin.user');

    const fallbackQueries: QueryRecord[] = [
      { categoryId: CATEGORY_1_ID, status: 'good', sort: 'relevance' },
      {
        categoryId: CATEGORY_1_ID,
        status: 'good',
        sort: 'relevance',
        search: '',
      },
      {
        categoryId: CATEGORY_1_ID,
        status: 'good',
        sort: 'relevance',
        search: '   ',
      },
    ];
    for (const query of fallbackQueries) {
      const response = await getList(cookie, query).expect(200);
      const body = response.body as ListResponseBody;
      expect(body.items.map((item) => item.id)).toEqual([
        newGood.id,
        oldGood.id,
      ]);
    }
  });

  it('overrides relevance with explicit column sorts while searching', async () => {
    const exact = await seedAsset({
      name: 'Light pole 14',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-500014',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    const prefix = await seedAsset({
      name: 'Light pole 140',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-500140',
      createdAt: new Date('2026-02-01T00:00:00.000Z'),
    });
    const partial = await seedAsset({
      name: 'Old light pole 14',
      categoryId: CATEGORY_1_ID,
      assetNumber: 'AST-500999',
      createdAt: new Date('2026-03-01T00:00:00.000Z'),
    });
    const cookie = await signIn('admin.user');

    const byNameDesc = await getList(cookie, {
      search: 'Light pole 14',
      sort: 'name',
      order: 'desc',
    }).expect(200);
    expect(
      (byNameDesc.body as ListResponseBody).items.map((item) => item.id),
    ).toEqual([partial.id, prefix.id, exact.id]);

    const byCreatedDesc = await getList(cookie, {
      search: 'Light pole 14',
      sort: 'created_at',
      order: 'desc',
    }).expect(200);
    expect(
      (byCreatedDesc.body as ListResponseBody).items.map((item) => item.id),
    ).toEqual([partial.id, prefix.id, exact.id]);

    const byNumberDesc = await getList(cookie, {
      search: 'Light pole 14',
      sort: 'asset_number',
      order: 'desc',
    }).expect(200);
    expect(
      (byNumberDesc.body as ListResponseBody).items.map((item) => item.id),
    ).toEqual([partial.id, prefix.id, exact.id]);
  });

  it('serves the unpaginated map feed with shared filters and minimal fields, and rejects sort, order, or pagination parameters', async () => {
    const matchingIds: string[] = [];
    for (let index = 1; index <= 12; index += 1) {
      const suffix = String(index).padStart(2, '0');
      const seeded = await seedAsset({
        name: `Marker asset ${suffix}`,
        categoryId: CATEGORY_1_ID,
        status: 'good',
        assetNumber: `AST-6000${suffix}`,
        latitude: RIYADH.latitude + index * 0.001,
        longitude: RIYADH.longitude + index * 0.001,
        createdAt: new Date(Date.UTC(2026, 2, 1, 0, index, 0)),
      });
      matchingIds.push(seeded.id);
    }
    const maintenance = await seedAsset({
      name: 'Marker maintenance',
      categoryId: CATEGORY_1_ID,
      status: 'needs_maintenance',
      assetNumber: 'AST-600101',
      createdAt: new Date('2026-03-01T10:00:00.000Z'),
    });
    const otherCategory = await seedAsset({
      name: 'Marker other category',
      categoryId: CATEGORY_2_ID,
      status: 'good',
      assetNumber: 'AST-600102',
      createdAt: new Date('2026-03-01T10:00:00.000Z'),
    });
    await seedAsset({
      name: 'Marker deleted',
      categoryId: CATEGORY_1_ID,
      status: 'good',
      assetNumber: 'AST-600103',
      createdAt: new Date('2026-03-01T10:00:00.000Z'),
      deletedAt: new Date('2026-03-02T00:00:00.000Z'),
    });
    const adminCookie = await signIn('admin.user');
    const viewerCookie = await signIn('viewer.one');

    const mapResponse = await getMap(adminCookie, {
      search: 'Marker',
      categoryId: CATEGORY_1_ID,
      status: 'good',
      from: '2026-03-01',
      to: '2026-03-01',
    }).expect(200);
    const mapBody = mapResponse.body as MapResponseBody;
    expect(mapBody.items).toHaveLength(12);
    expect(mapBody.items.map((item) => item.id).sort()).toEqual(
      matchingIds.slice().sort(),
    );
    expect(mapBody.items.some((item) => item.id === maintenance.id)).toBe(
      false,
    );
    expect(mapBody.items.some((item) => item.id === otherCategory.id)).toBe(
      false,
    );
    for (const item of mapBody.items) {
      expectMapItemShape(item);
      expect(item.categoryId).toBe(CATEGORY_1_ID);
      expect(item.status).toBe('good');
    }
    const first = mapBody.items.find((item) => item.id === matchingIds[0]);
    expect(first?.assetNumber).toBe('AST-600001');
    expect(first?.name).toBe('Marker asset 01');
    expect(first?.latitude).toBeCloseTo(RIYADH.latitude + 0.001, 6);
    expect(first?.longitude).toBeCloseTo(RIYADH.longitude + 0.001, 6);

    const allResponse = await getMap(adminCookie).expect(200);
    expect((allResponse.body as MapResponseBody).items).toHaveLength(14);

    for (const query of [
      { sort: 'asset_number' },
      { order: 'asc' },
      { relevance: 'true' },
      { page: 1 },
      { pageSize: 10 },
    ] satisfies QueryRecord[]) {
      const key = Object.keys(query)[0] ?? '';
      const response = await getMap(adminCookie, query).expect(400);
      expectValidationDetail(
        response.body as ErrorEnvelope,
        key,
        'UNKNOWN_FIELD',
      );
    }

    const viewerList = await getList(viewerCookie, {
      search: 'Marker',
      sort: 'relevance',
    }).expect(200);
    const viewerListBody = viewerList.body as ListResponseBody;
    expect(viewerListBody.items).toHaveLength(10);
    expect(viewerListBody.meta).toEqual({
      page: 1,
      pageSize: 10,
      total: 14,
      totalPages: 2,
    });
    await getMap(viewerCookie, { search: 'Marker' }).expect(200);

    const anonymousList = await getList(undefined).expect(401);
    expect(anonymousList.body).toEqual(UNAUTHORIZED_BODY);
    const anonymousMap = await getMap(undefined).expect(401);
    expect(anonymousMap.body).toEqual(UNAUTHORIZED_BODY);
  });

  it('rejects invalid sort, order, page, filter, and unknown query parameters with 400', async () => {
    const cookie = await signIn('admin.user');

    const cases: Array<{
      query: QueryRecord;
      field: string;
      code: string;
    }> = [
      { query: { sort: 'bogus' }, field: 'sort', code: 'SORT_INVALID' },
      { query: { order: 'sideways' }, field: 'order', code: 'ORDER_INVALID' },
      { query: { page: 0 }, field: 'page', code: 'PAGE_INVALID' },
      { query: { page: -1 }, field: 'page', code: 'PAGE_INVALID' },
      { query: { page: 'abc' }, field: 'page', code: 'PAGE_INVALID' },
      { query: { page: '1.5' }, field: 'page', code: 'PAGE_INVALID' },
      {
        query: { categoryId: 'not-a-uuid' },
        field: 'categoryId',
        code: 'CATEGORY_ID_INVALID',
      },
      {
        query: { status: 'broken' },
        field: 'status',
        code: 'ASSET_STATUS_INVALID',
      },
      { query: { pageSize: 10 }, field: 'pageSize', code: 'UNKNOWN_FIELD' },
      {
        query: { relevance: 'true' },
        field: 'relevance',
        code: 'UNKNOWN_FIELD',
      },
    ];

    for (const entry of cases) {
      const response = await getList(cookie, entry.query).expect(400);
      expectValidationDetail(
        response.body as ErrorEnvelope,
        entry.field,
        entry.code,
      );
    }
  });

  it('keeps trigram and partial indexes usable for the shared list query plans', async () => {
    await dataSource.query(
      `INSERT INTO assets (
         "id", "asset_number", "name", "name_search", "category_id", "status",
         "location", "created_by_user_id", "created_at", "updated_at"
       )
       SELECT
         ('0192f0c6-0000-7000-8000-' || lpad(g::text, 12, '0'))::uuid,
         'PLAN-' || lpad(g::text, 6, '0'),
         CASE WHEN g = 777 THEN 'Unique xylophone asset' ELSE 'Water pump ' || g END,
         CASE WHEN g = 777 THEN 'unique xylophone asset' ELSE 'water pump ' || g END,
         $1::uuid,
         'good'::asset_status,
         ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
         $4::uuid,
         timestamptz '2026-01-01T00:00:00Z' + (g * interval '1 minute'),
         timestamptz '2026-01-01T00:00:00Z' + (g * interval '1 minute')
       FROM generate_series(1, 2000) g`,
      [CATEGORY_1_ID, RIYADH.longitude, RIYADH.latitude, ADMIN_ID],
    );
    await dataSource.query(
      `SELECT gin_clean_pending_list('gin_assets_name_search_trgm'), gin_clean_pending_list('gin_assets_asset_number_trgm')`,
    );
    await dataSource.query('ANALYZE "assets"');

    const searchQuery = buildAssetListSql({
      filters: { search: 'xylophone' },
      sort: 'relevance',
      order: 'desc',
      limit: 10,
      offset: 0,
    });
    const countStatusQuery = buildAssetCountSql({ status: AssetStatus.Good });
    const newestQuery = buildAssetListSql({
      filters: {},
      sort: 'created_at',
      order: 'desc',
      limit: 10,
      offset: 0,
    });

    const plans = await dataSource.transaction(async (manager) => {
      await manager.query('SET LOCAL enable_seqscan = off');
      const run = async (sql: string, params: unknown[]): Promise<string> => {
        const rows = await manager.query<Array<{ 'QUERY PLAN': string }>>(
          `EXPLAIN (FORMAT TEXT) ${sql}`,
          params,
        );
        return rows.map((row) => row['QUERY PLAN']).join('\n');
      };
      return {
        count: await run(countStatusQuery.sql, countStatusQuery.params),
        newest: await run(newestQuery.sql, newestQuery.params),
      };
    });

    // Other partial `deleted_at IS NULL` indexes can be cheaper than a GIN
    // scan on small datasets, so temporarily remove them inside a rolled-back
    // transaction to prove both trigram indexes can serve the real query.
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    let searchPlan = '';
    try {
      await queryRunner.startTransaction();
      await queryRunner.query('SET LOCAL enable_seqscan = off');
      await queryRunner.query('DROP INDEX "ix_assets_created_at"');
      await queryRunner.query('DROP INDEX "ix_assets_status"');
      await queryRunner.query('DROP INDEX "ix_assets_category_id"');
      await queryRunner.query('DROP INDEX "gix_assets_location"');
      const rows = (await queryRunner.query(
        `EXPLAIN (FORMAT TEXT) ${searchQuery.sql}`,
        searchQuery.params,
      )) as Array<{ 'QUERY PLAN': string }>;
      searchPlan = rows.map((row) => row['QUERY PLAN']).join('\n');
    } finally {
      await queryRunner.rollbackTransaction();
      await queryRunner.release();
    }

    expect(searchPlan).toContain('gin_assets_name_search_trgm');
    expect(searchPlan).toContain('gin_assets_asset_number_trgm');
    expect(plans.count).toContain('ix_assets_status');
    expect(plans.newest).toContain('ix_assets_created_at');
  });
});
