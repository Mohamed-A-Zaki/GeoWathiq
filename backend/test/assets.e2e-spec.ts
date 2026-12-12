import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, In } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/main';
import {
  Asset,
  AssetStatus,
  type GeoJsonPoint,
} from './../src/modules/assets/entities/asset.entity';
import { AssetCategory } from './../src/modules/categories/entities/asset-category.entity';
import { User, UserRole } from './../src/modules/users/entities/user.entity';
import { JPEG_PHOTO } from './fixtures/photos';

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: string[];
  };
}

interface AssetBody {
  id: string;
  assetNumber: string;
  name: string;
  categoryId: string;
  status: AssetStatus;
  location: { lat: number; lng: number };
  photoPath: string;
  photoUrl: string;
  notes: string | null;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

interface AssetResponse {
  asset: AssetBody;
}

interface AssetListResponse {
  items: AssetBody[];
  total: number;
  page: number;
  pageSize: number;
}

interface AssetMapPoint {
  id: string;
  assetNumber: string;
  name: string;
  status: AssetStatus;
  lat: number;
  lng: number;
}

interface AssetMapResponse {
  items: AssetMapPoint[];
}

interface NearbyAsset {
  id: string;
  assetNumber: string;
  name: string;
  status: AssetStatus;
  distanceMeters: number;
}

interface NearbyAssetsResponse {
  items: NearbyAsset[];
}

interface CreateAssetOverrides {
  name?: string;
  categoryId?: string;
  status?: AssetStatus;
  location?: { lat: number; lng: number } | null;
  notes?: string | null;
}

jest.setTimeout(30000);

const PASSWORD = 'assets-e2e-password';
const ALLOWED_ORIGIN = 'http://localhost:5173';
const ASSET_NUMBER_PATTERN = /^AST-\d{6}$/;

const createdEmails: string[] = [];
const categoryIds: string[] = [];
const assetIds: string[] = [];

function uniqueLabel(label: string): string {
  return `${label}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function uniqueName(label: string): string {
  return `zzz-assets-e2e-${uniqueLabel(label)}`;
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

describe('Asset core (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let adminId: string;
  let adminCookie: string;
  let viewerCookie: string;
  let categoryId: string;

  const server = () => app.getHttpServer();
  const assets = () => dataSource.getRepository(Asset);

  async function login(email: string): Promise<string> {
    const response = await request(server())
      .post('/api/v1/auth/login')
      .set('Origin', ALLOWED_ORIGIN)
      .send({ email, password: PASSWORD })
      .expect(200);

    return sessionCookieValue(response);
  }

  async function createUserDirect(role: UserRole): Promise<User> {
    const email = `assets-e2e-${uniqueLabel(role)}@example.com`;
    createdEmails.push(email);

    const repository = dataSource.getRepository(User);
    return repository.save(
      repository.create({
        name: `Assets ${role} User`,
        email,
        passwordHash: await hash(PASSWORD),
        role,
        mustChangePassword: false,
      }),
    );
  }

  async function createCategoryViaApi(): Promise<string> {
    const response = await request(server())
      .post('/api/v1/asset-categories')
      .set('Cookie', adminCookie)
      .set('Origin', ALLOWED_ORIGIN)
      .send({ name: uniqueName('category') })
      .expect(201);

    const id = (response.body as { category: { id: string } }).category.id;
    categoryIds.push(id);

    return id;
  }

  async function createAssetViaApi(
    overrides: CreateAssetOverrides = {},
  ): Promise<AssetBody> {
    let requestBuilder = request(server())
      .post('/api/v1/assets')
      .set('Cookie', adminCookie)
      .set('Origin', ALLOWED_ORIGIN)
      .field('name', overrides.name ?? uniqueName('asset'))
      .field('categoryId', overrides.categoryId ?? categoryId)
      .field(
        'location',
        JSON.stringify(overrides.location ?? { lat: 24.7136, lng: 46.6753 }),
      )
      .attach('photo', JPEG_PHOTO.buffer, {
        filename: JPEG_PHOTO.filename,
        contentType: JPEG_PHOTO.contentType,
      });

    if (overrides.status !== undefined) {
      requestBuilder = requestBuilder.field('status', overrides.status);
    }

    if (overrides.notes !== undefined) {
      requestBuilder = requestBuilder.field('notes', overrides.notes ?? '');
    }

    const response = await requestBuilder.expect(201);

    const asset = (response.body as AssetResponse).asset;
    assetIds.push(asset.id);

    return asset;
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    dataSource = app.get(DataSource);

    const admin = await createUserDirect(UserRole.SystemAdmin);
    adminId = admin.id;
    adminCookie = await login(admin.email);

    const viewer = await createUserDirect(UserRole.Viewer);
    viewerCookie = await login(viewer.email);

    categoryId = await createCategoryViaApi();
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      if (assetIds.length > 0) {
        await assets().delete({ id: In(assetIds) });
      }

      if (categoryIds.length > 0) {
        await dataSource
          .getRepository(AssetCategory)
          .delete({ id: In(categoryIds) });
      }

      await dataSource.getRepository(User).delete({ email: In(createdEmails) });
    }

    if (assetIds.length > 0) {
      const uploadsRoot = path.resolve(
        process.env.UPLOADS_DIR ?? 'test-uploads',
      );

      await Promise.all(
        assetIds.map((id) =>
          rm(path.join(uploadsRoot, 'assets', id), {
            recursive: true,
            force: true,
          }),
        ),
      );
    }

    await app?.close();
  });

  describe('POST /api/v1/assets', () => {
    it('creates an asset with a generated number, server date, default status, chosen location, and the request user as creator', async () => {
      const location = { lat: 24.7741, lng: 46.7386 };

      const response = await request(server())
        .post('/api/v1/assets')
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .field('name', `  ${uniqueName('created')}  `)
        .field('categoryId', categoryId)
        .field('location', JSON.stringify(location))
        .attach('photo', JPEG_PHOTO.buffer, {
          filename: JPEG_PHOTO.filename,
          contentType: JPEG_PHOTO.contentType,
        })
        .expect(201);

      const asset = (response.body as AssetResponse).asset;
      assetIds.push(asset.id);

      expect(asset.assetNumber).toMatch(ASSET_NUMBER_PATTERN);
      expect(asset.status).toBe(AssetStatus.Good);
      expect(asset.categoryId).toBe(categoryId);
      expect(asset.location.lat).toBeCloseTo(location.lat, 6);
      expect(asset.location.lng).toBeCloseTo(location.lng, 6);
      expect(asset.photoPath).toMatch(
        new RegExp(`^assets/${asset.id}/[0-9a-f-]+\\.jpg$`),
      );
      expect(asset.photoUrl).toBe(`/assets/${asset.id}/photo`);
      expect(asset.notes).toBeNull();
      expect(asset.createdByUserId).toBe(adminId);
      expect(typeof asset.createdAt).toBe('string');
      expect(Number.isNaN(Date.parse(asset.createdAt))).toBe(false);

      const stored = await assets().findOneByOrFail({ id: asset.id });
      expect(stored.assetNumber).toBe(asset.assetNumber);
      expect(stored.createdByUserId).toBe(adminId);
      expect(stored.createdAt).toBeInstanceOf(Date);
    });

    it('assigns different numbers to consecutive assets and stores the chosen status and notes', async () => {
      const first = await createAssetViaApi();
      const second = await createAssetViaApi({
        status: AssetStatus.NeedsMaintenance,
        notes: '  Needs a new light  ',
      });

      expect(first.assetNumber).not.toBe(second.assetNumber);
      expect(second.status).toBe(AssetStatus.NeedsMaintenance);
      expect(second.notes).toBe('Needs a new light');
    });

    it('rejects a missing or out-of-range location with 400 and saves nothing', async () => {
      const before = await assets().count();

      const name = uniqueName('no-location');
      const missing = await request(server())
        .post('/api/v1/assets')
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .field('name', name)
        .field('categoryId', categoryId)
        .attach('photo', JPEG_PHOTO.buffer, {
          filename: JPEG_PHOTO.filename,
          contentType: JPEG_PHOTO.contentType,
        })
        .expect(400);
      expect((missing.body as ErrorEnvelope).error.code).toBe(
        'VALIDATION_ERROR',
      );

      await request(server())
        .post('/api/v1/assets')
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .field('name', name)
        .field('categoryId', categoryId)
        .field('location', JSON.stringify({ lat: 91, lng: 46.6753 }))
        .attach('photo', JPEG_PHOTO.buffer, {
          filename: JPEG_PHOTO.filename,
          contentType: JPEG_PHOTO.contentType,
        })
        .expect(400);

      await request(server())
        .post('/api/v1/assets')
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .field('name', name)
        .field('categoryId', categoryId)
        .field('location', JSON.stringify({ lat: 24.7136, lng: -181 }))
        .attach('photo', JPEG_PHOTO.buffer, {
          filename: JPEG_PHOTO.filename,
          contentType: JPEG_PHOTO.contentType,
        })
        .expect(400);

      expect(await assets().count()).toBe(before);
      expect(await assets().count({ where: { name } })).toBe(0);
    });

    it('rejects an unknown category with 400 INVALID_CATEGORY and saves nothing', async () => {
      const name = uniqueName('bad-category');

      const response = await request(server())
        .post('/api/v1/assets')
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .field('name', name)
        .field('categoryId', randomUUID())
        .field('location', JSON.stringify({ lat: 24.7136, lng: 46.6753 }))
        .attach('photo', JPEG_PHOTO.buffer, {
          filename: JPEG_PHOTO.filename,
          contentType: JPEG_PHOTO.contentType,
        })
        .expect(400);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'INVALID_CATEGORY',
      );
      expect(await assets().count({ where: { name } })).toBe(0);
    });

    it('blocks a Viewer with 403 and saves nothing', async () => {
      const name = uniqueName('viewer-create');

      const response = await request(server())
        .post('/api/v1/assets')
        .set('Cookie', viewerCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .field('name', name)
        .field('categoryId', categoryId)
        .field('location', JSON.stringify({ lat: 24.7136, lng: 46.6753 }))
        .attach('photo', JPEG_PHOTO.buffer, {
          filename: JPEG_PHOTO.filename,
          contentType: JPEG_PHOTO.contentType,
        })
        .expect(403);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'NOT_AUTHORIZED',
      );
      expect(await assets().count({ where: { name } })).toBe(0);
    });
  });

  describe('GET /api/v1/assets', () => {
    it('returns a newest-first page with total, page, and pageSize', async () => {
      const older = await createAssetViaApi({ name: uniqueName('older') });
      const newer = await createAssetViaApi({ name: uniqueName('newer') });

      await dataSource.query(
        'UPDATE "assets" SET "created_at" = $1 WHERE "id" = $2',
        [new Date('2026-01-01T00:00:00Z'), older.id],
      );
      await dataSource.query(
        'UPDATE "assets" SET "created_at" = $1 WHERE "id" = $2',
        [new Date('2026-01-02T00:00:00Z'), newer.id],
      );

      const response = await request(server())
        .get('/api/v1/assets?page=1&pageSize=100')
        .set('Cookie', viewerCookie)
        .expect(200);

      const body = response.body as AssetListResponse;
      expect(body.page).toBe(1);
      expect(body.pageSize).toBe(100);
      expect(body.total).toBeGreaterThanOrEqual(2);
      expect(body.items.length).toBe(Math.min(body.total, 100));

      const ids = body.items.map((item) => item.id);
      expect(ids.indexOf(newer.id)).toBeGreaterThanOrEqual(0);
      expect(ids.indexOf(newer.id)).toBeLessThan(ids.indexOf(older.id));

      const paged = await request(server())
        .get('/api/v1/assets?page=1&pageSize=1')
        .set('Cookie', viewerCookie)
        .expect(200);

      const pagedBody = paged.body as AssetListResponse;
      expect(pagedBody.page).toBe(1);
      expect(pagedBody.pageSize).toBe(1);
      expect(pagedBody.items).toHaveLength(1);
      expect(pagedBody.total).toBe(body.total);
    });

    it('defaults to page 1 and pageSize 10', async () => {
      const response = await request(server())
        .get('/api/v1/assets')
        .set('Cookie', viewerCookie)
        .expect(200);

      const body = response.body as AssetListResponse;
      expect(body.page).toBe(1);
      expect(body.pageSize).toBe(10);
    });

    it('rejects a pageSize above 100 with 400', async () => {
      await request(server())
        .get('/api/v1/assets?pageSize=101')
        .set('Cookie', viewerCookie)
        .expect(400);
    });

    it('returns 401 without a session cookie', async () => {
      const response = await request(server())
        .get('/api/v1/assets')
        .expect(401);

      expect((response.body as ErrorEnvelope).error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('GET /api/v1/assets/:id', () => {
    it('returns the stored asset', async () => {
      const asset = await createAssetViaApi();

      const response = await request(server())
        .get(`/api/v1/assets/${asset.id}`)
        .set('Cookie', viewerCookie)
        .expect(200);

      const body = (response.body as AssetResponse).asset;
      expect(body.id).toBe(asset.id);
      expect(body.assetNumber).toBe(asset.assetNumber);
      expect(body.location.lat).toBeCloseTo(asset.location.lat, 6);
      expect(body.location.lng).toBeCloseTo(asset.location.lng, 6);
    });

    it('returns 404 ASSET_NOT_FOUND for an unknown id', async () => {
      const response = await request(server())
        .get(`/api/v1/assets/${randomUUID()}`)
        .set('Cookie', viewerCookie)
        .expect(404);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'ASSET_NOT_FOUND',
      );
    });
  });

  describe('PATCH /api/v1/assets/:id', () => {
    it('updates the editable fields and location but keeps the number, creator, and date', async () => {
      const asset = await createAssetViaApi();
      const nextName = uniqueName('updated');
      const nextCategoryId = await createCategoryViaApi();

      const response = await request(server())
        .patch(`/api/v1/assets/${asset.id}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({
          name: `  ${nextName}  `,
          categoryId: nextCategoryId,
          status: AssetStatus.OutOfService,
          location: { lat: 21.4858, lng: 39.1925 },
          notes: '  Updated note  ',
        })
        .expect(200);

      const updated = (response.body as AssetResponse).asset;
      expect(updated).toMatchObject({
        id: asset.id,
        name: nextName,
        categoryId: nextCategoryId,
        status: AssetStatus.OutOfService,
        photoPath: asset.photoPath,
        photoUrl: asset.photoUrl,
        notes: 'Updated note',
        assetNumber: asset.assetNumber,
        createdByUserId: asset.createdByUserId,
      });
      expect(updated.location.lat).toBeCloseTo(21.4858, 6);
      expect(updated.location.lng).toBeCloseTo(39.1925, 6);

      const stored = await assets().findOneByOrFail({ id: asset.id });
      expect(stored.assetNumber).toBe(asset.assetNumber);
      expect(stored.createdByUserId).toBe(asset.createdByUserId);
      expect(stored.createdAt.toISOString()).toBe(
        new Date(asset.createdAt).toISOString(),
      );
    });

    it('rejects assetNumber or createdAt in the body with 400 and keeps the stored values', async () => {
      const asset = await createAssetViaApi();
      const original = await assets().findOneByOrFail({ id: asset.id });

      const numberAttempt = await request(server())
        .patch(`/api/v1/assets/${asset.id}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ assetNumber: 'AST-999999' })
        .expect(400);
      expect((numberAttempt.body as ErrorEnvelope).error.code).toBe(
        'VALIDATION_ERROR',
      );

      const dateAttempt = await request(server())
        .patch(`/api/v1/assets/${asset.id}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ createdAt: '2000-01-01T00:00:00.000Z' })
        .expect(400);
      expect((dateAttempt.body as ErrorEnvelope).error.code).toBe(
        'VALIDATION_ERROR',
      );

      const stored = await assets().findOneByOrFail({ id: asset.id });
      expect(stored.assetNumber).toBe(original.assetNumber);
      expect(stored.createdAt.toISOString()).toBe(
        original.createdAt.toISOString(),
      );
    });

    it('rejects an out-of-range location with 400 and keeps the stored location', async () => {
      const asset = await createAssetViaApi();
      const original = await assets().findOneByOrFail({ id: asset.id });

      await request(server())
        .patch(`/api/v1/assets/${asset.id}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ location: { lat: -91, lng: 46.6753 } })
        .expect(400);

      const stored = await assets().findOneByOrFail({ id: asset.id });
      expect(stored.location.coordinates[1]).toBeCloseTo(
        original.location.coordinates[1],
        6,
      );
      expect(stored.location.coordinates[0]).toBeCloseTo(
        original.location.coordinates[0],
        6,
      );
    });

    it('returns 404 ASSET_NOT_FOUND for an unknown id', async () => {
      const response = await request(server())
        .patch(`/api/v1/assets/${randomUUID()}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ name: uniqueName('unknown') })
        .expect(404);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'ASSET_NOT_FOUND',
      );
    });

    it('blocks a Viewer with 403', async () => {
      const asset = await createAssetViaApi();

      const response = await request(server())
        .patch(`/api/v1/assets/${asset.id}`)
        .set('Cookie', viewerCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ name: uniqueName('viewer-update') })
        .expect(403);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'NOT_AUTHORIZED',
      );
    });
  });

  describe('DELETE /api/v1/assets/:id', () => {
    it('permanently removes the row so later reads are 404', async () => {
      const asset = await createAssetViaApi();

      await request(server())
        .delete(`/api/v1/assets/${asset.id}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .expect(204);

      expect(await assets().findOneBy({ id: asset.id })).toBeNull();

      const response = await request(server())
        .get(`/api/v1/assets/${asset.id}`)
        .set('Cookie', adminCookie)
        .expect(404);
      expect((response.body as ErrorEnvelope).error.code).toBe(
        'ASSET_NOT_FOUND',
      );
    });

    it('returns 404 ASSET_NOT_FOUND for an unknown id', async () => {
      const response = await request(server())
        .delete(`/api/v1/assets/${randomUUID()}`)
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .expect(404);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'ASSET_NOT_FOUND',
      );
    });

    it('blocks a Viewer with 403 and keeps the asset', async () => {
      const asset = await createAssetViaApi();

      const response = await request(server())
        .delete(`/api/v1/assets/${asset.id}`)
        .set('Cookie', viewerCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .expect(403);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'NOT_AUTHORIZED',
      );
      expect(await assets().findOneBy({ id: asset.id })).not.toBeNull();
    });
  });

  describe('GET /api/v1/assets search, filters, sort, and map (TASK-023)', () => {
    const SEED_COUNT = 45;
    const STATUS_CYCLE = [
      AssetStatus.Good,
      AssetStatus.NeedsMaintenance,
      AssetStatus.OutOfService,
    ];

    let searchTerm: string;
    let categoryTerm: string;
    let searchCategoryId: string;
    let seeded: AssetBody[] = [];
    let categoryAssetIds: string[] = [];

    /** Inserts a full asset row directly so a 45-row page fixture stays fast. */
    async function insertAssetRow(fields: {
      name: string;
      category: string;
      status: AssetStatus;
      latitude: number;
      longitude: number;
    }): Promise<AssetBody> {
      const repository = assets();
      const saved = await repository.save(
        repository.create({
          name: fields.name,
          categoryId: fields.category,
          status: fields.status,
          location: {
            type: 'Point',
            coordinates: [fields.longitude, fields.latitude],
          },
          photoPath: 'assets/test/placeholder.jpg',
          notes: null,
          createdByUserId: adminId,
        }),
      );

      assetIds.push(saved.id);

      return {
        id: saved.id,
        assetNumber: saved.assetNumber,
        name: saved.name,
        categoryId: saved.categoryId,
        status: saved.status,
        location: { lat: fields.latitude, lng: fields.longitude },
        photoPath: saved.photoPath,
        photoUrl: `/assets/${saved.id}/photo`,
        notes: null,
        createdByUserId: adminId,
        createdAt: saved.createdAt.toISOString(),
        updatedAt: saved.updatedAt.toISOString(),
      };
    }

    beforeAll(async () => {
      searchTerm = uniqueLabel('qsearch');
      categoryTerm = uniqueLabel('qcat');

      const categoryResponse = await request(server())
        .post('/api/v1/asset-categories')
        .set('Cookie', adminCookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ name: categoryTerm })
        .expect(201);

      searchCategoryId = (categoryResponse.body as { category: { id: string } })
        .category.id;
      categoryIds.push(searchCategoryId);

      seeded = [];
      for (let index = 0; index < SEED_COUNT; index += 1) {
        seeded.push(
          await insertAssetRow({
            name: `${searchTerm} asset ${String(index).padStart(2, '0')}`,
            category: categoryId,
            status: STATUS_CYCLE[index % STATUS_CYCLE.length],
            latitude: 24 + index / 1000,
            longitude: 46 + index / 1000,
          }),
        );
      }

      categoryAssetIds = [];
      for (let index = 0; index < 3; index += 1) {
        const created = await insertAssetRow({
          name: uniqueLabel('qca'),
          category: searchCategoryId,
          status: AssetStatus.Good,
          latitude: 25 + index / 1000,
          longitude: 47 + index / 1000,
        });
        categoryAssetIds.push(created.id);
      }
    });

    it('returns 10 items on page 1, 10 on page 4, 5 on page 5, and none over-range', async () => {
      const search = encodeURIComponent(searchTerm);

      const first = await request(server())
        .get(`/api/v1/assets?search=${search}`)
        .set('Cookie', viewerCookie)
        .expect(200);

      const firstBody = first.body as AssetListResponse;
      expect(firstBody.total).toBe(SEED_COUNT);
      expect(firstBody.page).toBe(1);
      expect(firstBody.pageSize).toBe(10);
      expect(firstBody.items).toHaveLength(10);

      const fourth = await request(server())
        .get(`/api/v1/assets?search=${search}&page=4`)
        .set('Cookie', viewerCookie)
        .expect(200);

      const fourthBody = fourth.body as AssetListResponse;
      expect(fourthBody.page).toBe(4);
      expect(fourthBody.total).toBe(SEED_COUNT);
      expect(fourthBody.pageSize).toBe(10);
      expect(fourthBody.items).toHaveLength(10);

      const fifth = await request(server())
        .get(`/api/v1/assets?search=${search}&page=5`)
        .set('Cookie', viewerCookie)
        .expect(200);

      const fifthBody = fifth.body as AssetListResponse;
      expect(fifthBody.page).toBe(5);
      expect(fifthBody.total).toBe(SEED_COUNT);
      expect(fifthBody.pageSize).toBe(10);
      expect(fifthBody.items).toHaveLength(5);

      const overRange = await request(server())
        .get(`/api/v1/assets?search=${search}&page=6`)
        .set('Cookie', viewerCookie)
        .expect(200);

      const overRangeBody = overRange.body as AssetListResponse;
      expect(overRangeBody.total).toBe(SEED_COUNT);
      expect(overRangeBody.items).toHaveLength(0);

      const explicit = await request(server())
        .get(`/api/v1/assets?search=${search}&pageSize=20`)
        .set('Cookie', viewerCookie)
        .expect(200);

      const explicitBody = explicit.body as AssetListResponse;
      expect(explicitBody.pageSize).toBe(20);
      expect(explicitBody.items).toHaveLength(20);
    });

    it('includes the category name and photoUrl on list rows', async () => {
      const response = await request(server())
        .get(
          `/api/v1/assets?search=${encodeURIComponent(searchTerm)}&pageSize=1`,
        )
        .set('Cookie', viewerCookie)
        .expect(200);

      const item = (response.body as AssetListResponse).items[0];
      expect(typeof (item as { categoryName?: string }).categoryName).toBe(
        'string',
      );
      expect(item.photoUrl).toBe(`/assets/${item.id}/photo`);
    });

    it('matches the asset number, the name, or the category name', async () => {
      const byNumber = await request(server())
        .get(
          `/api/v1/assets?search=${encodeURIComponent(seeded[0].assetNumber)}`,
        )
        .set('Cookie', viewerCookie)
        .expect(200);
      const numberBody = byNumber.body as AssetListResponse;
      expect(numberBody.total).toBe(1);
      expect(numberBody.items[0].id).toBe(seeded[0].id);

      const byName = await request(server())
        .get(`/api/v1/assets?search=${encodeURIComponent(seeded[7].name)}`)
        .set('Cookie', viewerCookie)
        .expect(200);
      const nameBody = byName.body as AssetListResponse;
      expect(nameBody.total).toBe(1);
      expect(nameBody.items[0].id).toBe(seeded[7].id);

      const byCategory = await request(server())
        .get(`/api/v1/assets?search=${encodeURIComponent(categoryTerm)}`)
        .set('Cookie', viewerCookie)
        .expect(200);
      const categoryBody = byCategory.body as AssetListResponse;
      expect(categoryBody.total).toBe(3);
      expect(categoryBody.items.map((item) => item.id).sort()).toEqual(
        [...categoryAssetIds].sort(),
      );
    });

    it('filters by category, by status, and by both together with AND', async () => {
      const byCategory = await request(server())
        .get(`/api/v1/assets?categoryId=${searchCategoryId}`)
        .set('Cookie', viewerCookie)
        .expect(200);
      const categoryBody = byCategory.body as AssetListResponse;
      expect(categoryBody.total).toBe(3);
      expect(
        categoryBody.items.every(
          (item) => item.categoryId === searchCategoryId,
        ),
      ).toBe(true);

      const search = encodeURIComponent(searchTerm);
      const byStatus = await request(server())
        .get(`/api/v1/assets?search=${search}&status=needs_maintenance`)
        .set('Cookie', viewerCookie)
        .expect(200);
      const statusBody = byStatus.body as AssetListResponse;
      expect(statusBody.total).toBe(15);
      expect(
        statusBody.items.every(
          (item) => item.status === AssetStatus.NeedsMaintenance,
        ),
      ).toBe(true);

      const combined = await request(server())
        .get(
          `/api/v1/assets?search=${search}&categoryId=${categoryId}&status=good`,
        )
        .set('Cookie', viewerCookie)
        .expect(200);
      const combinedBody = combined.body as AssetListResponse;
      expect(combinedBody.total).toBe(15);
      expect(
        combinedBody.items.every(
          (item) =>
            item.categoryId === categoryId && item.status === AssetStatus.Good,
        ),
      ).toBe(true);
    });

    it('sorts by name ascending and rejects an unsupported sort field', async () => {
      const response = await request(server())
        .get(
          `/api/v1/assets?search=${encodeURIComponent(searchTerm)}&sort=name&order=asc&pageSize=100`,
        )
        .set('Cookie', viewerCookie)
        .expect(200);

      const body = response.body as AssetListResponse;
      expect(body.total).toBe(SEED_COUNT);
      expect(body.items.map((item) => item.name)).toEqual(
        seeded.map((item) => item.name).sort(),
      );

      const rejected = await request(server())
        .get(`/api/v1/assets?sort=bogus`)
        .set('Cookie', viewerCookie)
        .expect(400);
      expect((rejected.body as ErrorEnvelope).error.code).toBe(
        'VALIDATION_ERROR',
      );

      await request(server())
        .get(`/api/v1/assets?sort=asset_number`)
        .set('Cookie', viewerCookie)
        .expect(400);
    });

    it('returns every matching asset from /assets/map with only marker fields', async () => {
      const search = encodeURIComponent(searchTerm);

      const all = await request(server())
        .get(`/api/v1/assets/map?search=${search}`)
        .set('Cookie', viewerCookie)
        .expect(200);

      const allBody = all.body as AssetMapResponse;
      expect(allBody.items).toHaveLength(SEED_COUNT);
      expect(Object.keys(allBody.items[0]).sort()).toEqual([
        'assetNumber',
        'id',
        'lat',
        'lng',
        'name',
        'status',
      ]);
      expect(Number.isFinite(allBody.items[0].lat)).toBe(true);
      expect(Number.isFinite(allBody.items[0].lng)).toBe(true);

      const outOfService = await request(server())
        .get(`/api/v1/assets/map?search=${search}&status=out_of_service`)
        .set('Cookie', viewerCookie)
        .expect(200);
      const outBody = outOfService.body as AssetMapResponse;
      expect(outBody.items).toHaveLength(15);
      expect(
        outBody.items.every((item) => item.status === AssetStatus.OutOfService),
      ).toBe(true);

      const byCategory = await request(server())
        .get(`/api/v1/assets/map?categoryId=${searchCategoryId}`)
        .set('Cookie', viewerCookie)
        .expect(200);
      expect((byCategory.body as AssetMapResponse).items).toHaveLength(3);
    });

    it('requires a session for the map feed', async () => {
      const response = await request(server())
        .get('/api/v1/assets/map')
        .expect(401);

      expect((response.body as ErrorEnvelope).error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('GET /api/v1/assets/nearby (TASK-024)', () => {
    /** Returns a point `distanceMeters` north of `base`, computed by PostGIS. */
    async function projectPoint(
      base: { lat: number; lng: number },
      distanceMeters: number,
    ): Promise<GeoJsonPoint> {
      const rows = await dataSource.query<{ point: GeoJsonPoint }[]>(
        `SELECT ST_AsGeoJSON(
           ST_Project(
             ST_SetSRID(
               ST_MakePoint($1::double precision, $2::double precision),
               4326
             )::geography,
             $3::double precision,
             0::double precision
           )::geometry
         )::json AS point`,
        [base.lng, base.lat, distanceMeters],
      );

      return rows[0].point;
    }

    /** Inserts an asset row directly so the distances can be exact. */
    async function insertNearbyAsset(
      point: GeoJsonPoint,
      name: string = uniqueName('nearby'),
    ): Promise<Asset> {
      const repository = assets();
      const saved = await repository.save(
        repository.create({
          name,
          categoryId,
          status: AssetStatus.Good,
          location: point,
          photoPath: 'assets/test/placeholder.jpg',
          notes: null,
          createdByUserId: adminId,
        }),
      );

      assetIds.push(saved.id);

      return saved;
    }

    function nearbyRequest(
      base: { lat: number; lng: number },
      excludeId?: string,
    ): request.Test {
      const query: Record<string, number | string> = {
        lat: base.lat,
        lng: base.lng,
      };

      if (excludeId !== undefined) {
        query.excludeId = excludeId;
      }

      return request(server())
        .get('/api/v1/assets/nearby')
        .query(query)
        .set('Cookie', viewerCookie);
    }

    it('returns assets at 0 m and exactly 50 m, excludes 50.1 m, and orders by distance', async () => {
      const base = { lat: 24.7136, lng: 46.6753 };
      const atPoint = await insertNearbyAsset(await projectPoint(base, 0));
      const atFifty = await insertNearbyAsset(await projectPoint(base, 50));
      const overLimit = await insertNearbyAsset(await projectPoint(base, 50.1));

      const response = await nearbyRequest(base).expect(200);

      const items = (response.body as NearbyAssetsResponse).items;
      const ids = items.map((item) => item.id);
      expect(ids).toContain(atPoint.id);
      expect(ids).toContain(atFifty.id);
      expect(ids).not.toContain(overLimit.id);

      const pointItem = items.find((item) => item.id === atPoint.id)!;
      const fiftyItem = items.find((item) => item.id === atFifty.id)!;
      expect(pointItem).toMatchObject({
        assetNumber: atPoint.assetNumber,
        name: atPoint.name,
        status: AssetStatus.Good,
      });
      expect(pointItem.distanceMeters).toBeCloseTo(0, 1);
      expect(fiftyItem.distanceMeters).toBeCloseTo(50, 1);

      expect(ids.indexOf(atPoint.id)).toBeLessThan(ids.indexOf(atFifty.id));
      expect(
        items.every(
          (item, index) =>
            index === 0 ||
            items[index - 1].distanceMeters <= item.distanceMeters,
        ),
      ).toBe(true);
    });

    it('omits the asset being edited when excludeId is that asset', async () => {
      const base = { lat: 24.5, lng: 46.5 };
      const editing = await insertNearbyAsset(await projectPoint(base, 0));
      const neighbour = await insertNearbyAsset(await projectPoint(base, 10));

      const all = await nearbyRequest(base).expect(200);
      const allIds = (all.body as NearbyAssetsResponse).items.map(
        (item) => item.id,
      );
      expect(allIds).toContain(editing.id);
      expect(allIds).toContain(neighbour.id);

      const excluded = await nearbyRequest(base, editing.id).expect(200);
      const excludedIds = (excluded.body as NearbyAssetsResponse).items.map(
        (item) => item.id,
      );
      expect(excludedIds).not.toContain(editing.id);
      expect(excludedIds).toContain(neighbour.id);
    });

    it('returns an empty list for a point with no neighbours', async () => {
      const response = await nearbyRequest({
        lat: -33.8688,
        lng: 151.2093,
      }).expect(200);

      expect((response.body as NearbyAssetsResponse).items).toEqual([]);
    });

    it('rejects out-of-range or missing coordinates and a non-UUID excludeId with 400', async () => {
      const cases: Array<Record<string, number | string>> = [
        { lat: 91, lng: 46.6753 },
        { lat: -91, lng: 46.6753 },
        { lat: 24.7136, lng: -181 },
        { lat: 24.7136, lng: 181 },
        { lng: 46.6753 },
        { lat: 24.7136 },
        { lat: 24.7136, lng: 46.6753, excludeId: 'not-a-uuid' },
      ];

      for (const query of cases) {
        const response = await request(server())
          .get('/api/v1/assets/nearby')
          .query(query)
          .set('Cookie', viewerCookie)
          .expect(400);

        expect((response.body as ErrorEnvelope).error.code).toBe(
          'VALIDATION_ERROR',
        );
      }
    });

    it('requires a session', async () => {
      const response = await request(server())
        .get('/api/v1/assets/nearby')
        .query({ lat: 24.7136, lng: 46.6753 })
        .expect(401);

      expect((response.body as ErrorEnvelope).error.code).toBe('UNAUTHORIZED');
    });
  });
});
