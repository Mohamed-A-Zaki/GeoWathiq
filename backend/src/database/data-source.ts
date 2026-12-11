import 'reflect-metadata';
import { DataSource, type DataSourceOptions } from 'typeorm';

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
  };
}

/**
 * Data source used by the TypeORM CLI (`migration:run`, `migration:revert`,
 * `migration:generate`). The runtime uses the same options through
 * `TypeOrmModule.forRootAsync`; schema changes are only applied by migrations.
 */
export const AppDataSource = new DataSource(
  buildDatabaseOptions(__dirname, process.env.DATABASE_URL ?? ''),
);
