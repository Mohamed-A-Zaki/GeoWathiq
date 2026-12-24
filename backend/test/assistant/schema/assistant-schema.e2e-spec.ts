import 'reflect-metadata';
import { resolve } from 'node:path';
import { DataSource, type MigrationInterface } from 'typeorm';
import { AssistantSchema1798135233217 } from '../../../src/database/migrations/1798135233217-AssistantSchema';
import { InitialSchema1797498845268 } from '../../../src/database/migrations/1797498845268-InitialSchema';
import { buildDatabaseOptions } from '../../../src/database/typeorm.config';
import {
  Asset,
  type GeoJsonPoint,
} from '../../../src/modules/assets/entities/asset.entity';
import {
  AssistantActionType,
  AssistantPendingAction,
  AssistantPendingActionStatus,
} from '../../../src/modules/assistant/entities/assistant-pending-action.entity';
import { AssistantConversation } from '../../../src/modules/assistant/entities/assistant-conversation.entity';
import { AssistantMemory } from '../../../src/modules/assistant/entities/assistant-memory.entity';
import {
  AssistantMessage,
  AssistantMessageKind,
} from '../../../src/modules/assistant/entities/assistant-message.entity';
import { AssetCategory } from '../../../src/modules/categories/entities/asset-category.entity';
import {
  AccountStatus,
  User,
  UserRole,
} from '../../../src/modules/users/entities/user.entity';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../../database/helpers/test-database';

const INITIAL_MIGRATION = InitialSchema1797498845268;
const ASSISTANT_MIGRATION = AssistantSchema1798135233217;

const ASSISTANT_TABLES = [
  'assistant_conversations',
  'assistant_messages',
  'assistant_pending_actions',
  'assistant_memories',
] as const;

const EXISTING_TABLES = ['users', 'asset_categories', 'assets'] as const;

const ASSISTANT_ENUMS = [
  'assistant_message_kind',
  'assistant_action_type',
  'assistant_pending_action_status',
] as const;

const EXISTING_ENUMS = ['user_role', 'account_status', 'asset_status'] as const;

const NAMED_ASSISTANT_INDEXES = [
  'ix_assistant_conversations_user_updated',
  'uix_assistant_conversations_opencode_session',
  'ix_assistant_conversations_user_id',
  'ix_assistant_messages_conversation_seq',
  'ix_assistant_messages_pending_action_id',
  'uix_assistant_pending_actions_one_pending',
  'ix_assistant_pending_actions_user_status',
  'ix_assistant_pending_actions_conversation_id',
  'ix_assistant_pending_actions_expires_at',
] as const;

const UUID_V7_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const KSA_POINT: GeoJsonPoint = {
  type: 'Point',
  coordinates: [46.6753, 24.7136],
};

interface DbColumnRow {
  table_name: string;
  column_name: string;
  formatted_type: string;
  is_not_null: boolean;
  default_expr: string | null;
  is_identity: string;
  identity_generation: string | null;
}

interface NamedIndexRow {
  indexname: string;
  table_name: string;
  is_unique: boolean;
  is_valid: boolean;
  method: string;
  predicate: string | null;
  definition: string;
}

interface PgDriverError {
  code?: string;
  constraint?: string;
  column?: string;
}

interface MigrationRow {
  timestamp: string;
  name: string;
}

let testDatabaseUrl: string;
let dataSource: DataSource;
let userCounter = 0;

function createDataSource(
  migrations: Array<new () => MigrationInterface>,
  entities: Array<new () => object>,
): DataSource {
  const baseOptions = buildDatabaseOptions(
    resolve(__dirname, '../../../src/database'),
    testDatabaseUrl,
  );

  return new DataSource({
    ...baseOptions,
    entities,
    migrations,
  });
}

function driverErrorOf(error: unknown): PgDriverError | undefined {
  if (error === null || typeof error !== 'object') {
    return undefined;
  }
  if ('driverError' in error) {
    return (error as { driverError?: PgDriverError }).driverError;
  }
  return error;
}

async function expectDatabaseError(
  action: () => Promise<unknown>,
  expected: { code: string; constraint?: string },
): Promise<void> {
  let caught: unknown;
  try {
    await action();
  } catch (error) {
    caught = error;
  }

  expect(caught).toBeDefined();
  const driverError = driverErrorOf(caught);
  expect(driverError?.code).toBe(expected.code);
  if (expected.constraint) {
    expect(driverError?.constraint).toBe(expected.constraint);
  }
}

async function getDbColumns(
  tableNames: readonly string[],
): Promise<DbColumnRow[]> {
  return dataSource.query<DbColumnRow[]>(
    `SELECT c.relname AS table_name,
            a.attname AS column_name,
            format_type(a.atttypid, a.atttypmod) AS formatted_type,
            a.attnotnull AS is_not_null,
            pg_get_expr(ad.adbin, ad.adrelid) AS default_expr,
            a.attidentity::text AS is_identity,
            CASE WHEN a.attidentity <> ''
              THEN 'GENERATED ' || CASE a.attidentity
                WHEN 'a' THEN 'ALWAYS'
                WHEN 'd' THEN 'BY DEFAULT'
                ELSE a.attidentity::text
              END || ' AS IDENTITY'
              ELSE NULL
            END AS identity_generation
     FROM pg_attribute a
     JOIN pg_class c ON c.oid = a.attrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     LEFT JOIN pg_attrdef ad
       ON ad.adrelid = a.attrelid AND ad.adnum = a.attnum
     WHERE n.nspname = 'public'
       AND c.relname = ANY($1::text[])
       AND a.attnum > 0
       AND NOT a.attisdropped
     ORDER BY c.relname, a.attnum`,
    [tableNames],
  );
}

async function getEnums(
  typeNames: readonly string[],
): Promise<Array<{ typname: string; labels: string[] }>> {
  const rows = await dataSource.query<
    Array<{ typname: string; enumlabel: string }>
  >(
    `SELECT t.typname, e.enumlabel
     FROM pg_type t
     JOIN pg_enum e ON e.enumtypid = t.oid
     WHERE t.typname = ANY($1::text[])
     ORDER BY t.typname, e.enumsortorder`,
    [typeNames],
  );

  const labelsByType = new Map<string, string[]>();
  for (const row of rows) {
    const labels = labelsByType.get(row.typname) ?? [];
    labels.push(row.enumlabel);
    labelsByType.set(row.typname, labels);
  }

  return Array.from(labelsByType.entries()).map(([typname, labels]) => ({
    typname,
    labels,
  }));
}

async function getNamedIndexes(
  tableNames: readonly string[],
): Promise<NamedIndexRow[]> {
  return dataSource.query<NamedIndexRow[]>(
    `SELECT c.relname AS indexname,
            t.relname AS table_name,
            i.indisunique AS is_unique,
            i.indisvalid AS is_valid,
            am.amname AS method,
            pg_get_expr(i.indpred, i.indrelid) AS predicate,
            pg_get_indexdef(i.indexrelid) AS definition
     FROM pg_index i
     JOIN pg_class c ON c.oid = i.indexrelid
     JOIN pg_class t ON t.oid = i.indrelid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     JOIN pg_am am ON am.oid = c.relam
     WHERE n.nspname = 'public'
       AND t.relname = ANY($1::text[])
     ORDER BY c.relname`,
    [tableNames],
  );
}

async function createUser(label = 'owner'): Promise<User> {
  userCounter += 1;
  const user = new User();
  user.name = `Schema ${label}`;
  user.username = `schema.${label}.${userCounter}`;
  user.passwordHash = 'argon2id-test-hash';
  user.role = UserRole.Viewer;
  user.status = AccountStatus.Active;
  return dataSource.getRepository(User).save(user);
}

function newConversation(
  userId: string,
  overrides: Partial<AssistantConversation> = {},
): AssistantConversation {
  const conversation = new AssistantConversation();
  conversation.userId = userId;
  conversation.title = overrides.title ?? 'Schema conversation';
  conversation.opencodeSessionId = overrides.opencodeSessionId ?? null;
  if (overrides.id) {
    conversation.id = overrides.id;
  }
  return conversation;
}

async function createConversation(
  userId: string,
  overrides: Partial<AssistantConversation> = {},
): Promise<AssistantConversation> {
  return dataSource
    .getRepository(AssistantConversation)
    .save(newConversation(userId, overrides));
}

function newPendingAction(
  conversationId: string,
  userId: string,
  overrides: Partial<AssistantPendingAction> = {},
): AssistantPendingAction {
  const action = new AssistantPendingAction();
  action.conversationId = conversationId;
  action.userId = userId;
  action.operation = overrides.operation ?? AssistantActionType.AssetCreate;
  action.targetId = overrides.targetId ?? null;
  action.payload = overrides.payload ?? { name: 'New asset' };
  action.summary = overrides.summary ?? 'Create asset New asset';
  action.status = overrides.status ?? AssistantPendingActionStatus.Pending;
  action.result = overrides.result ?? null;
  action.failureReason = overrides.failureReason ?? null;
  if (overrides.expiresAt !== undefined) {
    action.expiresAt = overrides.expiresAt;
  }
  action.resolvedAt = overrides.resolvedAt ?? null;
  return action;
}

async function createPendingAction(
  conversationId: string,
  userId: string,
  overrides: Partial<AssistantPendingAction> = {},
): Promise<AssistantPendingAction> {
  return dataSource
    .getRepository(AssistantPendingAction)
    .save(newPendingAction(conversationId, userId, overrides));
}

function newMessage(
  conversationId: string,
  overrides: Partial<AssistantMessage> = {},
): AssistantMessage {
  const message = new AssistantMessage();
  message.conversationId = conversationId;
  message.kind = overrides.kind ?? AssistantMessageKind.UserMessage;
  message.content = overrides.content ?? 'Hello assistant';
  message.metadata = overrides.metadata ?? null;
  message.pendingActionId = overrides.pendingActionId ?? null;
  return message;
}

async function createMessage(
  conversationId: string,
  overrides: Partial<AssistantMessage> = {},
): Promise<AssistantMessage> {
  return dataSource
    .getRepository(AssistantMessage)
    .save(newMessage(conversationId, overrides));
}

async function existingSchemaSnapshot(): Promise<string> {
  const tables = await dataSource.query<Array<{ table_name: string }>>(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public'
       AND table_name = ANY($1::text[])
     ORDER BY table_name`,
    [EXISTING_TABLES],
  );
  const columns = await getDbColumns(EXISTING_TABLES);
  const indexes = await getNamedIndexes(EXISTING_TABLES);
  const enums = await getEnums(EXISTING_ENUMS);
  const constraints = await dataSource.query<Array<Record<string, unknown>>>(
    `SELECT con.conname,
            con.contype::text AS contype,
            con.conrelid::regclass::text AS table_name,
            CASE WHEN con.confrelid <> 0
              THEN con.confrelid::regclass::text
              ELSE NULL
            END AS referenced_table,
            CASE WHEN con.contype = 'f'
              THEN con.confdeltype::text
              ELSE NULL
            END AS confdeltype,
            pg_get_constraintdef(con.oid) AS definition
     FROM pg_constraint con
     WHERE con.connamespace = 'public'::regnamespace
       AND con.conrelid::regclass::text = ANY($1::text[])
     ORDER BY con.conname`,
    [EXISTING_TABLES],
  );
  const users = await dataSource.query<Array<Record<string, unknown>>>(
    `SELECT id, name, username, password_hash, role::text AS role,
            status::text AS status, created_at, updated_at
     FROM users
     ORDER BY id`,
  );
  const categories = await dataSource.query<Array<Record<string, unknown>>>(
    `SELECT id, name_ar, name_en, description, created_at, updated_at
     FROM asset_categories
     ORDER BY id`,
  );
  const assets = await dataSource.query<Array<Record<string, unknown>>>(
    `SELECT id, asset_number, name, name_search, category_id,
            status::text AS status, ST_AsText(location) AS location,
            photo_path, notes, created_by_user_id, created_at, updated_at,
            deleted_at
     FROM assets
     ORDER BY id`,
  );

  return JSON.stringify({
    tables,
    columns,
    indexes,
    enums,
    constraints,
    rows: { users, categories, assets },
  });
}

describe('Assistant schema migration and entities (database integration)', () => {
  jest.setTimeout(120000);

  beforeAll(async () => {
    testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);

    const maintenanceDataSource = new DataSource({
      type: 'postgres',
      url: testDatabaseUrl,
    });
    await maintenanceDataSource.initialize();
    await maintenanceDataSource.query(
      `DROP TABLE IF EXISTS
         "assistant_messages",
         "assistant_pending_actions",
         "assistant_memories",
         "assistant_conversations",
         "assets",
         "asset_categories",
         "users",
         "migrations"
       CASCADE`,
    );
    await maintenanceDataSource.query(
      `DROP SEQUENCE IF EXISTS "asset_number_seq" CASCADE`,
    );
    await maintenanceDataSource.query(
      `DROP TYPE IF EXISTS
         "assistant_pending_action_status",
         "assistant_action_type",
         "assistant_message_kind",
         "asset_status",
         "account_status",
         "user_role"
       CASCADE`,
    );
    await maintenanceDataSource.destroy();

    // Start from the previous migration and seed existing tables so the
    // assistant migration is applied on a realistic prior database.
    const previousDataSource = createDataSource(
      [INITIAL_MIGRATION],
      [User, AssetCategory, Asset],
    );
    await previousDataSource.initialize();
    await previousDataSource.runMigrations();

    const baselineUser = new User();
    baselineUser.name = 'Baseline User';
    baselineUser.username = 'schema.baseline';
    baselineUser.passwordHash = 'argon2id-baseline-hash';
    baselineUser.role = UserRole.SystemAdmin;
    baselineUser.status = AccountStatus.Active;
    await previousDataSource.getRepository(User).save(baselineUser);

    const baselineCategory = new AssetCategory();
    baselineCategory.nameAr = 'فئة أساسية';
    baselineCategory.nameEn = 'Baseline category';
    baselineCategory.description = 'Existing data must survive down';
    await previousDataSource
      .getRepository(AssetCategory)
      .save(baselineCategory);

    const baselineAsset = new Asset();
    baselineAsset.name = 'عمود أساسي';
    baselineAsset.nameSearch = 'عمود اساسي';
    baselineAsset.categoryId = baselineCategory.id;
    baselineAsset.createdByUserId = baselineUser.id;
    baselineAsset.location = KSA_POINT;
    baselineAsset.photoPath = null;
    baselineAsset.notes = 'Existing asset';
    baselineAsset.deletedAt = null;
    await previousDataSource.getRepository(Asset).save(baselineAsset);
    await previousDataSource.destroy();

    dataSource = createDataSource(
      [INITIAL_MIGRATION, ASSISTANT_MIGRATION],
      [
        User,
        AssetCategory,
        Asset,
        AssistantConversation,
        AssistantMessage,
        AssistantPendingAction,
        AssistantMemory,
      ],
    );
    await dataSource.initialize();
    await dataSource.runMigrations();
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  describe('up migration', () => {
    it('creates the four assistant tables with the columns, types, nullability, defaults, and identity column from DB-019..DB-022', async () => {
      const tables = await dataSource.query<Array<{ table_name: string }>>(
        `SELECT table_name
         FROM information_schema.tables
         WHERE table_schema = 'public'
           AND table_name = ANY($1::text[])
         ORDER BY table_name`,
        [ASSISTANT_TABLES],
      );
      expect(tables.map((row) => row.table_name)).toEqual([
        'assistant_conversations',
        'assistant_memories',
        'assistant_messages',
        'assistant_pending_actions',
      ]);

      const columns = await getDbColumns(ASSISTANT_TABLES);
      const columnsByTable = new Map<string, string[]>();
      for (const column of columns) {
        const list = columnsByTable.get(column.table_name) ?? [];
        list.push(column.column_name);
        columnsByTable.set(column.table_name, list);
      }

      expect(columnsByTable.get('assistant_conversations')).toEqual([
        'id',
        'user_id',
        'title',
        'opencode_session_id',
        'created_at',
        'updated_at',
      ]);
      expect(columnsByTable.get('assistant_messages')).toEqual([
        'id',
        'conversation_id',
        'seq',
        'kind',
        'content',
        'metadata',
        'pending_action_id',
        'created_at',
      ]);
      expect(columnsByTable.get('assistant_pending_actions')).toEqual([
        'id',
        'conversation_id',
        'user_id',
        'operation',
        'target_id',
        'payload',
        'summary',
        'status',
        'result',
        'failure_reason',
        'expires_at',
        'resolved_at',
        'created_at',
        'updated_at',
      ]);
      expect(columnsByTable.get('assistant_memories')).toEqual([
        'user_id',
        'summary',
        'created_at',
        'updated_at',
      ]);

      const columnMap = new Map(
        columns.map((column) => [
          `${column.table_name}.${column.column_name}`,
          column,
        ]),
      );

      const nullableColumns = columns
        .filter((column) => !column.is_not_null)
        .map((column) => `${column.table_name}.${column.column_name}`)
        .sort();
      expect(nullableColumns).toEqual([
        'assistant_conversations.opencode_session_id',
        'assistant_messages.metadata',
        'assistant_messages.pending_action_id',
        'assistant_pending_actions.failure_reason',
        'assistant_pending_actions.resolved_at',
        'assistant_pending_actions.result',
        'assistant_pending_actions.target_id',
      ]);

      expect(columnMap.get('assistant_conversations.id')).toMatchObject({
        formatted_type: 'uuid',
        is_not_null: true,
        default_expr: null,
      });
      expect(columnMap.get('assistant_conversations.user_id')).toMatchObject({
        formatted_type: 'uuid',
        is_not_null: true,
      });
      expect(columnMap.get('assistant_conversations.title')).toMatchObject({
        formatted_type: 'text',
        is_not_null: true,
        default_expr: null,
      });
      expect(
        columnMap.get('assistant_conversations.opencode_session_id'),
      ).toMatchObject({
        formatted_type: 'text',
        is_not_null: false,
        default_expr: null,
      });

      expect(columnMap.get('assistant_messages.id')).toMatchObject({
        formatted_type: 'uuid',
        is_not_null: true,
      });
      expect(columnMap.get('assistant_messages.conversation_id')).toMatchObject(
        {
          formatted_type: 'uuid',
          is_not_null: true,
        },
      );
      expect(columnMap.get('assistant_messages.seq')).toMatchObject({
        formatted_type: 'bigint',
        is_not_null: true,
        default_expr: null,
        is_identity: 'a',
        identity_generation: 'GENERATED ALWAYS AS IDENTITY',
      });
      expect(columnMap.get('assistant_messages.kind')).toMatchObject({
        formatted_type: 'assistant_message_kind',
        is_not_null: true,
        default_expr: null,
      });
      expect(
        columnMap.get('assistant_messages.content')?.default_expr,
      ).toContain("''");
      expect(columnMap.get('assistant_messages.metadata')).toMatchObject({
        formatted_type: 'jsonb',
        is_not_null: false,
      });
      expect(
        columnMap.get('assistant_messages.pending_action_id'),
      ).toMatchObject({
        formatted_type: 'uuid',
        is_not_null: false,
      });

      expect(
        columnMap.get('assistant_pending_actions.operation'),
      ).toMatchObject({
        formatted_type: 'assistant_action_type',
        is_not_null: true,
        default_expr: null,
      });
      expect(
        columnMap.get('assistant_pending_actions.target_id'),
      ).toMatchObject({
        formatted_type: 'uuid',
        is_not_null: false,
        default_expr: null,
      });
      expect(columnMap.get('assistant_pending_actions.payload')).toMatchObject({
        formatted_type: 'jsonb',
        is_not_null: true,
        default_expr: null,
      });
      expect(columnMap.get('assistant_pending_actions.summary')).toMatchObject({
        formatted_type: 'text',
        is_not_null: true,
        default_expr: null,
      });
      expect(columnMap.get('assistant_pending_actions.status')).toMatchObject({
        formatted_type: 'assistant_pending_action_status',
        is_not_null: true,
      });
      expect(
        columnMap.get('assistant_pending_actions.status')?.default_expr,
      ).toContain("'pending'");
      expect(columnMap.get('assistant_pending_actions.result')).toMatchObject({
        formatted_type: 'jsonb',
        is_not_null: false,
      });
      expect(
        columnMap.get('assistant_pending_actions.failure_reason'),
      ).toMatchObject({
        formatted_type: 'text',
        is_not_null: false,
      });
      expect(
        columnMap.get('assistant_pending_actions.expires_at')?.formatted_type,
      ).toBe('timestamp with time zone');
      expect(
        columnMap.get('assistant_pending_actions.expires_at')?.default_expr,
      ).toMatch(/now\(\).*(30 minutes|00:30:00)/);
      expect(
        columnMap.get('assistant_pending_actions.resolved_at'),
      ).toMatchObject({
        formatted_type: 'timestamp with time zone',
        is_not_null: false,
        default_expr: null,
      });

      expect(columnMap.get('assistant_memories.user_id')).toMatchObject({
        formatted_type: 'uuid',
        is_not_null: true,
        default_expr: null,
      });
      expect(columnMap.get('assistant_memories.summary')?.formatted_type).toBe(
        'text',
      );
      expect(
        columnMap.get('assistant_memories.summary')?.default_expr,
      ).toContain("''");

      for (const timestampColumn of [
        'assistant_conversations.created_at',
        'assistant_conversations.updated_at',
        'assistant_messages.created_at',
        'assistant_pending_actions.created_at',
        'assistant_pending_actions.updated_at',
        'assistant_memories.created_at',
        'assistant_memories.updated_at',
      ]) {
        const column = columnMap.get(timestampColumn);
        expect(column).toMatchObject({
          formatted_type: 'timestamp with time zone',
          is_not_null: true,
          default_expr: 'now()',
        });
      }
    });

    it('creates the three assistant enums with the exact labels from DATABASE.md', async () => {
      const enums = await getEnums(ASSISTANT_ENUMS);
      expect(enums).toEqual([
        {
          typname: 'assistant_action_type',
          labels: [
            'asset_create',
            'asset_update',
            'asset_status_change',
            'asset_soft_delete',
            'category_create',
            'category_update',
            'category_delete',
          ],
        },
        {
          typname: 'assistant_message_kind',
          labels: [
            'user_message',
            'assistant_message',
            'proposal',
            'confirmation',
            'cancellation',
            'result',
            'error',
          ],
        },
        {
          typname: 'assistant_pending_action_status',
          labels: [
            'pending',
            'executed',
            'failed',
            'cancelled',
            'superseded',
            'expired',
          ],
        },
      ]);
    });

    it('creates the title check, primary keys, unique constraint, and foreign keys with the specified delete actions', async () => {
      const constraints = await dataSource.query<
        Array<{
          conname: string;
          contype: string;
          table_name: string;
          referenced_table: string | null;
          confdeltype: string | null;
          definition: string;
        }>
      >(
        `SELECT con.conname,
                con.contype::text AS contype,
                con.conrelid::regclass::text AS table_name,
                CASE WHEN con.confrelid <> 0
                  THEN con.confrelid::regclass::text
                  ELSE NULL
                END AS referenced_table,
                CASE WHEN con.contype = 'f'
                  THEN con.confdeltype::text
                  ELSE NULL
                END AS confdeltype,
                pg_get_constraintdef(con.oid) AS definition
         FROM pg_constraint con
         WHERE con.connamespace = 'public'::regnamespace
           AND con.conrelid::regclass::text = ANY($1::text[])
           AND con.contype IN ('p', 'f', 'c', 'u')
         ORDER BY con.conname`,
        [ASSISTANT_TABLES],
      );

      const byName = new Map(constraints.map((row) => [row.conname, row]));
      expect(constraints.map((row) => row.conname)).toEqual([
        'chk_assistant_conversations_title',
        'fk_assistant_conversations_user',
        'fk_assistant_memories_user',
        'fk_assistant_messages_conversation',
        'fk_assistant_messages_pending_action',
        'fk_assistant_pending_actions_conversation',
        'fk_assistant_pending_actions_user',
        'pk_assistant_conversations',
        'pk_assistant_memories',
        'pk_assistant_messages',
        'pk_assistant_pending_actions',
        'uix_assistant_messages_seq',
      ]);

      for (const pk of [
        'pk_assistant_conversations',
        'pk_assistant_memories',
        'pk_assistant_messages',
        'pk_assistant_pending_actions',
      ]) {
        expect(byName.get(pk)).toMatchObject({ contype: 'p' });
      }
      expect(byName.get('uix_assistant_messages_seq')).toMatchObject({
        contype: 'u',
        table_name: 'assistant_messages',
        referenced_table: null,
        definition: 'UNIQUE (seq)',
      });
      expect(byName.get('chk_assistant_conversations_title')).toMatchObject({
        contype: 'c',
        table_name: 'assistant_conversations',
        referenced_table: null,
      });
      expect(
        byName.get('chk_assistant_conversations_title')?.definition,
      ).toMatch(/btrim.*title.*1.*100/i);

      const expectedForeignKeys = [
        {
          conname: 'fk_assistant_conversations_user',
          table_name: 'assistant_conversations',
          referenced_table: 'users',
          confdeltype: 'r',
        },
        {
          conname: 'fk_assistant_memories_user',
          table_name: 'assistant_memories',
          referenced_table: 'users',
          confdeltype: 'r',
        },
        {
          conname: 'fk_assistant_messages_conversation',
          table_name: 'assistant_messages',
          referenced_table: 'assistant_conversations',
          confdeltype: 'c',
        },
        {
          conname: 'fk_assistant_messages_pending_action',
          table_name: 'assistant_messages',
          referenced_table: 'assistant_pending_actions',
          confdeltype: 'n',
        },
        {
          conname: 'fk_assistant_pending_actions_conversation',
          table_name: 'assistant_pending_actions',
          referenced_table: 'assistant_conversations',
          confdeltype: 'c',
        },
        {
          conname: 'fk_assistant_pending_actions_user',
          table_name: 'assistant_pending_actions',
          referenced_table: 'users',
          confdeltype: 'r',
        },
      ];
      for (const expected of expectedForeignKeys) {
        expect(byName.get(expected.conname)).toMatchObject({
          contype: 'f',
          ...expected,
        });
      }
    });

    it('creates every listed btree index, the partial unique indexes, and the descending chats-list ordering', async () => {
      const indexes = await getNamedIndexes(ASSISTANT_TABLES);
      const indexesByName = new Map(
        indexes.map((index) => [index.indexname, index]),
      );

      for (const indexName of NAMED_ASSISTANT_INDEXES) {
        expect(indexesByName.get(indexName)).toMatchObject({
          is_valid: true,
          method: 'btree',
        });
      }

      expect(
        indexesByName.get('ix_assistant_conversations_user_updated'),
      ).toMatchObject({
        table_name: 'assistant_conversations',
        is_unique: false,
        predicate: null,
      });
      const userUpdated = indexesByName.get(
        'ix_assistant_conversations_user_updated',
      );
      expect(userUpdated?.definition).toContain('user_id');
      expect(userUpdated?.definition).toMatch(/updated_at.*DESC/i);

      expect(
        indexesByName.get('uix_assistant_conversations_opencode_session'),
      ).toMatchObject({
        table_name: 'assistant_conversations',
        is_unique: true,
      });
      expect(
        indexesByName.get('uix_assistant_conversations_opencode_session')
          ?.predicate,
      ).toMatch(/opencode_session_id IS NOT NULL/);
      expect(
        indexesByName.get('uix_assistant_conversations_opencode_session')
          ?.definition,
      ).toContain('opencode_session_id');

      expect(
        indexesByName.get('ix_assistant_conversations_user_id'),
      ).toMatchObject({
        table_name: 'assistant_conversations',
        is_unique: false,
        predicate: null,
      });

      expect(
        indexesByName.get('ix_assistant_messages_conversation_seq'),
      ).toMatchObject({
        table_name: 'assistant_messages',
        is_unique: false,
        predicate: null,
      });
      const conversationSeq = indexesByName.get(
        'ix_assistant_messages_conversation_seq',
      );
      expect(conversationSeq?.definition).toContain('conversation_id');
      expect(conversationSeq?.definition).toContain('seq');

      expect(
        indexesByName.get('ix_assistant_messages_pending_action_id'),
      ).toMatchObject({
        table_name: 'assistant_messages',
        is_unique: false,
      });
      expect(
        indexesByName.get('ix_assistant_messages_pending_action_id')?.predicate,
      ).toMatch(/pending_action_id IS NOT NULL/);

      expect(
        indexesByName.get('uix_assistant_pending_actions_one_pending'),
      ).toMatchObject({
        table_name: 'assistant_pending_actions',
        is_unique: true,
      });
      expect(
        indexesByName.get('uix_assistant_pending_actions_one_pending')
          ?.predicate,
      ).toMatch(/status.*'pending'/);

      expect(
        indexesByName.get('ix_assistant_pending_actions_user_status'),
      ).toMatchObject({
        table_name: 'assistant_pending_actions',
        is_unique: false,
        predicate: null,
      });
      const userStatus = indexesByName.get(
        'ix_assistant_pending_actions_user_status',
      );
      expect(userStatus?.definition).toContain('user_id');
      expect(userStatus?.definition).toContain('status');

      expect(
        indexesByName.get('ix_assistant_pending_actions_conversation_id'),
      ).toMatchObject({
        table_name: 'assistant_pending_actions',
        is_unique: false,
        predicate: null,
      });
      expect(
        indexesByName.get('ix_assistant_pending_actions_expires_at'),
      ).toMatchObject({
        table_name: 'assistant_pending_actions',
        is_unique: false,
      });
      expect(
        indexesByName.get('ix_assistant_pending_actions_expires_at')?.predicate,
      ).toMatch(/status.*'pending'/);
    });

    it('applies the title check for blank, whitespace-only, too-long, and trimmed 1..100 characters', async () => {
      const owner = await createUser('title');

      for (const invalidTitle of [
        '',
        '   ',
        'a'.repeat(101),
        ` ${'a'.repeat(101)} `,
      ]) {
        await expectDatabaseError(
          () =>
            dataSource
              .getRepository(AssistantConversation)
              .save(newConversation(owner.id, { title: invalidTitle })),
          { code: '23514', constraint: 'chk_assistant_conversations_title' },
        );
      }

      const oneCharacter = await createConversation(owner.id, { title: 'a' });
      const hundredCharacters = await createConversation(owner.id, {
        title: 'b'.repeat(100),
      });
      const paddedHundredCharacters = await createConversation(owner.id, {
        title: `  ${'c'.repeat(100)}  `,
      });

      const titles = await dataSource.query<Array<{ title: string }>>(
        `SELECT title FROM assistant_conversations WHERE user_id = $1 ORDER BY title`,
        [owner.id],
      );
      expect(titles.map((row) => row.title).sort()).toEqual(
        ['a', 'b'.repeat(100), `  ${'c'.repeat(100)}  `].sort(),
      );
      expect(oneCharacter.id).toMatch(UUID_V7_PATTERN);
      expect(hundredCharacters.id).toMatch(UUID_V7_PATTERN);
      expect(paddedHundredCharacters.id).toMatch(UUID_V7_PATTERN);
    });

    it('uses app-generated UUID v7 ids, persists JSONB and metadata, and generates monotonic message seq values', async () => {
      const owner = await createUser('values');
      const conversation = await createConversation(owner.id, {
        title: 'Values conversation',
        opencodeSessionId: 'session-values',
      });
      expect(conversation.id).toMatch(UUID_V7_PATTERN);
      expect(conversation.createdAt).toBeInstanceOf(Date);
      expect(conversation.updatedAt).toBeInstanceOf(Date);

      const first = await createMessage(conversation.id, {
        kind: AssistantMessageKind.UserMessage,
        content: 'First message',
        metadata: { language: 'en', nested: { ok: true } },
      });
      const second = await createMessage(conversation.id, {
        kind: AssistantMessageKind.Error,
        content: 'Model unavailable',
        metadata: { code: 'ASSISTANT_UNAVAILABLE' },
      });
      expect(first.id).toMatch(UUID_V7_PATTERN);
      expect(second.id).toMatch(UUID_V7_PATTERN);

      const rows = await dataSource.query<
        Array<{
          id: string;
          seq: string;
          content: string;
          metadata: Record<string, unknown> | null;
        }>
      >(
        `SELECT id, seq, content, metadata
         FROM assistant_messages
         WHERE conversation_id = $1
         ORDER BY seq`,
        [conversation.id],
      );
      expect(rows).toHaveLength(2);
      expect(Number(rows[1].seq)).toBeGreaterThan(Number(rows[0].seq));
      expect(rows[0]).toMatchObject({
        id: first.id,
        content: 'First message',
        metadata: { language: 'en', nested: { ok: true } },
      });
      expect(rows[1]).toMatchObject({
        id: second.id,
        content: 'Model unavailable',
        metadata: { code: 'ASSISTANT_UNAVAILABLE' },
      });

      const defaults = await dataSource.query<
        Array<{ content: string; metadata: Record<string, unknown> | null }>
      >(
        `INSERT INTO assistant_messages (id, conversation_id, kind)
         VALUES (gen_random_uuid(), $1, 'assistant_message')
         RETURNING content, metadata`,
        [conversation.id],
      );
      expect(defaults).toEqual([{ content: '', metadata: null }]);
    });

    it('creates one pending action per conversation and allows a new pending row after a terminal state', async () => {
      const owner = await createUser('pending');
      const conversation = await createConversation(owner.id);

      const first = await createPendingAction(conversation.id, owner.id, {
        operation: AssistantActionType.AssetUpdate,
        targetId: '11111111-1111-4111-8111-111111111111',
        payload: { name: 'Updated asset', status: 'good' },
        summary: 'Update asset name and status',
        result: { id: '11111111-1111-4111-8111-111111111111' },
        failureReason: null,
      });
      expect(first.id).toMatch(UUID_V7_PATTERN);
      expect(first.status).toBe(AssistantPendingActionStatus.Pending);
      expect(first.expiresAt).toBeInstanceOf(Date);

      const ttl = await dataSource.query<Array<{ minutes: string }>>(
        `SELECT (EXTRACT(EPOCH FROM (expires_at - created_at)) / 60)::text AS minutes
         FROM assistant_pending_actions
         WHERE id = $1`,
        [first.id],
      );
      expect(Number(ttl[0].minutes)).toBeGreaterThan(29.9);
      expect(Number(ttl[0].minutes)).toBeLessThan(30.1);

      await expectDatabaseError(
        () =>
          dataSource.getRepository(AssistantPendingAction).save(
            newPendingAction(conversation.id, owner.id, {
              summary: 'Second pending action',
            }),
          ),
        {
          code: '23505',
          constraint: 'uix_assistant_pending_actions_one_pending',
        },
      );

      first.status = AssistantPendingActionStatus.Executed;
      first.resolvedAt = new Date();
      await dataSource.getRepository(AssistantPendingAction).save(first);

      const second = await createPendingAction(conversation.id, owner.id, {
        summary: 'Replacement pending action',
      });
      expect(second.status).toBe(AssistantPendingActionStatus.Pending);
      expect(second.id).not.toBe(first.id);

      const cancelled = await createPendingAction(conversation.id, owner.id, {
        status: AssistantPendingActionStatus.Cancelled,
        resolvedAt: new Date(),
        summary: 'Terminal row alongside pending',
      });
      expect(cancelled.status).toBe(AssistantPendingActionStatus.Cancelled);

      const pendingRows = await dataSource.query<Array<{ count: string }>>(
        `SELECT COUNT(*)::text AS count
         FROM assistant_pending_actions
         WHERE conversation_id = $1 AND status = 'pending'`,
        [conversation.id],
      );
      expect(pendingRows).toEqual([{ count: '1' }]);
    });

    it('enforces one non-null opencode_session_id per conversation while allowing multiple nulls', async () => {
      const owner = await createUser('sessions');
      await createConversation(owner.id, {
        title: 'Session one',
        opencodeSessionId: 'opencode-session-unique',
      });

      await expectDatabaseError(
        () =>
          dataSource.getRepository(AssistantConversation).save(
            newConversation(owner.id, {
              title: 'Duplicate session',
              opencodeSessionId: 'opencode-session-unique',
            }),
          ),
        {
          code: '23505',
          constraint: 'uix_assistant_conversations_opencode_session',
        },
      );

      const nullOne = await createConversation(owner.id, {
        title: 'No session one',
        opencodeSessionId: null,
      });
      const nullTwo = await createConversation(owner.id, {
        title: 'No session two',
        opencodeSessionId: null,
      });
      expect(nullOne.opencodeSessionId).toBeNull();
      expect(nullTwo.opencodeSessionId).toBeNull();
    });

    it('enforces owner foreign keys with RESTRICT and cascades conversation deletion to messages and pending actions', async () => {
      const conversationOwner = await createUser('restrict-conv');
      await createConversation(conversationOwner.id);

      await expectDatabaseError(
        () =>
          dataSource.query(`DELETE FROM "users" WHERE id = $1`, [
            conversationOwner.id,
          ]),
        { code: '23001', constraint: 'fk_assistant_conversations_user' },
      );

      const memoryOwner = await createUser('restrict-memory');
      const memory = new AssistantMemory();
      memory.userId = memoryOwner.id;
      memory.summary = 'Remember the user prefers Arabic';
      await dataSource.getRepository(AssistantMemory).save(memory);

      await expectDatabaseError(
        () =>
          dataSource.query(`DELETE FROM "users" WHERE id = $1`, [
            memoryOwner.id,
          ]),
        { code: '23001', constraint: 'fk_assistant_memories_user' },
      );

      const actionOwner = await createUser('restrict-action');
      const foreignConversation = await createConversation(
        conversationOwner.id,
      );
      await createPendingAction(foreignConversation.id, actionOwner.id);
      await expectDatabaseError(
        () =>
          dataSource.query(`DELETE FROM "users" WHERE id = $1`, [
            actionOwner.id,
          ]),
        { code: '23001', constraint: 'fk_assistant_pending_actions_user' },
      );

      const cascadeOwner = await createUser('cascade');
      const cascadeConversation = await createConversation(cascadeOwner.id);
      const pending = await createPendingAction(
        cascadeConversation.id,
        cascadeOwner.id,
      );
      await createMessage(cascadeConversation.id, {
        content: 'Linked message',
        pendingActionId: pending.id,
      });
      await createMessage(cascadeConversation.id, {
        content: 'Plain message',
      });
      await dataSource.getRepository(AssistantMemory).save(
        Object.assign(new AssistantMemory(), {
          userId: cascadeOwner.id,
          summary: 'Memory survives conversation deletion',
        }),
      );

      await dataSource.query(
        `DELETE FROM "assistant_conversations" WHERE id = $1`,
        [cascadeConversation.id],
      );

      const remaining = await dataSource.query<
        Array<{
          messages: string;
          actions: string;
          memories: string;
        }>
      >(
        `SELECT
           (SELECT COUNT(*)::text FROM assistant_messages WHERE conversation_id = $1) AS messages,
           (SELECT COUNT(*)::text FROM assistant_pending_actions WHERE conversation_id = $1) AS actions,
           (SELECT COUNT(*)::text FROM assistant_memories WHERE user_id = $2) AS memories`,
        [cascadeConversation.id, cascadeOwner.id],
      );
      expect(remaining).toEqual([
        { messages: '0', actions: '0', memories: '1' },
      ]);
    });

    it('keeps a message with a null pending_action_id when its linked pending action is deleted', async () => {
      const owner = await createUser('set-null');
      const conversation = await createConversation(owner.id);
      const pending = await createPendingAction(conversation.id, owner.id);
      const message = await createMessage(conversation.id, {
        kind: AssistantMessageKind.Proposal,
        content: 'Proposed asset update',
        pendingActionId: pending.id,
      });

      await dataSource.query(
        `DELETE FROM "assistant_pending_actions" WHERE id = $1`,
        [pending.id],
      );

      const rows = await dataSource.query<
        Array<{ id: string; pending_action_id: string | null; content: string }>
      >(
        `SELECT id, pending_action_id, content
         FROM assistant_messages
         WHERE id = $1`,
        [message.id],
      );
      expect(rows).toEqual([
        {
          id: message.id,
          pending_action_id: null,
          content: 'Proposed asset update',
        },
      ]);
    });
  });

  describe('down migration', () => {
    it('removes every assistant object while leaving existing tables, enums, and data unchanged', async () => {
      const owner = await createUser('down');
      const conversation = await createConversation(owner.id, {
        title: 'Conversation before down',
        opencodeSessionId: 'session-before-down',
      });
      const pending = await createPendingAction(conversation.id, owner.id);
      await createMessage(conversation.id, {
        content: 'Message before down',
        pendingActionId: pending.id,
      });
      await dataSource.getRepository(AssistantMemory).save(
        Object.assign(new AssistantMemory(), {
          userId: owner.id,
          summary: 'Memory before down',
        }),
      );

      const beforeSnapshot = await existingSchemaSnapshot();
      const beforeMigrations = await dataSource.query<MigrationRow[]>(
        `SELECT timestamp, name FROM migrations ORDER BY id`,
      );
      expect(beforeMigrations.map((row) => row.name)).toEqual([
        'InitialSchema1797498845268',
        'AssistantSchema1798135233217',
      ]);

      await dataSource.undoLastMigration();

      const assistantTables = await dataSource.query<
        Array<{ table_name: string }>
      >(
        `SELECT table_name
         FROM information_schema.tables
         WHERE table_schema = 'public'
           AND table_name = ANY($1::text[])
         ORDER BY table_name`,
        [ASSISTANT_TABLES],
      );
      expect(assistantTables).toEqual([]);

      const assistantEnums = await dataSource.query<Array<{ typname: string }>>(
        `SELECT typname
         FROM pg_type
         WHERE typname = ANY($1::text[])
         ORDER BY typname`,
        [ASSISTANT_ENUMS],
      );
      expect(assistantEnums).toEqual([]);

      const assistantIndexes = await dataSource.query<
        Array<{ indexname: string }>
      >(
        `SELECT c.relname AS indexname
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public'
           AND c.relkind = 'i'
           AND c.relname = ANY($1::text[])
         ORDER BY c.relname`,
        [[...NAMED_ASSISTANT_INDEXES, 'uix_assistant_messages_seq']],
      );
      expect(assistantIndexes).toEqual([]);

      const assistantSequences = await dataSource.query<
        Array<{ relname: string }>
      >(
        `SELECT c.relname
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public'
           AND c.relkind = 'S'
           AND c.relname LIKE '%assistant%'
         ORDER BY c.relname`,
      );
      expect(assistantSequences).toEqual([]);

      expect(await existingSchemaSnapshot()).toBe(beforeSnapshot);

      const remainingMigrations = await dataSource.query<
        Array<{ name: string }>
      >(`SELECT name FROM migrations ORDER BY id`);
      expect(remainingMigrations.map((row) => row.name)).toEqual([
        'InitialSchema1797498845268',
      ]);

      await dataSource.runMigrations();
      const recreatedTables = await dataSource.query<
        Array<{ table_name: string }>
      >(
        `SELECT table_name
         FROM information_schema.tables
         WHERE table_schema = 'public'
           AND table_name = ANY($1::text[])
         ORDER BY table_name`,
        [ASSISTANT_TABLES],
      );
      expect(recreatedTables).toHaveLength(4);
    });
  });
});
