import 'reflect-metadata';

import {
  Body,
  Controller,
  INestApplication,
  Module,
  Post,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsString } from 'class-validator';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { Public } from './../src/common/decorators/public.decorator';
import type { ApiErrorBody } from './../src/common/errors/api-error';
import { configureApp } from './../src/main';

class EchoDto {
  @IsString()
  name: string;
}

interface OpenApiDocument {
  paths: Record<string, unknown>;
}

@Controller('validation-probe')
@Public()
class ValidationProbeController {
  @Post()
  echo(@Body() dto: EchoDto): EchoDto {
    return dto;
  }
}

@Module({ controllers: [ValidationProbeController] })
class ValidationProbeModule {}

describe('Platform surface (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      ALLOWED_ORIGINS: 'http://localhost:5173',
    });
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule, ValidationProbeModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    try {
      await app?.close();
    } finally {
      jest.restoreAllMocks();
    }
  });

  it('reports a healthy API and reachable database', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect({ status: 'ok', database: 'up' });
  });

  it('serves the OpenAPI document with versioned endpoints', async () => {
    await request(app.getHttpServer()).get('/api/docs').expect(200);

    const response = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    const document = response.body as OpenApiDocument;

    expect(Object.keys(document.paths)).toContain('/api/v1/health');
  });

  it('returns the error envelope for an unknown route', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/unknown-route')
      .expect(404);

    const body = response.body as ApiErrorBody;

    expect(body.error.code).toBe('NOT_FOUND');
    expect(typeof body.error.message).toBe('string');
  });

  it('returns a 400 error envelope with details for an invalid DTO', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/validation-probe')
      .set('Origin', 'http://localhost:5173')
      .send({ name: 123 })
      .expect(400);

    const body = response.body as ApiErrorBody;

    expect(body.error.code).toBe('VALIDATION_FAILED');
    expect(body.error.message).toBe('Validation failed');
    expect(body.error.details).toMatchObject([
      { field: 'name', code: 'NAME_INVALID' },
    ]);
    expect(body.error.details?.[0].message).toMatch(/\S/);
  });

  it('rejects unknown properties on a DTO', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/validation-probe')
      .set('Origin', 'http://localhost:5173')
      .send({ name: 'ok', extra: true })
      .expect(400);

    const body = response.body as ApiErrorBody;

    expect(body.error.code).toBe('VALIDATION_FAILED');
    expect(body.error.details).toMatchObject([
      { field: 'extra', code: 'UNKNOWN_FIELD' },
    ]);
    expect(body.error.details?.[0].message).toMatch(/\S/);
  });
});
