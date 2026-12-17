import 'reflect-metadata';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { parseDatabaseUrl } from '../config/env.validation';
import { buildDatabaseOptions } from './typeorm.config';

// Only used to construct the inert data source when configuration is invalid;
// any attempt to use it (CLI setOptions/initialize or seed initialize) throws
// the captured configuration error before a connection could be attempted.
const INERT_DATABASE_URL = 'postgres://invalid:invalid@127.0.0.1:1/invalid';

class InvalidConfigurationDataSource extends DataSource {
  constructor(
    private readonly configurationError: string,
    options: DataSourceOptions,
  ) {
    super(options);
  }

  override setOptions(): this {
    throw new Error(this.configurationError);
  }

  override initialize(): Promise<this> {
    throw new Error(this.configurationError);
  }
}

function createCliDataSource(): DataSource {
  let databaseUrl: string;

  try {
    databaseUrl = parseDatabaseUrl(process.env);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Invalid environment configuration: DATABASE_URL is invalid';
    return new InvalidConfigurationDataSource(
      message,
      buildDatabaseOptions(__dirname, INERT_DATABASE_URL),
    );
  }

  return new DataSource(buildDatabaseOptions(__dirname, databaseUrl));
}

/**
 * Data source used by the TypeORM CLI (`migration:run`, `migration:revert`,
 * `migration:generate`, `migration:show`) and the seed command. The runtime
 * uses the same options through `DatabaseModule`; schema changes are only
 * applied by migrations. `DATABASE_URL` is validated through the shared
 * configuration parser before any connection is attempted.
 */
export const AppDataSource = createCliDataSource();
