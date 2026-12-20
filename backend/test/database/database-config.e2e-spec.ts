import { resolve } from 'node:path';
import { databaseConfig } from '../../src/config/database.config';
import {
  parseDatabaseUrl,
  validateDatabaseUrl,
} from '../../src/config/env.validation';
import {
  buildDatabaseOptions,
  buildRuntimeDatabaseOptions,
} from '../../src/database/typeorm.config';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from './helpers/test-database';

describe('Database configuration and test database helper', () => {
  it('uses fixed typed 2,000 ms connect and health-check timeouts', () => {
    expect(databaseConfig).toEqual({
      connectTimeoutMs: 2_000,
      healthCheckTimeoutMs: 2_000,
    });
  });

  it('builds Postgres TypeORM options with bounded connect timeout and CLI-safe defaults', () => {
    const databaseDir = resolve(__dirname, '../../src/database');
    const options = buildDatabaseOptions(
      databaseDir,
      'postgres://user:pass@localhost:5432/geowathiq_test',
    );

    expect(options).toMatchObject({
      type: 'postgres',
      url: 'postgres://user:pass@localhost:5432/geowathiq_test',
      synchronize: false,
      migrationsRun: false,
      extra: { connectionTimeoutMillis: 2_000 },
    });
    expect(options.entities).toEqual([
      `${databaseDir}/../modules/**/*.entity{.ts,.js}`,
    ]);
    expect(options.migrations).toEqual([
      `${databaseDir}/migrations/*{.ts,.js}`,
    ]);

    const runtimeOptions = buildRuntimeDatabaseOptions(
      databaseDir,
      'postgres://user:pass@localhost:5432/geowathiq_test',
    );
    expect(runtimeOptions).toMatchObject({
      type: 'postgres',
      manualInitialization: true,
      synchronize: false,
      migrationsRun: false,
    });
  });

  it('validates DATABASE_URL through the shared parser without echoing secrets', () => {
    const secret = 'url-validation-secret-never-echo';
    const valid = '  postgres://user:pass@localhost:5432/geowathiq  ';

    expect(parseDatabaseUrl({ DATABASE_URL: valid })).toBe(valid.trim());
    expect(() => parseDatabaseUrl({})).toThrow(
      /Invalid environment configuration: DATABASE_URL is required/,
    );
    expect(() =>
      parseDatabaseUrl({
        DATABASE_URL: `mysql://user:${secret}@localhost:3306/geowathiq`,
      }),
    ).toThrow(
      /Invalid environment configuration: DATABASE_URL must be a valid PostgreSQL connection URL/,
    );

    try {
      parseDatabaseUrl({
        DATABASE_URL: `mysql://user:${secret}@localhost:3306/geowathiq`,
      });
    } catch (error) {
      expect(String(error)).not.toContain(secret);
    }

    expect(() => validateDatabaseUrl(undefined, 'TEST_DATABASE_URL')).toThrow(
      'TEST_DATABASE_URL is required',
    );
    expect(() =>
      validateDatabaseUrl(
        `mysql://user:${secret}@localhost:3306/geowathiq`,
        'TEST_DATABASE_URL',
      ),
    ).toThrow('TEST_DATABASE_URL must be a valid PostgreSQL connection URL');
  });

  it('requires an explicit TEST_DATABASE_URL', () => {
    expect(() => requireTestDatabaseUrl({})).toThrow(
      'TEST_DATABASE_URL is required',
    );
    expect(() =>
      requireTestDatabaseUrl({
        TEST_DATABASE_URL: '   ',
      }),
    ).toThrow('TEST_DATABASE_URL is required');
  });

  it('fails clearly and without credentials when PostgreSQL is unreachable', async () => {
    const secret = 'unreachable-test-db-secret';
    const unreachable = `postgres://geowathiq:${secret}@127.0.0.1:1/geowathiq_test`;

    await expect(assertTestDatabaseReady(unreachable)).rejects.toThrow(
      /TEST_DATABASE_URL database is not reachable/,
    );

    try {
      await assertTestDatabaseReady(unreachable);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(message).not.toContain(secret);
      expect(message).not.toContain('postgres://');
    }
  });
});
