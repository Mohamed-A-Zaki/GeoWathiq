import { DataSource } from 'typeorm';
import { databaseConfig } from '../../../src/config/database.config';
import { validateDatabaseUrl } from '../../../src/config/env.validation';

function errorCode(error: unknown): string {
  if (error !== null && typeof error === 'object') {
    const candidate = error as { code?: unknown };
    if (typeof candidate.code === 'string' && candidate.code.length > 0) {
      return candidate.code;
    }
  }
  return 'connection failed';
}

/**
 * Database integration tests never fall back to `DATABASE_URL`: they require
 * an explicit `TEST_DATABASE_URL` and validate it with the shared URL parser.
 */
export function requireTestDatabaseUrl(
  env: NodeJS.ProcessEnv = process.env,
): string {
  return validateDatabaseUrl(env.TEST_DATABASE_URL, 'TEST_DATABASE_URL');
}

/**
 * Verifies that `TEST_DATABASE_URL` points at a reachable PostgreSQL database
 * with the PostGIS extension installed, failing with a clear, secret-free
 * message when it does not.
 */
export async function assertTestDatabaseReady(
  url: string = requireTestDatabaseUrl(),
): Promise<void> {
  const dataSource = new DataSource({
    type: 'postgres',
    url,
    extra: {
      connectionTimeoutMillis: databaseConfig.connectTimeoutMs,
    },
  });

  try {
    try {
      await dataSource.initialize();
      await dataSource.query('SELECT 1');
    } catch (error) {
      throw new Error(
        `TEST_DATABASE_URL database is not reachable (${errorCode(error)})`,
      );
    }

    let hasPostgis = false;
    try {
      const rows = await dataSource.query<Array<{ available?: unknown }>>(
        "SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'postgis') AS available",
      );
      hasPostgis =
        Array.isArray(rows) && rows.some((row) => row.available === true);
    } catch (error) {
      throw new Error(
        `Could not verify PostGIS availability on TEST_DATABASE_URL (${errorCode(error)})`,
      );
    }

    if (!hasPostgis) {
      throw new Error(
        'TEST_DATABASE_URL database does not have the PostGIS extension installed',
      );
    }
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy().catch(() => undefined);
    }
  }
}
