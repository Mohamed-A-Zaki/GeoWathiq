import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { InitialSchema1797498845268 } from '../../../src/database/migrations/1797498845268-InitialSchema';
import { buildDatabaseOptions } from '../../../src/database/typeorm.config';
import {
  Asset,
  AssetStatus,
  type GeoJsonPoint,
} from '../../../src/modules/assets/entities/asset.entity';
import { AssetCategory } from '../../../src/modules/categories/entities/asset-category.entity';
import {
  AccountStatus,
  User,
  UserRole,
} from '../../../src/modules/users/entities/user.entity';
import {
  assertTestDatabaseReady,
  requireTestDatabaseUrl,
} from '../helpers/test-database';

type ColumnMetadata = ReturnType<DataSource['getMetadata']>['columns'][number];

const MIGRATION_NAME = 'InitialSchema1797498845268';
const backendRoot = resolve(__dirname, '../../..');
const UUID_V7_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const NAMED_INDEXES = [
  'uix_users_username_lower',
  'uix_asset_categories_name_ar',
  'uix_asset_categories_name_en_lower',
  'uix_assets_asset_number',
  'ix_assets_category_id',
  'ix_assets_status',
  'ix_assets_created_at',
  'ix_assets_created_by',
  'gix_assets_location',
  'gin_assets_name_search_trgm',
  'gin_assets_asset_number_trgm',
] as const;

const KSA_POINT: GeoJsonPoint = {
  type: 'Point',
  coordinates: [46.6753, 24.7136],
};

interface ScriptResult {
  status: number | null;
  output: string;
}

function runMigrationCommand(
  command: string,
  databaseUrl: string,
): ScriptResult {
  const result = spawnSync(`yarn --silent ${command}`, {
    cwd: backendRoot,
    env: { ...process.env, DATABASE_URL: databaseUrl },
    encoding: 'utf8',
    timeout: 60000,
    shell: true,
  });

  return {
    status: result.status,
    output: [
      result.stdout ?? '',
      result.stderr ?? '',
      result.error ? String(result.error) : '',
    ].join('\n'),
  };
}

function expectSuccessful(result: ScriptResult, databaseUrl: string): void {
  const password = new URL(databaseUrl).password;
  const safeOutput =
    password.length > 0
      ? result.output.replaceAll(password, '***')
      : result.output;

  if (result.status !== 0) {
    throw new Error(
      `Migration command failed (exit ${String(result.status)}): ${safeOutput}`,
    );
  }
}

function createSchemaDataSource(databaseUrl: string): DataSource {
  const baseOptions = buildDatabaseOptions(
    resolve(__dirname, '../../../src/database'),
    databaseUrl,
  );

  return new DataSource({
    ...baseOptions,
    entities: [User, AssetCategory, Asset],
    migrations: [InitialSchema1797498845268],
  });
}

interface DbColumnRow {
  table_name: string;
  column_name: string;
  formatted_type: string;
  is_not_null: boolean;
  default_expr: string | null;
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

interface AssetRow {
  id: string;
  asset_number: string;
  name: string;
  name_search: string;
  category_id: string;
  status: string;
  photo_path: string | null;
  notes: string | null;
  created_by_user_id: string;
  deleted_at: Date | null;
}

let testDatabaseUrl: string;
let dataSource: DataSource;

async function getDbColumns(): Promise<DbColumnRow[]> {
  return dataSource.query<DbColumnRow[]>(`
    SELECT c.relname AS table_name,
           a.attname AS column_name,
           format_type(a.atttypid, a.atttypmod) AS formatted_type,
           a.attnotnull AS is_not_null,
           pg_get_expr(ad.adbin, ad.adrelid) AS default_expr
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    LEFT JOIN pg_attrdef ad
      ON ad.adrelid = a.attrelid AND ad.adnum = a.attnum
    WHERE n.nspname = 'public'
      AND c.relname IN ('users', 'asset_categories', 'assets')
      AND a.attnum > 0
      AND NOT a.attisdropped
    ORDER BY c.relname, a.attnum
  `);
}

async function getEnums(): Promise<
  Array<{ typname: string; labels: string[] }>
> {
  const rows = await dataSource.query<
    Array<{ typname: string; enumlabel: string }>
  >(
    `SELECT t.typname, e.enumlabel
     FROM pg_type t
     JOIN pg_enum e ON e.enumtypid = t.oid
     WHERE t.typname IN ('user_role', 'account_status', 'asset_status')
     ORDER BY t.typname, e.enumsortorder`,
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

async function getNamedIndexes(): Promise<NamedIndexRow[]> {
  return dataSource.query<NamedIndexRow[]>(`
    SELECT c.relname AS indexname,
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
      AND t.relname IN ('users', 'asset_categories', 'assets')
    ORDER BY c.relname
  `);
}

async function schemaSnapshot(): Promise<unknown> {
  return {
    tables: await dataSource.query<Array<{ table_name: string }>>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name IN ('users', 'asset_categories', 'assets', 'migrations')
       ORDER BY table_name`,
    ),
    columns: await getDbColumns(),
    indexes: await getNamedIndexes(),
    enums: await getEnums(),
    migrations: await dataSource.query<
      Array<{ timestamp: string; name: string }>
    >(`SELECT timestamp, name FROM migrations ORDER BY id`),
  };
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
  expected: { code: string; constraint?: string; column?: string },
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
  if (expected.column) {
    expect(driverError?.column).toBe(expected.column);
  }
}

async function createUser(overrides: Partial<User>): Promise<User> {
  const user = new User();
  user.name = overrides.name ?? 'Test User';
  user.username = overrides.username ?? 'test.user';
  user.passwordHash = overrides.passwordHash ?? 'argon2id-test-hash';
  user.role = overrides.role ?? UserRole.Viewer;
  user.status = overrides.status ?? AccountStatus.Active;
  return dataSource.getRepository(User).save(user);
}

async function createCategory(
  overrides: Partial<AssetCategory>,
): Promise<AssetCategory> {
  const category = new AssetCategory();
  category.nameAr = overrides.nameAr ?? 'فئة اختبار';
  category.nameEn = overrides.nameEn ?? 'Test category';
  category.description = overrides.description ?? null;
  return dataSource.getRepository(AssetCategory).save(category);
}

async function createAsset(
  categoryId: string,
  createdByUserId: string,
  overrides: Partial<Asset> = {},
): Promise<Asset> {
  const asset = new Asset();
  asset.name = overrides.name ?? 'عمود إنارة';
  asset.nameSearch = overrides.nameSearch ?? 'عمود اناره';
  asset.categoryId = categoryId;
  asset.createdByUserId = createdByUserId;
  asset.location = overrides.location ?? KSA_POINT;
  asset.photoPath = overrides.photoPath ?? null;
  asset.notes = overrides.notes ?? null;
  asset.deletedAt = overrides.deletedAt ?? null;
  if (overrides.status !== undefined) {
    asset.status = overrides.status;
  }
  return dataSource.getRepository(Asset).save(asset);
}

async function findAssetRow(id: string): Promise<AssetRow> {
  const rows = await dataSource.query<AssetRow[]>(
    `SELECT id,
            asset_number,
            name,
            name_search,
            category_id,
            status::text AS status,
            photo_path,
            notes,
            created_by_user_id,
            deleted_at
     FROM assets
     WHERE id = $1`,
    [id],
  );

  expect(rows).toHaveLength(1);
  return rows[0];
}

function expectedFormattedType(column: ColumnMetadata): string {
  const type = String(column.type);
  if (type === 'timestamptz') {
    return 'timestamp with time zone';
  }
  if (type === 'enum') {
    return column.enumName ?? '';
  }
  if (type === 'geography') {
    return `geography(${column.spatialFeatureType},${column.srid})`;
  }
  return type;
}

function defaultText(column: ColumnMetadata): string {
  const value = column.default;
  if (typeof value === 'function') {
    return String(value());
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return '';
}

describe('Initial schema migration and entities (database integration)', () => {
  jest.setTimeout(60000);

  beforeAll(async () => {
    testDatabaseUrl = requireTestDatabaseUrl();
    await assertTestDatabaseReady(testDatabaseUrl);

    dataSource = createSchemaDataSource(testDatabaseUrl);
    await dataSource.initialize();

    // The database behind TEST_DATABASE_URL is disposable. Revert every
    // applied migration and clear any leftovers from an interrupted earlier
    // run so the first `migration:run` below exercises a fresh database.
    const migrationsTable = await dataSource.query<
      Array<{ table_name: string | null }>
    >(`SELECT to_regclass('public.migrations') AS table_name`);
    if (migrationsTable[0]?.table_name) {
      const applied = await dataSource.query<Array<{ name: string }>>(
        `SELECT name FROM "migrations"`,
      );
      for (let index = 0; index < applied.length; index += 1) {
        const revert = runMigrationCommand('migration:revert', testDatabaseUrl);
        expectSuccessful(revert, testDatabaseUrl);
      }
    }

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

    const firstRun = runMigrationCommand('migration:run', testDatabaseUrl);
    expectSuccessful(firstRun, testDatabaseUrl);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  describe('fresh migration', () => {
    it('enables PostGIS and pg_trgm, creates the three tables, enums, sequence, constraints, and every named index', async () => {
      const extensions = await dataSource.query<Array<{ extname: string }>>(
        `SELECT extname
         FROM pg_extension
         WHERE extname IN ('postgis', 'pg_trgm')
         ORDER BY extname`,
      );
      expect(extensions.map((row) => row.extname)).toEqual([
        'pg_trgm',
        'postgis',
      ]);

      const enums = await getEnums();
      expect(enums).toEqual([
        {
          typname: 'account_status',
          labels: ['active', 'inactive'],
        },
        {
          typname: 'asset_status',
          labels: ['good', 'needs_maintenance', 'out_of_service'],
        },
        {
          typname: 'user_role',
          labels: ['system_admin', 'viewer'],
        },
      ]);

      const columns = await getDbColumns();
      const columnsByTable = new Map<string, string[]>();
      for (const column of columns) {
        const list = columnsByTable.get(column.table_name) ?? [];
        list.push(column.column_name);
        columnsByTable.set(column.table_name, list);
      }

      expect(columnsByTable.get('users')).toEqual([
        'id',
        'name',
        'username',
        'password_hash',
        'role',
        'status',
        'created_at',
        'updated_at',
      ]);
      expect(columnsByTable.get('asset_categories')).toEqual([
        'id',
        'name_ar',
        'name_en',
        'description',
        'created_at',
        'updated_at',
      ]);
      expect(columnsByTable.get('assets')).toEqual([
        'id',
        'asset_number',
        'name',
        'name_search',
        'category_id',
        'status',
        'location',
        'photo_path',
        'notes',
        'created_by_user_id',
        'created_at',
        'updated_at',
        'deleted_at',
      ]);

      const columnMap = new Map(
        columns.map((column) => [
          `${column.table_name}.${column.column_name}`,
          column,
        ]),
      );

      expect(columnMap.has('users.email')).toBe(false);
      expect(columnMap.has('users.must_change_password')).toBe(false);

      const nullableColumns = columns
        .filter((column) => !column.is_not_null)
        .map((column) => `${column.table_name}.${column.column_name}`)
        .sort();
      expect(nullableColumns).toEqual([
        'asset_categories.description',
        'assets.deleted_at',
        'assets.notes',
        'assets.photo_path',
      ]);

      const location = columnMap.get('assets.location');
      expect(location).toMatchObject({
        formatted_type: 'geography(Point,4326)',
        is_not_null: true,
        default_expr: null,
      });

      const role = columnMap.get('users.role');
      expect(role).toMatchObject({
        formatted_type: 'user_role',
        is_not_null: true,
      });
      const accountStatus = columnMap.get('users.status');
      expect(accountStatus?.formatted_type).toBe('account_status');
      expect(accountStatus?.is_not_null).toBe(true);
      expect(accountStatus?.default_expr).toContain("'active'");
      const assetStatus = columnMap.get('assets.status');
      expect(assetStatus?.formatted_type).toBe('asset_status');
      expect(assetStatus?.is_not_null).toBe(true);
      expect(assetStatus?.default_expr).toContain("'good'");
      const assetNumber = columnMap.get('assets.asset_number');
      expect(assetNumber?.is_not_null).toBe(true);
      expect(assetNumber?.default_expr).toContain('AST-');
      expect(assetNumber?.default_expr).toContain('lpad');
      expect(assetNumber?.default_expr).toContain('asset_number_seq');
      expect(assetNumber?.default_expr).toContain('6');
      expect(assetNumber?.default_expr).toMatch(/'0'|0/);

      for (const timestampColumn of [
        'users.created_at',
        'users.updated_at',
        'asset_categories.created_at',
        'asset_categories.updated_at',
        'assets.created_at',
        'assets.updated_at',
      ]) {
        const column = columnMap.get(timestampColumn);
        expect(column?.formatted_type).toBe('timestamp with time zone');
        expect(column?.is_not_null).toBe(true);
        expect(column?.default_expr).toBe('now()');
      }

      const sequence = await dataSource.query<
        Array<{
          sequencename: string;
          data_type: string;
          start_value: string;
          increment_by: string;
        }>
      >(
        `SELECT sequencename, data_type, start_value, increment_by
         FROM pg_sequences
         WHERE schemaname = 'public' AND sequencename = 'asset_number_seq'`,
      );
      expect(sequence).toEqual([
        {
          sequencename: 'asset_number_seq',
          data_type: 'bigint',
          start_value: '1',
          increment_by: '1',
        },
      ]);

      const constraints = await dataSource.query<
        Array<{
          conname: string;
          contype: string;
          table_name: string;
          referenced_table: string | null;
          confdeltype: string | null;
          confupdtype: string | null;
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
                CASE WHEN con.contype = 'f'
                  THEN con.confupdtype::text
                  ELSE NULL
                END AS confupdtype
         FROM pg_constraint con
         WHERE con.connamespace = 'public'::regnamespace
           AND con.contype IN ('p', 'f')
           AND con.conrelid::regclass::text IN
             ('users', 'asset_categories', 'assets')
         ORDER BY con.conname`,
      );
      expect(constraints).toEqual([
        {
          conname: 'fk_assets_category',
          contype: 'f',
          table_name: 'assets',
          referenced_table: 'asset_categories',
          confdeltype: 'r',
          confupdtype: 'a',
        },
        {
          conname: 'fk_assets_created_by',
          contype: 'f',
          table_name: 'assets',
          referenced_table: 'users',
          confdeltype: 'r',
          confupdtype: 'a',
        },
        {
          conname: 'pk_asset_categories',
          contype: 'p',
          table_name: 'asset_categories',
          referenced_table: null,
          confdeltype: null,
          confupdtype: null,
        },
        {
          conname: 'pk_assets',
          contype: 'p',
          table_name: 'assets',
          referenced_table: null,
          confdeltype: null,
          confupdtype: null,
        },
        {
          conname: 'pk_users',
          contype: 'p',
          table_name: 'users',
          referenced_table: null,
          confdeltype: null,
          confupdtype: null,
        },
      ]);

      const indexes = await getNamedIndexes();
      const indexesByName = new Map(
        indexes.map((index) => [index.indexname, index]),
      );
      expect(
        NAMED_INDEXES.every((indexName) => indexesByName.has(indexName)),
      ).toBe(true);

      expect(indexesByName.get('uix_users_username_lower')).toMatchObject({
        table_name: 'users',
        is_unique: true,
        method: 'btree',
        predicate: null,
      });
      expect(indexesByName.get('uix_users_username_lower')?.definition).toMatch(
        /lower\(/,
      );
      expect(
        indexesByName.get('uix_users_username_lower')?.definition,
      ).toContain('username');

      expect(indexesByName.get('uix_asset_categories_name_ar')).toMatchObject({
        table_name: 'asset_categories',
        is_unique: true,
        method: 'btree',
        predicate: null,
      });
      expect(
        indexesByName.get('uix_asset_categories_name_ar')?.definition,
      ).toContain('name_ar');

      expect(
        indexesByName.get('uix_asset_categories_name_en_lower'),
      ).toMatchObject({
        table_name: 'asset_categories',
        is_unique: true,
        method: 'btree',
        predicate: null,
      });
      expect(
        indexesByName.get('uix_asset_categories_name_en_lower')?.definition,
      ).toMatch(/lower\(/);
      expect(
        indexesByName.get('uix_asset_categories_name_en_lower')?.definition,
      ).toMatch(/trim/i);
      expect(
        indexesByName.get('uix_asset_categories_name_en_lower')?.definition,
      ).toContain('name_en');

      expect(indexesByName.get('uix_assets_asset_number')).toMatchObject({
        table_name: 'assets',
        is_unique: true,
        method: 'btree',
        predicate: null,
      });

      expect(indexesByName.get('ix_assets_category_id')).toMatchObject({
        table_name: 'assets',
        is_unique: false,
        method: 'btree',
        predicate: null,
      });

      for (const partialIndexName of [
        'ix_assets_status',
        'ix_assets_created_at',
        'gix_assets_location',
        'gin_assets_name_search_trgm',
        'gin_assets_asset_number_trgm',
      ]) {
        const partialIndex = indexesByName.get(partialIndexName);
        expect(partialIndex).toBeDefined();
        expect(partialIndex?.predicate).toMatch(/deleted_at IS NULL/);
      }

      expect(indexesByName.get('ix_assets_created_by')).toMatchObject({
        table_name: 'assets',
        is_unique: false,
        method: 'btree',
        predicate: null,
      });

      expect(indexesByName.get('gix_assets_location')).toMatchObject({
        table_name: 'assets',
        is_unique: false,
        method: 'gist',
      });
      expect(indexesByName.get('gix_assets_location')?.definition).toContain(
        'location',
      );

      expect(indexesByName.get('gin_assets_name_search_trgm')).toMatchObject({
        table_name: 'assets',
        is_unique: false,
        method: 'gin',
      });
      expect(
        indexesByName.get('gin_assets_name_search_trgm')?.definition,
      ).toContain('name_search');
      expect(
        indexesByName.get('gin_assets_name_search_trgm')?.definition,
      ).toContain('gin_trgm_ops');

      expect(indexesByName.get('gin_assets_asset_number_trgm')).toMatchObject({
        table_name: 'assets',
        is_unique: false,
        method: 'gin',
      });
      expect(
        indexesByName.get('gin_assets_asset_number_trgm')?.definition,
      ).toContain('asset_number');
      expect(
        indexesByName.get('gin_assets_asset_number_trgm')?.definition,
      ).toContain('gin_trgm_ops');
    });

    it('records the migration once and makes a second migration:run a no-op', async () => {
      const migrations = await dataSource.query<
        Array<{ name: string; timestamp: string }>
      >(`SELECT name, timestamp FROM migrations ORDER BY id`);
      const initialRows = migrations.filter(
        (row) => row.name === MIGRATION_NAME,
      );
      expect(initialRows).toEqual([
        { name: MIGRATION_NAME, timestamp: '1797498845268' },
      ]);
      expect(new Set(migrations.map((row) => row.name)).size).toBe(
        migrations.length,
      );

      const before = await schemaSnapshot();
      const secondRun = runMigrationCommand('migration:run', testDatabaseUrl);
      expectSuccessful(secondRun, testDatabaseUrl);

      const after = await schemaSnapshot();
      expect(after).toEqual(before);

      const migrationsAfter = await dataSource.query<Array<{ name: string }>>(
        `SELECT name FROM migrations ORDER BY id`,
      );
      expect(migrationsAfter).toHaveLength(migrations.length);
    });

    it('keeps entity metadata aligned with the migrated schema', async () => {
      const dbColumns = await getDbColumns();
      const dbColumnMap = new Map(
        dbColumns.map((column) => [
          `${column.table_name}.${column.column_name}`,
          column,
        ]),
      );

      const entities = [User, AssetCategory, Asset] as const;
      const entityTables = new Set<string>();

      for (const entity of entities) {
        const metadata = dataSource.getMetadata(entity);
        entityTables.add(metadata.tableName);

        const metadataColumnNames = metadata.columns
          .map((column) => column.databaseName)
          .sort();
        const dbColumnNames = dbColumns
          .filter((column) => column.table_name === metadata.tableName)
          .map((column) => column.column_name)
          .sort();
        expect(metadataColumnNames).toEqual(dbColumnNames);

        for (const column of metadata.columns) {
          const dbColumn = dbColumnMap.get(
            `${metadata.tableName}.${column.databaseName}`,
          );
          expect(dbColumn).toBeDefined();
          expect(column.isNullable).toBe(!dbColumn?.is_not_null);
          expect(String(column.type)).toBeDefined();
          expect(expectedFormattedType(column)).toBe(dbColumn?.formatted_type);

          if (dbColumn?.default_expr === null) {
            expect(column.default).toBeUndefined();
          } else {
            expect(column.default).toBeDefined();
          }
        }
      }

      expect(Array.from(entityTables).sort()).toEqual([
        'asset_categories',
        'assets',
        'users',
      ]);

      const userMetadata = dataSource.getMetadata(User);
      const categoryMetadata = dataSource.getMetadata(AssetCategory);
      const assetMetadata = dataSource.getMetadata(Asset);

      const userStatusColumn = userMetadata.columns.find(
        (column) => column.databaseName === 'status',
      );
      expect(userStatusColumn?.enumName).toBe('account_status');
      expect(userStatusColumn?.enum).toEqual(['active', 'inactive']);
      expect(defaultText(userStatusColumn!)).toBe('active');
      expect(dbColumnMap.get('users.status')?.default_expr).toContain(
        "'active'",
      );

      const userRoleColumn = userMetadata.columns.find(
        (column) => column.databaseName === 'role',
      );
      expect(userRoleColumn?.enumName).toBe('user_role');
      expect(userRoleColumn?.enum).toEqual(['system_admin', 'viewer']);

      const assetStatusColumn = assetMetadata.columns.find(
        (column) => column.databaseName === 'status',
      );
      expect(assetStatusColumn?.enumName).toBe('asset_status');
      expect(assetStatusColumn?.enum).toEqual([
        'good',
        'needs_maintenance',
        'out_of_service',
      ]);
      expect(defaultText(assetStatusColumn!)).toBe('good');

      const assetNumberColumn = assetMetadata.columns.find(
        (column) => column.databaseName === 'asset_number',
      );
      expect(assetNumberColumn?.isInsert).toBe(false);
      expect(assetNumberColumn?.isUpdate).toBe(false);
      expect(defaultText(assetNumberColumn!)).toContain('AST-');
      expect(defaultText(assetNumberColumn!)).toContain('lpad');
      expect(defaultText(assetNumberColumn!)).toContain('asset_number_seq');

      const locationColumn = assetMetadata.columns.find(
        (column) => column.databaseName === 'location',
      );
      expect(locationColumn).toMatchObject({
        type: 'geography',
        spatialFeatureType: 'Point',
        srid: 4326,
        isNullable: false,
      });

      const metadataIndexes = [
        ...userMetadata.indices,
        ...categoryMetadata.indices,
        ...assetMetadata.indices,
      ];
      const metadataIndexNames = metadataIndexes.map((index) => index.name);
      for (const expectedIndexName of NAMED_INDEXES) {
        expect(metadataIndexNames).toContain(expectedIndexName);
      }

      const assetStatusIndex = assetMetadata.indices.find(
        (index) => index.name === 'ix_assets_status',
      );
      expect(assetStatusIndex?.where).toMatch(/deleted_at/);
      expect(assetStatusIndex?.columns.map((c) => c.databaseName)).toEqual([
        'status',
      ]);

      const locationIndex = assetMetadata.indices.find(
        (index) => index.name === 'gix_assets_location',
      );
      expect(locationIndex?.type).toBe('gist');
      expect(locationIndex?.where).toMatch(/deleted_at/);

      const categoryNameIndex = categoryMetadata.indices.find(
        (index) => index.name === 'uix_asset_categories_name_ar',
      );
      expect(categoryNameIndex?.isUnique).toBe(true);
      expect(categoryNameIndex?.columns.map((c) => c.databaseName)).toEqual([
        'name_ar',
      ]);
    });
  });

  describe('entity behavior and constraints', () => {
    it('generates UUID v7 identifiers in the application on insert', async () => {
      const user = await createUser({ username: 'uuid.user' });
      const category = await createCategory({
        nameAr: 'فئة المعرف',
        nameEn: 'Identifier category',
      });
      const asset = await createAsset(category.id, user.id);

      expect(user.id).toMatch(UUID_V7_PATTERN);
      expect(category.id).toMatch(UUID_V7_PATTERN);
      expect(asset.id).toMatch(UUID_V7_PATTERN);

      const stored = await dataSource.query<
        Array<{ id: string; table_name: string }>
      >(
        `SELECT id, 'users' AS table_name FROM users WHERE id = $1
         UNION ALL
         SELECT id, 'asset_categories' AS table_name FROM asset_categories WHERE id = $2
         UNION ALL
         SELECT id, 'assets' AS table_name FROM assets WHERE id = $3`,
        [user.id, category.id, asset.id],
      );
      expect(stored).toHaveLength(3);
    });

    it('applies enum defaults active and good and rejects invalid enum values', async () => {
      const defaultUserRows = await dataSource.query<
        Array<{ id: string; status: string }>
      >(
        `INSERT INTO users (id, name, username, password_hash, role)
         VALUES ('0197ffff-ffff-7fff-8fff-ffffffffffff', 'Default Status', 'default.status', 'hash', 'viewer')
         RETURNING id, status::text AS status`,
      );
      expect(defaultUserRows[0]?.status).toBe('active');

      const category = await createCategory({
        nameAr: 'فئة الحالات',
        nameEn: 'Status category',
      });
      const assetRows = await dataSource.query<
        Array<{ id: string; status: string; asset_number: string }>
      >(
        `INSERT INTO assets (id, name, name_search, category_id, location, created_by_user_id)
         VALUES (
           '0197ffff-ffff-7fff-9fff-ffffffffffff',
           'حالة افتراضية',
           'حاله افتراضيه',
           $1,
           ST_SetSRID(ST_MakePoint(46.6753, 24.7136), 4326)::geography,
           '0197ffff-ffff-7fff-8fff-ffffffffffff'
         )
         RETURNING id, status::text AS status, asset_number`,
        [category.id],
      );
      expect(assetRows[0]?.status).toBe('good');
      expect(assetRows[0]?.asset_number).toMatch(/^AST-\d{6,}$/);

      const savedUser = await dataSource
        .getRepository(User)
        .findOneByOrFail({ id: '0197ffff-ffff-7fff-8fff-ffffffffffff' });
      expect(savedUser.status).toBe(AccountStatus.Active);

      const savedAsset = await dataSource
        .getRepository(Asset)
        .findOneByOrFail({ id: '0197ffff-ffff-7fff-9fff-ffffffffffff' });
      expect(savedAsset.status).toBe(AssetStatus.Good);

      await expectDatabaseError(
        () =>
          dataSource.query(
            `INSERT INTO users (id, name, username, password_hash, role)
             VALUES ('0197ffff-ffff-7fff-afff-ffffffffffff', 'Bad Role', 'bad.role', 'hash', 'super_admin')`,
          ),
        { code: '22P02' },
      );
      await expectDatabaseError(
        () =>
          dataSource.query(
            `UPDATE assets SET status = 'broken' WHERE id = '0197ffff-ffff-7fff-9fff-ffffffffffff'`,
          ),
        { code: '22P02' },
      );
    });

    it('generates zero-padded unique asset numbers from the sequence and keeps them immutable on update', async () => {
      await dataSource.query(`TRUNCATE TABLE assets`);
      await dataSource.query(`ALTER SEQUENCE asset_number_seq RESTART WITH 1`);

      const user = await createUser({ username: 'asset.number.user' });
      const category = await createCategory({
        nameAr: 'فئة الترقيم',
        nameEn: 'Numbering category',
      });

      const first = await createAsset(category.id, user.id, {
        name: 'عمود إنارة',
        nameSearch: 'عمود اناره',
      });
      const second = await createAsset(category.id, user.id, {
        name: 'شجرة',
        nameSearch: 'شجره',
      });

      const firstRow = await findAssetRow(first.id);
      const secondRow = await findAssetRow(second.id);
      expect(firstRow.asset_number).toBe('AST-000001');
      expect(secondRow.asset_number).toBe('AST-000002');
      expect(firstRow.name).toBe('عمود إنارة');
      expect(firstRow.name_search).toBe('عمود اناره');

      const entityRepo = dataSource.getRepository(Asset);
      const loaded = await entityRepo.findOneByOrFail({ id: first.id });
      loaded.assetNumber = 'AST-999999';
      loaded.name = 'عمود إنارة معدل';
      await entityRepo.save(loaded);

      const updatedRow = await findAssetRow(first.id);
      expect(updatedRow.asset_number).toBe('AST-000001');
      expect(updatedRow.name).toBe('عمود إنارة معدل');

      const explicitNumberAsset = new Asset();
      explicitNumberAsset.name = 'رقم صريح';
      explicitNumberAsset.nameSearch = 'رقم صريح';
      explicitNumberAsset.categoryId = category.id;
      explicitNumberAsset.createdByUserId = user.id;
      explicitNumberAsset.location = KSA_POINT;
      explicitNumberAsset.photoPath = null;
      explicitNumberAsset.notes = null;
      explicitNumberAsset.deletedAt = null;
      explicitNumberAsset.assetNumber = 'AST-777777';
      await entityRepo.save(explicitNumberAsset);
      const explicitRow = await findAssetRow(explicitNumberAsset.id);
      expect(explicitRow.asset_number).toBe('AST-000003');

      await expectDatabaseError(
        () =>
          dataSource.query(
            `INSERT INTO assets (id, asset_number, name, name_search, category_id, location, created_by_user_id)
             VALUES ($1, 'AST-000001', 'مكرر', 'مكرر', $2, ST_SetSRID(ST_MakePoint(46.6753, 24.7136), 4326)::geography, $3)`,
            ['0197ffff-ffff-7fff-bfff-ffffffffffff', category.id, user.id],
          ),
        { code: '23505', constraint: 'uix_assets_asset_number' },
      );
    });

    it('rejects case-insensitive duplicate usernames and locally stored username casing', async () => {
      const username = 'Mixed.Case.User';
      await createUser({ username });

      const stored = await dataSource.query<Array<{ username: string }>>(
        `SELECT username FROM users WHERE lower(username) = lower($1)`,
        [username],
      );
      expect(stored).toEqual([{ username }]);

      await expectDatabaseError(
        () => createUser({ username: username.toLowerCase() }),
        { code: '23505', constraint: 'uix_users_username_lower' },
      );
    });

    it('rejects duplicate Arabic category names and case/trim duplicates of English names', async () => {
      await createCategory({
        nameAr: 'الأشجار',
        nameEn: 'Trees',
      });

      await expectDatabaseError(
        () =>
          createCategory({
            nameAr: 'الأشجار',
            nameEn: 'Different English',
          }),
        { code: '23505', constraint: 'uix_asset_categories_name_ar' },
      );

      await createCategory({
        nameAr: 'اللوحات الإرشادية',
        nameEn: 'Guide signs',
      });

      await expectDatabaseError(
        () =>
          createCategory({
            nameAr: 'لوحات أخرى',
            nameEn: '  guide SIGNS  ',
          }),
        { code: '23505', constraint: 'uix_asset_categories_name_en_lower' },
      );
    });

    it('stores required geography points and rejects a missing location', async () => {
      const user = await createUser({ username: 'geo.user' });
      const category = await createCategory({
        nameAr: 'فئة الموقع',
        nameEn: 'Location category',
      });
      const asset = await createAsset(category.id, user.id, {
        location: {
          type: 'Point',
          coordinates: [46.6753, 24.7136],
        },
      });

      const spatialRows = await dataSource.query<
        Array<{
          geom_type: string;
          srid: number;
          lng: number;
          lat: number;
        }>
      >(
        `SELECT ST_GeometryType(location::geometry) AS geom_type,
                ST_SRID(location::geometry) AS srid,
                ST_X(location::geometry) AS lng,
                ST_Y(location::geometry) AS lat
         FROM assets
         WHERE id = $1`,
        [asset.id],
      );
      expect(spatialRows).toHaveLength(1);
      expect(spatialRows[0]?.geom_type).toBe('ST_Point');
      expect(spatialRows[0]?.srid).toBe(4326);
      expect(spatialRows[0]?.lng).toBeCloseTo(46.6753, 5);
      expect(spatialRows[0]?.lat).toBeCloseTo(24.7136, 5);

      const loaded = await dataSource
        .getRepository(Asset)
        .findOneByOrFail({ id: asset.id });
      expect(loaded.location.type).toBe('Point');
      expect(loaded.location.coordinates[0]).toBeCloseTo(46.6753, 5);
      expect(loaded.location.coordinates[1]).toBeCloseTo(24.7136, 5);

      await expectDatabaseError(
        () =>
          dataSource.query(
            `INSERT INTO assets (id, name, name_search, category_id, created_by_user_id)
             VALUES ('0197ffff-ffff-7fff-cfff-ffffffffffff', 'بلا موقع', 'بلا موقع', $1, $2)`,
            [category.id, user.id],
          ),
        { code: '23502', column: 'location' },
      );
    });

    it('retains soft-deleted assets with their photo_path and blocks deleting referenced categories and creators', async () => {
      const user = await createUser({ username: 'soft.delete.user' });
      const category = await createCategory({
        nameAr: 'فئة الحذف',
        nameEn: 'Soft delete category',
      });
      const asset = await createAsset(category.id, user.id, {
        photoPath: 'assets/0197ffff-ffff-7fff-dfff-ffffffffffff/photo.jpg',
      });

      const repo = dataSource.getRepository(Asset);
      const loaded = await repo.findOneByOrFail({ id: asset.id });
      const deletedAt = new Date();
      loaded.deletedAt = deletedAt;
      await repo.save(loaded);

      const retained = await findAssetRow(asset.id);
      expect(retained.deleted_at).not.toBeNull();
      expect(retained.photo_path).toBe(loaded.photoPath);

      await expectDatabaseError(
        () =>
          dataSource.query(`DELETE FROM asset_categories WHERE id = $1`, [
            category.id,
          ]),
        { code: '23001', constraint: 'fk_assets_category' },
      );
      await expectDatabaseError(
        () => dataSource.query(`DELETE FROM users WHERE id = $1`, [user.id]),
        { code: '23001', constraint: 'fk_assets_created_by' },
      );

      const stillThere = await findAssetRow(asset.id);
      expect(stillThere.photo_path).toBe(loaded.photoPath);
    });
  });

  describe('migration revert', () => {
    it('reverts every applied migration in reverse order and keeps unrelated objects', async () => {
      await dataSource.query(
        `CREATE TABLE "revert_sentinel" ("id" integer NOT NULL)`,
      );
      await dataSource.query(`INSERT INTO "revert_sentinel" ("id") VALUES (1)`);

      const applied = await dataSource.query<Array<{ name: string }>>(
        `SELECT name FROM migrations ORDER BY id DESC`,
      );
      expect(applied.length).toBeGreaterThan(0);
      expect(applied.map((row) => row.name)).toContain(MIGRATION_NAME);

      for (let index = 0; index < applied.length; index += 1) {
        const revert = runMigrationCommand('migration:revert', testDatabaseUrl);
        expectSuccessful(revert, testDatabaseUrl);

        const remaining = await dataSource.query<Array<{ name: string }>>(
          `SELECT name FROM migrations ORDER BY id DESC`,
        );
        expect(remaining.map((row) => row.name)).toEqual(
          applied.slice(index + 1).map((row) => row.name),
        );
      }

      const tables = await dataSource.query<
        Array<{ table_name: string | null }>
      >(`SELECT to_regclass('public.users') AS table_name`);
      expect(tables[0]?.table_name).toBeNull();
      const categoryTable = await dataSource.query<
        Array<{ table_name: string | null }>
      >(`SELECT to_regclass('public.asset_categories') AS table_name`);
      expect(categoryTable[0]?.table_name).toBeNull();
      const assetTable = await dataSource.query<
        Array<{ table_name: string | null }>
      >(`SELECT to_regclass('public.assets') AS table_name`);
      expect(assetTable[0]?.table_name).toBeNull();

      const sequence = await dataSource.query<
        Array<{ table_name: string | null }>
      >(`SELECT to_regclass('public.asset_number_seq') AS table_name`);
      expect(sequence[0]?.table_name).toBeNull();

      const enumTypes = await dataSource.query<Array<{ typname: string }>>(
        `SELECT typname
         FROM pg_type
         WHERE typname IN ('user_role', 'account_status', 'asset_status')`,
      );
      expect(enumTypes).toEqual([]);

      const leftoverIndexes = await dataSource.query<
        Array<{ indexname: string }>
      >(
        `SELECT indexname
         FROM pg_indexes
         WHERE schemaname = 'public'
           AND indexname = ANY($1::text[])`,
        [NAMED_INDEXES],
      );
      expect(leftoverIndexes).toEqual([]);

      const migrations = await dataSource.query<Array<{ name: string }>>(
        `SELECT name FROM migrations ORDER BY id`,
      );
      expect(migrations).toEqual([]);

      const extensions = await dataSource.query<Array<{ extname: string }>>(
        `SELECT extname
         FROM pg_extension
         WHERE extname IN ('postgis', 'pg_trgm')
         ORDER BY extname`,
      );
      expect(extensions.map((row) => row.extname)).toEqual([
        'pg_trgm',
        'postgis',
      ]);

      const sentinel = await dataSource.query<Array<{ id: number }>>(
        `SELECT id FROM "revert_sentinel"`,
      );
      expect(sentinel).toEqual([{ id: 1 }]);
      await dataSource.query(`DROP TABLE "revert_sentinel"`);
    });
  });
});
