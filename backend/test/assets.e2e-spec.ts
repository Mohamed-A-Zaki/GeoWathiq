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

    it('defaults to page 1 and pageSize 20', async () => {
      const response = await request(server())
        .get('/api/v1/assets')
        .set('Cookie', viewerCookie)
        .expect(200);

      const body = response.body as AssetListResponse;
      expect(body.page).toBe(1);
      expect(body.pageSize).toBe(20);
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
});
