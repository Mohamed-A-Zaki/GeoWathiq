import 'reflect-metadata';

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { databaseConfig } from '../../src/config/database.config';
import { configureApp } from '../../src/main';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from './helpers/test-database';

interface DataSourceStub {
  isInitialized: boolean;
  manager: Record<string, never>;
  initialize: jest.Mock;
  destroy: jest.Mock;
  query: jest.Mock;
}

async function createApp(
  databaseUrl: string,
  dataSourceStub?: DataSourceStub,
): Promise<INestApplication<App>> {
  const previousDatabaseUrl = process.env.DATABASE_URL;
  process.env.DATABASE_URL = databaseUrl;

  try {
    let moduleBuilder = Test.createTestingModule({
      imports: [AppModule],
    });

    if (dataSourceStub) {
      moduleBuilder = moduleBuilder
        .overrideProvider(DataSource)
        .useValue(dataSourceStub);
    }

    const moduleFixture = await moduleBuilder.compile();
    const app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    return app;
  } finally {
    if (previousDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = previousDatabaseUrl;
    }
  }
}

describe('Health endpoint with local PostgreSQL/PostGIS', () => {
  let testDatabaseUrl: string;
  let app: INestApplication<App> | undefined;

  beforeAll(async () => {
    testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);
    app = await createApp(testDatabaseUrl);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('connects TypeORM at startup and returns 200 with database up and no credentials', async () => {
    const response = await request(app!.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(response.body).toEqual({ status: 'ok', database: 'up' });

    const serialized = JSON.stringify(response.body);
    expect(serialized).not.toMatch(/postgres(ql)?:\/\//i);
    expect(serialized).not.toMatch(/password|secret|stack|select/i);

    const dataSource = app!.get(DataSource);
    expect(dataSource.isInitialized).toBe(true);
    await expect(dataSource.query('SELECT 1')).resolves.toBeDefined();
  });
});

describe('Health endpoint without a reachable database', () => {
  it('starts with an unreachable database and returns 503 degraded within the health timeout without leaking details', async () => {
    const secret = 'unreachable-db-secret-value';
    const unreachableUrl = `postgres://geowathiq:${secret}@127.0.0.1:1/geowathiq_test`;
    const app = await createApp(unreachableUrl);

    try {
      const startedAt = Date.now();
      const response = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(503);
      const elapsedMs = Date.now() - startedAt;

      expect(response.body).toEqual({
        status: 'degraded',
        database: 'down',
      });
      expect(elapsedMs).toBeLessThan(
        databaseConfig.healthCheckTimeoutMs + 1_000,
      );

      const serialized = JSON.stringify(response.body);
      expect(serialized).not.toContain(secret);
      expect(serialized).not.toContain('127.0.0.1');
      expect(serialized).not.toMatch(/ECONNREFUSED|password|select|stack/i);
    } finally {
      await app.close();
    }
  });

  it('returns 503 degraded without leaking details when a connection query fails after startup', async () => {
    const secret = 'lost-connection-secret-value';
    const stub: DataSourceStub = {
      isInitialized: true,
      manager: {},
      initialize: jest.fn().mockResolvedValue(undefined),
      destroy: jest.fn().mockResolvedValue(undefined),
      query: jest
        .fn()
        .mockRejectedValue(
          new Error(
            `connect ECONNREFUSED postgres://geowathiq:${secret}@127.0.0.1:5432/geowathiq`,
          ),
        ),
    };
    const app = await createApp(
      `postgres://geowathiq:${secret}@127.0.0.1:5432/geowathiq`,
      stub,
    );

    try {
      const response = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(503);

      expect(response.body).toEqual({
        status: 'degraded',
        database: 'down',
      });
      const serialized = JSON.stringify(response.body);
      expect(serialized).not.toContain(secret);
      expect(serialized).not.toMatch(/ECONNREFUSED|postgres|select|stack/i);
    } finally {
      await app.close();
    }
  });

  it('recovers on a later health check once the database becomes reachable', async () => {
    const stub: DataSourceStub = {
      isInitialized: false,
      manager: {},
      initialize: jest
        .fn()
        .mockRejectedValueOnce(
          Object.assign(new Error('connect ECONNREFUSED'), {
            code: 'ECONNREFUSED',
          }),
        )
        .mockImplementationOnce(() => {
          stub.isInitialized = true;
          return Promise.resolve();
        }),
      destroy: jest.fn().mockResolvedValue(undefined),
      query: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    };
    const app = await createApp(
      'postgres://user:pass@127.0.0.1:1/geowathiq_test',
      stub,
    );

    try {
      const response = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200);

      expect(response.body).toEqual({ status: 'ok', database: 'up' });
      expect(stub.initialize).toHaveBeenCalledTimes(2);
      expect(stub.query).toHaveBeenCalledWith('SELECT 1');
    } finally {
      await app.close();
    }
  });

  it('bounds a hanging database check by the configured health timeout', async () => {
    const stub: DataSourceStub = {
      isInitialized: true,
      manager: {},
      initialize: jest.fn().mockResolvedValue(undefined),
      destroy: jest.fn().mockResolvedValue(undefined),
      query: jest.fn(() => new Promise(() => undefined)),
    };
    const app = await createApp(
      'postgres://user:pass@127.0.0.1:5432/geowathiq_test',
      stub,
    );

    try {
      const startedAt = Date.now();
      const response = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(503);
      const elapsedMs = Date.now() - startedAt;

      expect(response.body).toEqual({
        status: 'degraded',
        database: 'down',
      });
      expect(elapsedMs).toBeGreaterThanOrEqual(
        databaseConfig.healthCheckTimeoutMs - 200,
      );
      expect(elapsedMs).toBeLessThan(
        databaseConfig.healthCheckTimeoutMs + 1_000,
      );
    } finally {
      await app.close();
    }
  });
});
