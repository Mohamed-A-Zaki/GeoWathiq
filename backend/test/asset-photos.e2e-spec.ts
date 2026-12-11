import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import { access, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, In } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/main';
import { Asset } from './../src/modules/assets/entities/asset.entity';
import { AssetCategory } from './../src/modules/categories/entities/asset-category.entity';
import { User, UserRole } from './../src/modules/users/entities/user.entity';
import {
  JPEG_PHOTO,
  MISMATCHED_PHOTO,
  PNG_PHOTO,
  WEBP_PHOTO,
  WRONG_TYPE_PHOTO,
  oversizedPhoto,
  type PhotoFixture,
} from './fixtures/photos';

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: string[];
  };
}

interface AssetBody {
  id: string;
  name: string;
  photoPath: string;
  photoUrl: string;
}

interface AssetResponse {
  asset: AssetBody;
}

const PASSWORD = 'asset-photos-e2e-password';
const ALLOWED_ORIGIN = 'http://localhost:5173';
const UPLOADS_ROOT = path.resolve(process.env.UPLOADS_DIR ?? 'test-uploads');
const PHOTO_LOCATION = { lat: 24.7136, lng: 46.6753 };

jest.setTimeout(30000);

const createdEmails: string[] = [];
const categoryIds: string[] = [];
const assetIds: string[] = [];

function uniqueLabel(label: string): string {
  return `${label}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function uniqueName(label: string): string {
  return `zzz-asset-photos-${uniqueLabel(label)}`;
}

async function hash(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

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

function storedPhotoPath(relativePath: string): string {
  return path.join(UPLOADS_ROOT, relativePath);
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function assetFolders(): Promise<string[]> {
  try {
    return await readdir(path.join(UPLOADS_ROOT, 'assets'));
  } catch {
    return [];
  }
}

describe('Asset photos (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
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
    const email = `asset-photos-e2e-${uniqueLabel(role)}@example.com`;
    createdEmails.push(email);

    const repository = dataSource.getRepository(User);
    return repository.save(
      repository.create({
        name: `Asset photos ${role} user`,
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

  function uploadRequest(
    photo: PhotoFixture | undefined,
    name: string = uniqueName('photo'),
  ): request.Test {
    let builder = request(server())
      .post('/api/v1/assets')
      .set('Cookie', adminCookie)
      .set('Origin', ALLOWED_ORIGIN)
      .field('name', name)
      .field('categoryId', categoryId)
      .field('location', JSON.stringify(PHOTO_LOCATION));

    if (photo) {
      builder = builder.attach('photo', photo.buffer, {
        filename: photo.filename,
        contentType: photo.contentType,
      });
    }

    return builder;
  }

  async function createAsset(
    photo: PhotoFixture = JPEG_PHOTO,
  ): Promise<AssetBody> {
    const response = await uploadRequest(photo).expect(201);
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

    await Promise.all(
      assetIds.map((id) =>
        rm(path.join(UPLOADS_ROOT, 'assets', id), {
          recursive: true,
          force: true,
        }),
      ),
    );

    await app?.close();
  });

  it('stores each accepted image type under assets/<asset-id>/ with a photoUrl', async () => {
    for (const photo of [JPEG_PHOTO, PNG_PHOTO, WEBP_PHOTO]) {
      const asset = await createAsset(photo);

      expect(asset.photoPath).toMatch(
        new RegExp(`^assets/${asset.id}/[0-9a-f-]+\\.${photo.extension}$`),
      );
      expect(asset.photoUrl).toBe(`/assets/${asset.id}/photo`);
      expect(await fileExists(storedPhotoPath(asset.photoPath))).toBe(true);
    }
  });

  it('returns the stored photo with its content type', async () => {
    const asset = await createAsset(PNG_PHOTO);

    const response = await request(server())
      .get(`/api/v1/assets/${asset.id}/photo`)
      .set('Cookie', viewerCookie)
      .expect(200);

    expect(response.headers['content-type']).toContain('image/png');
    expect(Buffer.isBuffer(response.body)).toBe(true);
    expect((response.body as Buffer).equals(PNG_PHOTO.buffer)).toBe(true);
  });

  it('requires a session and returns 404 for an unknown asset', async () => {
    const asset = await createAsset();

    await request(server()).get(`/api/v1/assets/${asset.id}/photo`).expect(401);

    const response = await request(server())
      .get(`/api/v1/assets/${randomUUID()}/photo`)
      .set('Cookie', viewerCookie)
      .expect(404);

    expect((response.body as ErrorEnvelope).error.code).toBe('ASSET_NOT_FOUND');
  });

  it('returns 404 PHOTO_NOT_FOUND when the stored file is missing', async () => {
    const asset = await createAsset();
    await rm(storedPhotoPath(asset.photoPath), { force: true });

    const response = await request(server())
      .get(`/api/v1/assets/${asset.id}/photo`)
      .set('Cookie', viewerCookie)
      .expect(404);

    expect((response.body as ErrorEnvelope).error.code).toBe('PHOTO_NOT_FOUND');
  });

  it('rejects a create without a photo with 400 PHOTO_REQUIRED and saves nothing', async () => {
    const name = uniqueName('missing-photo');
    const foldersBefore = await assetFolders();
    const rowsBefore = await assets().count();

    const response = await uploadRequest(undefined, name).expect(400);

    expect((response.body as ErrorEnvelope).error.code).toBe('PHOTO_REQUIRED');
    expect(await assets().count()).toBe(rowsBefore);
    expect(await assets().count({ where: { name } })).toBe(0);
    expect(await assetFolders()).toHaveLength(foldersBefore.length);
  });

  it('rejects a wrong MIME type with 415 INVALID_PHOTO_TYPE and saves nothing', async () => {
    const name = uniqueName('wrong-type');
    const foldersBefore = await assetFolders();
    const rowsBefore = await assets().count();

    const response = await uploadRequest(WRONG_TYPE_PHOTO, name).expect(415);

    expect((response.body as ErrorEnvelope).error.code).toBe(
      'INVALID_PHOTO_TYPE',
    );
    expect(await assets().count()).toBe(rowsBefore);
    expect(await assets().count({ where: { name } })).toBe(0);
    expect(await assetFolders()).toHaveLength(foldersBefore.length);
  });

  it('rejects a file whose bytes do not match its MIME type with 415', async () => {
    const name = uniqueName('mismatched-bytes');
    const foldersBefore = await assetFolders();
    const rowsBefore = await assets().count();

    const response = await uploadRequest(MISMATCHED_PHOTO, name).expect(415);

    expect((response.body as ErrorEnvelope).error.code).toBe(
      'INVALID_PHOTO_TYPE',
    );
    expect(await assets().count()).toBe(rowsBefore);
    expect(await assets().count({ where: { name } })).toBe(0);
    expect(await assetFolders()).toHaveLength(foldersBefore.length);
  });

  it('rejects a file over 5 MiB with 413 PHOTO_TOO_LARGE and saves nothing', async () => {
    const name = uniqueName('too-large');
    const foldersBefore = await assetFolders();
    const rowsBefore = await assets().count();

    const response = await uploadRequest(oversizedPhoto(), name).expect(413);

    expect((response.body as ErrorEnvelope).error.code).toBe('PHOTO_TOO_LARGE');
    expect(await assets().count()).toBe(rowsBefore);
    expect(await assets().count({ where: { name } })).toBe(0);
    expect(await assetFolders()).toHaveLength(foldersBefore.length);
  });

  it('removes the previous file when a photo is replaced', async () => {
    const asset = await createAsset(JPEG_PHOTO);
    const previousFile = storedPhotoPath(asset.photoPath);
    expect(await fileExists(previousFile)).toBe(true);

    const response = await request(server())
      .patch(`/api/v1/assets/${asset.id}`)
      .set('Cookie', adminCookie)
      .set('Origin', ALLOWED_ORIGIN)
      .attach('photo', PNG_PHOTO.buffer, {
        filename: PNG_PHOTO.filename,
        contentType: PNG_PHOTO.contentType,
      })
      .expect(200);

    const updated = (response.body as AssetResponse).asset;
    expect(updated.photoPath).not.toBe(asset.photoPath);
    expect(updated.photoPath).toMatch(/\.png$/);
    expect(await fileExists(previousFile)).toBe(false);
    expect(await fileExists(storedPhotoPath(updated.photoPath))).toBe(true);

    const stored = await assets().findOneByOrFail({ id: asset.id });
    expect(stored.photoPath).toBe(updated.photoPath);
  });

  it('removes the stored file when the asset is deleted', async () => {
    const asset = await createAsset();
    const file = storedPhotoPath(asset.photoPath);
    expect(await fileExists(file)).toBe(true);

    await request(server())
      .delete(`/api/v1/assets/${asset.id}`)
      .set('Cookie', adminCookie)
      .set('Origin', ALLOWED_ORIGIN)
      .expect(204);

    expect(await fileExists(file)).toBe(false);
    expect(await assets().findOneBy({ id: asset.id })).toBeNull();
  });
});
