import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { buildDatabaseOptions } from '../../../src/database/typeorm.config';

const backendRoot = resolve(__dirname, '../../..');

function redactDatabasePassword(output: string, databaseUrl: string): string {
  const password = new URL(databaseUrl).password;

  return password.length > 0 ? output.replaceAll(password, '***') : output;
}

/**
 * Drops the v2 schema objects on the disposable test database and applies the
 * migrations through the real CLI script, so each seeds integration run starts
 * from a freshly migrated database.
 */
export async function prepareFreshMigratedDatabase(
  databaseUrl: string,
): Promise<void> {
  const dataSource = new DataSource({
    ...buildDatabaseOptions(
      resolve(__dirname, '../../../src/database'),
      databaseUrl,
    ),
    entities: [],
    migrations: [],
  });

  await dataSource.initialize();
  try {
    await dataSource.query(
      `DROP TABLE IF EXISTS "assistant_messages", "assistant_pending_actions",
         "assistant_memories", "assistant_conversations", "assets",
         "asset_categories", "users", "migrations", "revert_sentinel" CASCADE`,
    );
    await dataSource.query(
      `DROP SEQUENCE IF EXISTS "asset_number_seq" CASCADE`,
    );
    await dataSource.query(
      `DROP TYPE IF EXISTS "assistant_pending_action_status", "assistant_action_type",
         "assistant_message_kind", "asset_status", "account_status", "user_role" CASCADE`,
    );
  } finally {
    await dataSource.destroy();
  }

  const result = spawnSync('yarn --silent migration:run', {
    cwd: backendRoot,
    env: { ...process.env, DATABASE_URL: databaseUrl },
    encoding: 'utf8',
    timeout: 60000,
    shell: true,
  });
  const output = [
    result.stdout ?? '',
    result.stderr ?? '',
    result.error ? String(result.error) : '',
  ].join('\n');

  if (result.status !== 0) {
    throw new Error(
      `migration:run failed for the seeds test database (exit ${String(result.status)}): ${redactDatabasePassword(output, databaseUrl)}`,
    );
  }
}
