import 'reflect-metadata';

import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AuthGuard } from '../../src/common/guards/auth.guard';
import { RolesGuard } from '../../src/common/guards/roles.guard';
import {
  SESSION_AUTHENTICATOR,
  type SessionAuthenticationResult,
  type SessionAuthenticator,
} from '../../src/common/guards/session-authenticator';
import { appConfig } from '../../src/config/configuration';
import { validateEnv } from '../../src/config/env.validation';
import { configureApp } from '../../src/main';
import { StorageModule } from '../../src/modules/storage/storage.module';
import {
  STORAGE_SERVICE,
  type StorageService,
} from '../../src/modules/storage/storage.service';

const SESSION_TOKEN = 'valid-photo-session-token';
const AUTH_USER = {
  id: '0192f0c4-0000-7000-8000-000000000001',
  name: 'Test Administrator',
  username: 'tester',
  role: 'system_admin' as const,
  status: 'active' as const,
};
const JPEG_HEADER = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const PNG_HEADER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const JPEG_MARKER = 'PHOTO_API_SECRET_BYTES_JPEG_7C1B';
const PNG_MARKER = 'PHOTO_API_SECRET_BYTES_PNG_4A2D';
const OUTSIDE_MARKER = 'OUTSIDE_SECRET_FILE_BYTES_8E5F';

const authenticator: SessionAuthenticator = {
  authenticate(token: string): Promise<SessionAuthenticationResult> {
    if (token === SESSION_TOKEN) {
      return Promise.resolve({ authenticated: true, user: AUTH_USER });
    }
    return Promise.resolve({ authenticated: false, reason: 'invalid_token' });
  },
};

function readLogs(logDir: string): string {
  try {
    return readdirSync(logDir)
      .filter((name) => name.endsWith('.log'))
      .map((name) => readFileSync(join(logDir, name), 'utf8'))
      .join('\n');
  } catch {
    return '';
  }
}

async function buildApp(): Promise<INestApplication<App>> {
  const moduleFixture = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        cache: true,
        ignoreEnvFile: true,
        load: [appConfig],
        validate: validateEnv,
      }),
      StorageModule,
    ],
    providers: [
      { provide: SESSION_AUTHENTICATOR, useValue: authenticator },
      { provide: APP_GUARD, useClass: AuthGuard },
      { provide: APP_GUARD, useClass: RolesGuard },
    ],
  }).compile();

  const app = moduleFixture.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

describe('GET /api/v1/photos/:key', () => {
  let app: INestApplication<App>;
  let storage: StorageService;
  let rootDir: string;
  let logDir: string;
  let jpegBytes: Buffer;
  let pngBytes: Buffer;
  let jpegKey: string;
  let pngKey: string;

  beforeAll(async () => {
    rootDir = mkdtempSync(join(tmpdir(), 'geowathiq-photos-api-'));
    process.env.UPLOADS_DIR = join(rootDir, 'uploads');
    logDir = join(rootDir, 'logs');
    process.env.LOG_DIR = logDir;

    app = await buildApp();
    storage = app.get<StorageService>(STORAGE_SERVICE);

    jpegBytes = Buffer.concat([JPEG_HEADER, Buffer.from(JPEG_MARKER)]);
    pngBytes = Buffer.concat([PNG_HEADER, Buffer.from(PNG_MARKER)]);

    const savedJpeg = await storage.savePhoto({
      originalname: 'client-name.jpg',
      buffer: jpegBytes,
    });
    const savedPng = await storage.savePhoto({
      originalname: 'client-name.png',
      buffer: pngBytes,
    });
    if (!savedJpeg || !savedPng) {
      throw new Error('Expected stored photo keys');
    }
    jpegKey = savedJpeg;
    pngKey = savedPng;
  });

  afterAll(async () => {
    await app.close();
    rmSync(rootDir, { recursive: true, force: true });
  });

  it('streams stored JPEG bytes to an authenticated request with safe headers', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/photos/${jpegKey}`)
      .set('Cookie', `gw_session=${SESSION_TOKEN}`)
      .expect(200);

    expect(response.headers['content-type']).toBe('image/jpeg');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['cache-control']).toBe('private, max-age=300');
    expect(Number(response.headers['content-length'])).toBe(jpegBytes.length);
    expect(Buffer.isBuffer(response.body)).toBe(true);
    expect((response.body as Buffer).equals(jpegBytes)).toBe(true);
  });

  it('streams stored PNG bytes with the stored image content type', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/photos/${pngKey}`)
      .set('Cookie', `gw_session=${SESSION_TOKEN}`)
      .expect(200);

    expect(response.headers['content-type']).toBe('image/png');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['cache-control']).toBe('private, max-age=300');
    expect(Buffer.isBuffer(response.body)).toBe(true);
    expect((response.body as Buffer).equals(pngBytes)).toBe(true);
  });

  it('returns 401 UNAUTHORIZED without a valid session', async () => {
    const anonymous = await request(app.getHttpServer())
      .get(`/api/v1/photos/${jpegKey}`)
      .expect(401);
    expect(anonymous.body).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });

    const invalidSession = await request(app.getHttpServer())
      .get(`/api/v1/photos/${jpegKey}`)
      .set('Cookie', 'gw_session=not-a-valid-session')
      .expect(401);
    expect(invalidSession.body).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
  });

  it('returns 404 PHOTO_NOT_FOUND for an unknown key, invalid key, and traversal attempt', async () => {
    const unknown = await request(app.getHttpServer())
      .get(`/api/v1/photos/${'a'.repeat(64)}.jpg`)
      .set('Cookie', `gw_session=${SESSION_TOKEN}`)
      .expect(404);
    expect(unknown.body).toEqual({
      error: { code: 'PHOTO_NOT_FOUND', message: 'Photo not found' },
    });

    const invalid = await request(app.getHttpServer())
      .get('/api/v1/photos/not-a-valid-key')
      .set('Cookie', `gw_session=${SESSION_TOKEN}`)
      .expect(404);
    expect(invalid.body).toEqual({
      error: { code: 'PHOTO_NOT_FOUND', message: 'Photo not found' },
    });

    writeFileSync(
      join(rootDir, 'outside-secret.jpg'),
      Buffer.concat([JPEG_HEADER, Buffer.from(OUTSIDE_MARKER)]),
    );
    const traversal = await request(app.getHttpServer())
      .get(`/api/v1/photos/${encodeURIComponent('../../outside-secret.jpg')}`)
      .set('Cookie', `gw_session=${SESSION_TOKEN}`)
      .expect(404);
    expect(JSON.stringify(traversal.body)).not.toContain(OUTSIDE_MARKER);
    expect(traversal.body).toEqual({
      error: { code: 'PHOTO_NOT_FOUND', message: 'Photo not found' },
    });
  });

  it('logs requests with the route template and never logs photo bytes or keys', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/photos/${jpegKey}`)
      .set('Cookie', `gw_session=${SESSION_TOKEN}`)
      .expect(200);
    const requestId = response.headers['x-request-id'];
    expect(typeof requestId).toBe('string');

    const raw = readLogs(logDir);
    expect(raw).toContain('/api/v1/photos/:key');
    expect(raw).not.toContain(jpegKey);
    expect(raw).not.toContain(pngKey);
    expect(raw).not.toContain(JPEG_MARKER);
    expect(raw).not.toContain(PNG_MARKER);
    expect(raw).not.toContain(OUTSIDE_MARKER);

    const lines = raw
      .split('\n')
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    const requestLine = lines.find((line) => line.requestId === requestId);
    expect(requestLine).toMatchObject({
      event: 'http_request',
      method: 'GET',
      route: '/api/v1/photos/:key',
      statusCode: 200,
      actorId: AUTH_USER.id,
    });
  });
});
