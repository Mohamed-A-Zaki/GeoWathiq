import { DataSource } from 'typeorm';
import { AssistantSchema1798135233217 } from '../../../../src/database/migrations/1798135233217-AssistantSchema';
import { InitialSchema1797498845268 } from '../../../../src/database/migrations/1797498845268-InitialSchema';

/**
 * Resets the disposable `TEST_DATABASE_URL` database to a freshly migrated
 * schema so pending-action confirm/cancel tests run against the real
 * constraints, partial unique index, foreign keys, and enum types.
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
      `DROP TABLE IF EXISTS "assistant_messages", "assistant_pending_actions", "assistant_conversations", "assistant_memories", "assets", "asset_categories", "users", "migrations", "revert_sentinel" CASCADE`,
    );
    await cleanupDataSource.query(
      `DROP SEQUENCE IF EXISTS "asset_number_seq" CASCADE`,
    );
    await cleanupDataSource.query(
      `DROP TYPE IF EXISTS "assistant_message_kind", "assistant_action_type", "assistant_pending_action_status", "asset_status", "account_status", "user_role" CASCADE`,
    );
  } finally {
    await cleanupDataSource.destroy();
  }

  const migrationDataSource = new DataSource({
    type: 'postgres',
    url: databaseUrl,
    entities: [],
    migrations: [InitialSchema1797498845268, AssistantSchema1798135233217],
  });
  await migrationDataSource.initialize();
  try {
    await migrationDataSource.runMigrations({ transaction: 'all' });
  } finally {
    await migrationDataSource.destroy();
  }
}
