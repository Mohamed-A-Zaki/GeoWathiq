import 'reflect-metadata';

import {
  BadRequestException,
  Body,
  Controller,
  Get,
  INestApplication,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { Public } from '../../src/common/decorators/public.decorator';
import type { RequestWithContext } from '../../src/common/middleware/request-context';
import { appConfig } from '../../src/config/configuration';
import { validateEnv } from '../../src/config/env.validation';
import { HealthModule } from '../../src/health/health.module';
import { configureApp } from '../../src/main';

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: { field: string; code: string; message: string }[];
  };
}

class ValidationProbeDto {
  @IsString({ context: { code: 'TEST_NAME_INVALID' } })
  name: string;

  @IsOptional()
  @MaxLength(5)
  code?: string;
}

@Controller('validation-probe')
@Public()
class ValidationProbeController {
  @Post()
  create(@Body() dto: ValidationProbeDto): ValidationProbeDto {
    return dto;
  }

  @Patch()
  update(@Body() dto: ValidationProbeDto): ValidationProbeDto {
    return dto;
  }
}

@Controller('error-probe')
@Public()
class ErrorProbeController {
  @Get('boom')
  boom(): never {
    throw new Error(
      'SELECT * FROM users WHERE password_hash = $1; stack trace here',
    );
  }

  @Get('bad-request')
  badRequest(): never {
    throw new BadRequestException('SQL select from users');
  }

  @Get('custom')
  custom(): never {
    throw new NotFoundException({
      code: 'ASSET_NOT_FOUND',
      message: 'Asset not found',
    });
  }

  @Get('actor')
  actor(@Req() request: RequestWithContext): { ok: true } {
    request.user = {
      id: '0192f0c4-0000-7000-8000-000000000001',
      role: 'system_admin',
    };
    return { ok: true };
  }

  @Get('echo/:id')
  echo(@Param('id') id: string): { id: string } {
    return { id };
  }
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

function readRawLogs(logDir: string): string {
  try {
    return readdirSync(logDir)
      .filter((name) => name.endsWith('.log'))
      .map((name) => readFileSync(join(logDir, name), 'utf8'))
      .join('\n');
  } catch {
    return '';
  }
}

function linesForRequest(
  logDir: string,
  requestId: string,
): Record<string, unknown>[] {
  return readLogLines(logDir).filter((line) => line.requestId === requestId);
}

describe('Backend foundation API (e2e)', () => {
  let app: INestApplication<App>;
  let logDir: string;

  beforeAll(async () => {
    logDir = mkdtempSync(join(tmpdir(), 'geowathiq-foundation-logs-'));
    jest.replaceProperty(process, 'env', {
      ...process.env,
      LOG_DIR: logDir,
      ALLOWED_ORIGINS: 'http://localhost:5173,https://app.example.test',
    });

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ValidationProbeController, ErrorProbeController],
    })
      .overrideProvider(DataSource)
      .useValue({
        isInitialized: true,
        manager: {},
        initialize: () => Promise.resolve(),
        destroy: () => Promise.resolve(),
        query: () => Promise.resolve([{ '?column?': 1 }]),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    try {
      await app?.close();
    } finally {
      jest.restoreAllMocks();
      rmSync(logDir, { recursive: true, force: true });
    }
  });

  describe('health and baseline security headers', () => {
    it('GET /api/v1/health returns 200 { status: "ok", database: "up" } without secrets', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200);

      expect(response.body).toEqual({ status: 'ok', database: 'up' });
      const serialized = JSON.stringify(response.body);
      expect(serialized).not.toMatch(/stack|sql|select|password|secret/i);
      expect(response.headers['x-request-id']).toEqual(expect.any(String));
    });

    it('sets nosniff, referrer policy, frame denial, and restrictive CSP on API responses', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200);

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['referrer-policy']).toBe('same-origin');
      expect(response.headers['x-frame-options']).toBe('DENY');
      const csp = response.headers['content-security-policy'];
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain('tile.openstreetmap.org');
      expect(csp).toMatch(/script-src 'self'(;|$)/);
    });

    it('also applies security headers to error responses', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/does-not-exist')
        .expect(404);

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['referrer-policy']).toBe('same-origin');
      expect(response.headers['x-frame-options']).toBe('DENY');
      expect(response.headers['content-security-policy']).toContain(
        "frame-ancestors 'none'",
      );
    });
  });

  describe('CORS', () => {
    it('allows credentialed requests only from listed origins', async () => {
      const allowed = await request(app.getHttpServer())
        .get('/api/v1/health')
        .set('Origin', 'http://localhost:5173')
        .expect(200);

      expect(allowed.headers['access-control-allow-origin']).toBe(
        'http://localhost:5173',
      );
      expect(allowed.headers['access-control-allow-credentials']).toBe('true');

      const secondAllowed = await request(app.getHttpServer())
        .get('/api/v1/health')
        .set('Origin', 'https://app.example.test')
        .expect(200);

      expect(secondAllowed.headers['access-control-allow-origin']).toBe(
        'https://app.example.test',
      );

      const blocked = await request(app.getHttpServer())
        .get('/api/v1/health')
        .set('Origin', 'https://evil.example')
        .expect(200);

      expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('answers preflight only for listed origins', async () => {
      const allowed = await request(app.getHttpServer())
        .options('/api/v1/validation-probe')
        .set('Origin', 'http://localhost:5173')
        .set('Access-Control-Request-Method', 'POST')
        .expect(204);

      expect(allowed.headers['access-control-allow-origin']).toBe(
        'http://localhost:5173',
      );

      const blocked = await request(app.getHttpServer())
        .options('/api/v1/validation-probe')
        .set('Origin', 'https://evil.example')
        .set('Access-Control-Request-Method', 'POST');

      expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('CSRF origin check', () => {
    it('allows a state-changing request from a listed Origin and logs clean success', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/validation-probe')
        .set('Origin', 'http://localhost:5173')
        .send({ name: 'Ali' })
        .expect(201);

      expect(response.body).toEqual({ name: 'Ali' });
    });

    it('accepts a listed Referer when Origin is absent', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/validation-probe')
        .set('Referer', 'http://localhost:5173/assets/1')
        .send({ name: 'Ali' })
        .expect(201);

      expect(response.body).toEqual({ name: 'Ali' });
    });

    it('rejects missing Origin/Referer with 403 CSRF_ORIGIN_REJECTED', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/validation-probe')
        .send({ name: 'Ali' })
        .expect(403);

      const body = response.body as ErrorEnvelope;
      expect(body.error.code).toBe('CSRF_ORIGIN_REJECTED');
      expect(JSON.stringify(body)).not.toMatch(/stack|select/i);

      const requestId = response.headers['x-request-id'];
      const lines = linesForRequest(logDir, requestId);
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({
        level: 'warn',
        event: 'csrf_origin_rejected',
        category: 'security',
        requestId,
        method: 'POST',
        statusCode: 403,
        errorCode: 'CSRF_ORIGIN_REJECTED',
      });
      expect(typeof lines[0].durationMs).toBe('number');
      expect(lines[0].timestamp).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
      );
    });

    it('rejects an unlisted Origin and a null Origin with 403', async () => {
      const foreign = await request(app.getHttpServer())
        .patch('/api/v1/validation-probe')
        .set('Origin', 'https://evil.example')
        .send({ name: 'Ali' })
        .expect(403);

      expect((foreign.body as ErrorEnvelope).error.code).toBe(
        'CSRF_ORIGIN_REJECTED',
      );

      const nullOrigin = await request(app.getHttpServer())
        .post('/api/v1/validation-probe')
        .set('Origin', 'null')
        .send({ name: 'Ali' })
        .expect(403);

      expect((nullOrigin.body as ErrorEnvelope).error.code).toBe(
        'CSRF_ORIGIN_REJECTED',
      );
    });
  });

  describe('validation and error envelope', () => {
    it('returns 400 VALIDATION_FAILED with field-level codes and no secret echo', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/validation-probe')
        .set('Origin', 'http://localhost:5173')
        .send({
          code: 'too-long-code',
          extra: 'unknown-field',
          password: 'SuperSecret!123',
        })
        .expect(400);

      const body = response.body as ErrorEnvelope;
      expect(body.error.code).toBe('VALIDATION_FAILED');
      expect(body.error.message).toBe('Validation failed');
      expect(Array.isArray(body.error.details)).toBe(true);

      const details = body.error.details ?? [];
      for (const detail of details) {
        expect(typeof detail.field).toBe('string');
        expect(typeof detail.code).toBe('string');
        expect(typeof detail.message).toBe('string');
        expect(detail.code).toMatch(/^[A-Z][A-Z0-9_]*$/);
      }

      const byField = new Map(details.map((detail) => [detail.field, detail]));
      expect(byField.get('name')).toMatchObject({
        field: 'name',
        code: 'TEST_NAME_INVALID',
      });
      expect(byField.get('code')).toMatchObject({
        field: 'code',
        code: 'CODE_LENGTH',
      });
      expect(byField.get('extra')).toMatchObject({
        field: 'extra',
        code: 'UNKNOWN_FIELD',
      });
      expect(byField.get('password')).toMatchObject({
        field: 'password',
        code: 'UNKNOWN_FIELD',
      });

      const serialized = JSON.stringify(response.body);
      expect(serialized).not.toContain('SuperSecret!123');
      expect(serialized).not.toMatch(/select\s|from\s+users|stack trace/i);
    });

    it('returns the envelope for unknown routes without internals', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/unknown-route')
        .expect(404);

      expect(response.body).toEqual({
        error: { code: 'NOT_FOUND', message: 'Not found' },
      });
      expect(JSON.stringify(response.body)).not.toMatch(/stack|sql/i);
    });

    it('hides stack traces and SQL for unexpected 500 errors', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/error-probe/boom')
        .expect(500);

      expect(response.body).toEqual({
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Internal server error',
        },
      });
      const serialized = JSON.stringify(response.body);
      expect(serialized).not.toMatch(/select|users|password_hash|stack/i);

      const requestId = response.headers['x-request-id'];
      const lines = linesForRequest(logDir, requestId);
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({
        level: 'error',
        requestId,
        method: 'GET',
        route: '/api/v1/error-probe/boom',
        statusCode: 500,
        errorCode: 'INTERNAL_SERVER_ERROR',
      });
    });

    it('replaces raw HttpException messages with safe fallback text', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/error-probe/bad-request')
        .expect(400);

      expect(response.body).toEqual({
        error: { code: 'BAD_REQUEST', message: 'Bad request' },
      });
      expect(JSON.stringify(response.body)).not.toMatch(/sql|select/i);
    });

    it('preserves explicit error envelopes from application code', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/error-probe/custom')
        .expect(404);

      expect(response.body).toEqual({
        error: { code: 'ASSET_NOT_FOUND', message: 'Asset not found' },
      });
    });
  });

  describe('structured request logging', () => {
    it('writes one JSON line with UTC timestamp, level, request id, method, route template, status, duration, and error code', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/health?token=query-secret-value')
        .expect(200);

      const requestId = response.headers['x-request-id'];
      const lines = linesForRequest(logDir, requestId);
      expect(lines).toHaveLength(1);

      const line = lines[0];
      expect(line.timestamp).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
      );
      expect(line.level).toBe('info');
      expect(line.event).toBe('http_request');
      expect(line.requestId).toBe(requestId);
      expect(line.method).toBe('GET');
      expect(line.route).toBe('/api/v1/health');
      expect(line.statusCode).toBe(200);
      expect(typeof line.durationMs).toBe('number');
      expect(line.durationMs as number).toBeGreaterThanOrEqual(0);
      expect(line.errorCode).toBeNull();
      expect(line).not.toHaveProperty('body');
      expect(readRawLogs(logDir)).not.toContain('query-secret-value');
    });

    it('logs actor id and role when authenticated state is present', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/error-probe/actor')
        .expect(200);

      const requestId = response.headers['x-request-id'];
      const lines = linesForRequest(logDir, requestId);
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({
        actorId: '0192f0c4-0000-7000-8000-000000000001',
        actorRole: 'system_admin',
      });
    });

    it('logs the route template instead of concrete path params or query strings', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/error-probe/echo/abc123?secret=qs-secret-value')
        .expect(200);

      expect(response.body).toEqual({ id: 'abc123' });
      const requestId = response.headers['x-request-id'];
      const lines = linesForRequest(logDir, requestId);
      expect(lines).toHaveLength(1);
      expect(lines[0].route).toBe('/api/v1/error-probe/echo/:id');
      expect(JSON.stringify(lines[0])).not.toContain('abc123');
      expect(readRawLogs(logDir)).not.toContain('qs-secret-value');
    });

    it('logs failures with level warn and the error code, never body/cookie/JWT values', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/validation-probe')
        .set('Origin', 'http://localhost:5173')
        .set('Cookie', 'gw_session=super-cookie-value')
        .set('Authorization', 'Bearer aaa.bbb.ccc')
        .send({ name: 42, password: 'LeakMeNot!987' })
        .expect(400);

      const requestId = response.headers['x-request-id'];
      const lines = linesForRequest(logDir, requestId);
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({
        level: 'warn',
        method: 'POST',
        route: '/api/v1/validation-probe',
        statusCode: 400,
        errorCode: 'VALIDATION_FAILED',
      });

      const rawLogs = readRawLogs(logDir);
      expect(rawLogs).not.toContain('LeakMeNot!987');
      expect(rawLogs).not.toContain('super-cookie-value');
      expect(rawLogs).not.toContain('aaa.bbb.ccc');
    });

    it('keeps every log file line valid JSON', () => {
      const names = readdirSync(logDir).filter((name) => name.endsWith('.log'));
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) {
        const content = readFileSync(join(logDir, name), 'utf8');
        for (const line of content.split('\n').filter(Boolean)) {
          expect(() => {
            JSON.parse(line);
          }).not.toThrow();
        }
      }
    });
  });

  describe('OpenAPI documentation', () => {
    it('serves the OpenAPI document outside production', async () => {
      await request(app.getHttpServer()).get('/api/docs').expect(200);

      const response = await request(app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);
      const document = response.body as { paths: Record<string, unknown> };
      expect(Object.keys(document.paths)).toContain('/api/v1/health');
    });

    it('does not serve OpenAPI docs in production', async () => {
      const previousNodeEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      let productionApp: INestApplication<App> | undefined;

      try {
        const moduleFixture = await Test.createTestingModule({
          imports: [
            ConfigModule.forRoot({
              isGlobal: true,
              cache: true,
              ignoreEnvFile: true,
              load: [appConfig],
              validate: validateEnv,
            }),
            HealthModule,
          ],
        }).compile();

        productionApp = moduleFixture.createNestApplication();
        configureApp(productionApp);
        await productionApp.init();

        await request(productionApp.getHttpServer())
          .get('/api/docs')
          .expect(404);
      } finally {
        await productionApp?.close();
        process.env.NODE_ENV = previousNodeEnv ?? 'test';
      }
    });
  });
});
