import { DataSource } from 'typeorm';
import { InitialSchema1797498845268 } from '../../../src/database/migrations/1797498845268-InitialSchema';

/**
 * Resets the disposable `TEST_DATABASE_URL` database to a freshly migrated
 * schema so dashboard API tests run against the real constraints, PostGIS
 * column, and indexes.
 */
export async function prepareFreshMigratedDatabase(
  databaseUrl: string,
): Promise<void> {
  const cleanupDataSource = new DataSource({
    type: 'postgres',
    url: databaseUrl,
    entities: [],
    migrations: [],
  });
  await cleanupDataSource.initialize();
  try {
    await cleanupDataSource.query(
      `DROP TABLE IF EXISTS "assets", "asset_categories", "users", "migrations", "revert_sentinel" CASCADE`,
    );
    await cleanupDataSource.query(
      `DROP SEQUENCE IF EXISTS "asset_number_seq" CASCADE`,
    );
    await cleanupDataSource.query(
      `DROP TYPE IF EXISTS "asset_status", "account_status", "user_role" CASCADE`,
    );
  } finally {
    await cleanupDataSource.destroy();
  }

  const migrationDataSource = new DataSource({
    type: 'postgres',
    url: databaseUrl,
    entities: [],
    migrations: [InitialSchema1797498845268],
  });
  await migrationDataSource.initialize();
  try {
    await migrationDataSource.runMigrations({ transaction: 'all' });
  } finally {
    await migrationDataSource.destroy();
  }
}
