import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import type { DataSourceOptions } from 'typeorm';
import { databaseConfig } from '../config/database.config';

/**
 * Shared TypeORM options for the Nest runtime and the migration CLI.
 * `databaseDir` is the `database/` folder (source or compiled output).
 */
export function buildDatabaseOptions(
  databaseDir: string,
  databaseUrl: string,
): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    entities: [`${databaseDir}/../modules/**/*.entity{.ts,.js}`],
    migrations: [`${databaseDir}/migrations/*{.ts,.js}`],
    synchronize: false,
    migrationsRun: false,
    extra: {
      connectionTimeoutMillis: databaseConfig.connectTimeoutMs,
    },
  };
}

/**
 * Nest runtime options. Initialization is manual so the API can start while
 * PostgreSQL is unreachable and report the outage through `/api/v1/health`
 * instead of failing startup.
 */
export function buildRuntimeDatabaseOptions(
  databaseDir: string,
  databaseUrl: string,
): TypeOrmModuleOptions {
  return {
    ...buildDatabaseOptions(databaseDir, databaseUrl),
    manualInitialization: true,
  };
}
