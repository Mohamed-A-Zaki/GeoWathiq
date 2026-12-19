import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { DataSource, EntityManager } from 'typeorm';
import { uuidv7 } from 'uuidv7';
import { validatePhotoFile } from '../../common/validation/photo';
import { getPasswordError } from '../../common/validation/rules';
import type { AppConfig } from '../../config/configuration';
import { parseEnv } from '../../config/env.validation';
import {
  AssetStatus,
  type GeoJsonPoint,
} from '../../modules/assets/entities/asset.entity';
import { normalizeAssetNameForSearch } from '../../common/search/asset-name-normalizer';
import { AssetCategory } from '../../modules/categories/entities/asset-category.entity';
import {
  AccountStatus,
  User,
  UserRole,
} from '../../modules/users/entities/user.entity';
import { AppDataSource } from '../data-source';
import {
  DEMO_ACCOUNT_COUNT,
  DEMO_ACTIVE_ACCOUNT_COUNT,
  DEMO_CATEGORIES,
  DEMO_CATEGORY_COUNT,
  DEMO_DENSE_CLUSTER_ASSET_COUNT,
  DEMO_INACTIVE_ACCOUNT_COUNT,
  DEMO_INITIAL_CATEGORY_COUNT,
  DEMO_JPG_PHOTO_COUNT,
  DEMO_NON_DELETED_ASSET_COUNT,
  DEMO_PNG_PHOTO_COUNT,
  DEMO_PHOTO_ASSET_COUNT,
  DEMO_REGISTRATION_DATE_END,
  DEMO_REGISTRATION_DATE_START,
  DEMO_SEED_REVISION,
  DEMO_SOFT_DELETED_ASSET_COUNT,
  DEMO_STATUS_GOOD_COUNT,
  DEMO_STATUS_NEEDS_MAINTENANCE_COUNT,
  DEMO_STATUS_OUT_OF_SERVICE_COUNT,
  DEMO_SYSTEM_ADMIN_COUNT,
  DEMO_TEST_CATEGORY_COUNT,
  DEMO_TOTAL_ASSET_COUNT,
  DEMO_USERS,
  DEMO_VIEWER_COUNT,
  demoAssetCategoryIndex,
  demoAssetCreatedAt,
  demoAssetLocation,
  demoAssetName,
  demoAssetNotes,
  demoAssetStatus,
  demoPhotoFormat,
  demoSoftDeletedTimestamps,
  type DemoCategoryDefinition,
} from './demo-data';
import { demoPlaceholderJpeg, solidColorPng } from './placeholder-photo';
import {
  argon2ParametersFromConfig,
  hashPasswordWithArgon2id,
  sanitizeSeedError,
  SeedValidationError,
  type Argon2SeedParameters,
  type SeedValidationIssue,
} from './seed-shared';

const DEMO_ASSET_INSERT_CHUNK_SIZE = 500;
const PRODUCTION_REFUSAL_MESSAGE =
  'seed:demo refuses to run when NODE_ENV=production; demo data is local/test-only and is never inserted in production.';
const MIGRATION_REQUIRED_MESSAGE =
  'Database schema is not migrated. Run `yarn migration:run` before `seed:demo`.';

export class DemoSeedRefusedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DemoSeedRefusedError';
  }
}

export interface DemoSeedSummary {
  revision: number;
  accounts: {
    total: number;
    systemAdmin: number;
    viewer: number;
    active: number;
    inactive: number;
  };
  categories: {
    total: number;
    initial: number;
    test: number;
  };
  assets: {
    nonDeleted: number;
    softDeleted: number;
    total: number;
    byStatus: Record<AssetStatus, number>;
    denseCluster: number;
    perCategoryNonDeleted: number;
  };
  photos: {
    total: number;
    png: number;
    jpg: number;
  };
  registrationDates: {
    from: string;
    to: string;
  };
  argon2id: Argon2SeedParameters;
}

interface DemoUserRow {
  id: string;
  name: string;
  username: string;
  passwordHash: string;
  role: UserRole;
  status: AccountStatus;
}

interface DemoCategoryRow {
  id: string;
  definition: DemoCategoryDefinition;
}

interface DemoAssetInsertRow {
  id: string;
  name: string;
  nameSearch: string;
  categoryId: string;
  status: AssetStatus;
  location: GeoJsonPoint;
  photoPath: string | null;
  notes: string;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

interface DomainTableCounts {
  users: number;
  asset_categories: number;
  assets: number;
}

/** Refuses immediately when the raw environment requests production. */
export function assertDemoSeedAllowedEnv(
  env: NodeJS.ProcessEnv = process.env,
): void {
  if ((env.NODE_ENV ?? '').trim() === 'production') {
    throw new DemoSeedRefusedError(PRODUCTION_REFUSAL_MESSAGE);
  }
}

/** Guard for programmatic callers using validated configuration. */
export function assertDemoSeedProductionRefusal(config: AppConfig): void {
  if (config.isProduction || config.nodeEnv === 'production') {
    throw new DemoSeedRefusedError(PRODUCTION_REFUSAL_MESSAGE);
  }
}

function assertValidDemoPassword(password: string): void {
  const error = getPasswordError(password);

  if (error) {
    const issues: SeedValidationIssue[] = [
      { variable: 'DEMO_PASSWORD', code: error },
    ];
    throw new SeedValidationError('Invalid demo password', issues);
  }
}

/**
 * Reads and validates the seed-only demo password with the TASK-008 password
 * rules. The value is never included in errors or logs.
 */
export function parseDemoPassword(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const password = env.DEMO_PASSWORD ?? '';
  assertValidDemoPassword(password);
  return password;
}

function resetProcedureMessage(counts: DomainTableCounts): string {
  return [
    'seed:demo requires a freshly migrated, empty database dedicated to local demo data.',
    `Found existing rows (users: ${counts.users}, asset_categories: ${counts.asset_categories}, assets: ${counts.assets}); nothing was inserted.`,
    'Reset procedure:',
    '  1. Drop and recreate the dedicated demo database (for example: DROP DATABASE geowathiq_demo; CREATE DATABASE geowathiq_demo;).',
    '  2. Point DATABASE_URL at that database and run `yarn migration:run`.',
    '  3. Set DEMO_PASSWORD (test-only) and run `yarn seed:demo`.',
    'See backend/src/database/seeds/README.md.',
  ].join('\n');
}

async function assertDomainTablesEmpty(manager: EntityManager): Promise<void> {
  const tables = await manager.query<
    Array<{
      users: string | null;
      asset_categories: string | null;
      assets: string | null;
    }>
  >(
    `SELECT to_regclass('public.users') AS users,
            to_regclass('public.asset_categories') AS asset_categories,
            to_regclass('public.assets') AS assets`,
  );
  const schema = tables[0];

  if (!schema?.users || !schema.asset_categories || !schema.assets) {
    throw new Error(MIGRATION_REQUIRED_MESSAGE);
  }

  const countRows = await manager.query<DomainTableCounts[]>(
    `SELECT (SELECT count(*) FROM users)::int AS users,
            (SELECT count(*) FROM asset_categories)::int AS asset_categories,
            (SELECT count(*) FROM assets)::int AS assets`,
  );
  const raw = countRows[0];
  const counts: DomainTableCounts = {
    users: Number(raw?.users ?? 0),
    asset_categories: Number(raw?.asset_categories ?? 0),
    assets: Number(raw?.assets ?? 0),
  };

  if (counts.users > 0 || counts.asset_categories > 0 || counts.assets > 0) {
    throw new DemoSeedRefusedError(resetProcedureMessage(counts));
  }
}

async function prepareDemoPhoto(
  uploadsDir: string,
  assetId: string,
  category: DemoCategoryDefinition,
  format: 'png' | 'jpg',
  createdDirectories: Set<string>,
): Promise<string> {
  const extension = format === 'png' ? 'png' : 'jpg';
  const filename = `${randomUUID()}.${extension}`;
  const relativePath = path.posix.join('assets', assetId, filename);
  const absolutePath = path.resolve(uploadsDir, relativePath);
  const buffer =
    format === 'png' ? solidColorPng(8, category.color) : demoPlaceholderJpeg();
  const validationError = validatePhotoFile({
    originalname: filename,
    size: buffer.length,
    buffer,
  });

  if (validationError) {
    throw new Error(
      `Generated demo photo failed validation (${validationError})`,
    );
  }

  const directory = path.dirname(absolutePath);
  await mkdir(directory, { recursive: true });
  createdDirectories.add(directory);
  await writeFile(absolutePath, buffer);

  return relativePath;
}

async function insertAssetChunk(
  manager: EntityManager,
  rows: DemoAssetInsertRow[],
): Promise<void> {
  if (rows.length === 0) {
    return;
  }

  const parameters: unknown[] = [];
  const tuples = rows.map((row) => {
    const first = parameters.length + 1;
    const { coordinates } = row.location;
    parameters.push(
      row.id,
      row.name,
      row.nameSearch,
      row.categoryId,
      row.status,
      coordinates[0],
      coordinates[1],
      row.photoPath,
      row.notes,
      row.createdByUserId,
      row.createdAt,
      row.updatedAt,
      row.deletedAt,
    );

    return (
      `($${first}, $${first + 1}, $${first + 2}, $${first + 3}, ` +
      `$${first + 4}::asset_status, ` +
      `ST_SetSRID(ST_MakePoint($${first + 5}, $${first + 6}), 4326)::geography, ` +
      `$${first + 7}, $${first + 8}, $${first + 9}, $${first + 10}, ` +
      `$${first + 11}, $${first + 12})`
    );
  });

  await manager.query(
    `INSERT INTO assets (
       id, name, name_search, category_id, status, location, photo_path,
       notes, created_by_user_id, created_at, updated_at, deleted_at
     ) VALUES ${tuples.join(', ')}`,
    parameters,
  );
}

/**
 * Inserts the complete opt-in demo dataset into a freshly migrated, empty
 * database in one transaction. Every coordinate is checked against the shared
 * KSA boundary before insertion; generated photos are written under
 * `UPLOADS_DIR/assets/<asset-id>/<uuid>.<ext>` and removed again if the
 * transaction fails. Nothing is inserted when the guard or validation fails.
 */
export async function seedDemo(
  dataSource: DataSource,
  config: AppConfig,
  demoPassword: string,
): Promise<DemoSeedSummary> {
  assertDemoSeedProductionRefusal(config);
  assertValidDemoPassword(demoPassword);

  const createdDirectories = new Set<string>();
  const uploadsDir = path.resolve(config.uploadsDir);

  try {
    return await dataSource.transaction(async (manager) => {
      await assertDomainTablesEmpty(manager);

      const userRows: DemoUserRow[] = await Promise.all(
        DEMO_USERS.map(async (definition) => ({
          id: uuidv7(),
          name: definition.name,
          username: definition.username,
          passwordHash: await hashPasswordWithArgon2id(demoPassword, config),
          role: definition.role,
          status: definition.status,
        })),
      );
      await manager.getRepository(User).insert(userRows);

      const categoryRows: DemoCategoryRow[] = DEMO_CATEGORIES.map(
        (definition) => ({
          id: uuidv7(),
          definition,
        }),
      );
      await manager.getRepository(AssetCategory).insert(
        categoryRows.map(({ id, definition }) => ({
          id,
          nameAr: definition.nameAr,
          nameEn: definition.nameEn,
          description: definition.description,
        })),
      );

      const creatorIds = userRows
        .filter(
          (user) =>
            user.role === UserRole.SystemAdmin &&
            user.status === AccountStatus.Active,
        )
        .map((user) => user.id);

      if (creatorIds.length === 0) {
        throw new Error('Demo seed requires at least one active System Admin');
      }

      let pendingRows: DemoAssetInsertRow[] = [];

      for (let index = 0; index < DEMO_NON_DELETED_ASSET_COUNT; index += 1) {
        const category = categoryRows[demoAssetCategoryIndex(index)];
        const status = demoAssetStatus(index);
        const location = demoAssetLocation(index, false);
        const name = demoAssetName(index, category.definition);
        const assetId = uuidv7();
        const photoFormat = demoPhotoFormat(index);
        const photoPath = photoFormat
          ? await prepareDemoPhoto(
              uploadsDir,
              assetId,
              category.definition,
              photoFormat,
              createdDirectories,
            )
          : null;
        const createdAt = demoAssetCreatedAt(index);

        pendingRows.push({
          id: assetId,
          name,
          nameSearch: normalizeAssetNameForSearch(name),
          categoryId: category.id,
          status,
          location,
          photoPath,
          notes: demoAssetNotes(status, index),
          createdByUserId: creatorIds[index % creatorIds.length],
          createdAt,
          updatedAt: createdAt,
          deletedAt: null,
        });

        if (pendingRows.length === DEMO_ASSET_INSERT_CHUNK_SIZE) {
          await insertAssetChunk(manager, pendingRows);
          pendingRows = [];
        }
      }

      for (let index = 0; index < DEMO_SOFT_DELETED_ASSET_COUNT; index += 1) {
        const category = categoryRows[demoAssetCategoryIndex(index)];
        const status = demoAssetStatus(DEMO_NON_DELETED_ASSET_COUNT + index);
        const location = demoAssetLocation(index, true);
        const name = demoAssetName(
          DEMO_NON_DELETED_ASSET_COUNT + index,
          category.definition,
        );
        const { createdAt, deletedAt } = demoSoftDeletedTimestamps(index);

        pendingRows.push({
          id: uuidv7(),
          name,
          nameSearch: normalizeAssetNameForSearch(name),
          categoryId: category.id,
          status,
          location,
          photoPath: null,
          notes: demoAssetNotes(status, DEMO_NON_DELETED_ASSET_COUNT + index),
          createdByUserId: creatorIds[index % creatorIds.length],
          createdAt,
          updatedAt: deletedAt,
          deletedAt,
        });
      }

      await insertAssetChunk(manager, pendingRows);

      return buildSummary(config);
    });
  } catch (error) {
    await Promise.allSettled(
      Array.from(createdDirectories, (directory) =>
        rm(directory, { recursive: true, force: true }),
      ),
    );
    throw error;
  }
}

function buildSummary(config: AppConfig): DemoSeedSummary {
  return {
    revision: DEMO_SEED_REVISION,
    accounts: {
      total: DEMO_ACCOUNT_COUNT,
      systemAdmin: DEMO_SYSTEM_ADMIN_COUNT,
      viewer: DEMO_VIEWER_COUNT,
      active: DEMO_ACTIVE_ACCOUNT_COUNT,
      inactive: DEMO_INACTIVE_ACCOUNT_COUNT,
    },
    categories: {
      total: DEMO_CATEGORY_COUNT,
      initial: DEMO_INITIAL_CATEGORY_COUNT,
      test: DEMO_TEST_CATEGORY_COUNT,
    },
    assets: {
      nonDeleted: DEMO_NON_DELETED_ASSET_COUNT,
      softDeleted: DEMO_SOFT_DELETED_ASSET_COUNT,
      total: DEMO_TOTAL_ASSET_COUNT,
      byStatus: {
        [AssetStatus.Good]: DEMO_STATUS_GOOD_COUNT,
        [AssetStatus.NeedsMaintenance]: DEMO_STATUS_NEEDS_MAINTENANCE_COUNT,
        [AssetStatus.OutOfService]: DEMO_STATUS_OUT_OF_SERVICE_COUNT,
      },
      denseCluster: DEMO_DENSE_CLUSTER_ASSET_COUNT,
      perCategoryNonDeleted: DEMO_NON_DELETED_ASSET_COUNT / DEMO_CATEGORY_COUNT,
    },
    photos: {
      total: DEMO_PHOTO_ASSET_COUNT,
      png: DEMO_PNG_PHOTO_COUNT,
      jpg: DEMO_JPG_PHOTO_COUNT,
    },
    registrationDates: {
      from: DEMO_REGISTRATION_DATE_START,
      to: DEMO_REGISTRATION_DATE_END,
    },
    argon2id: argon2ParametersFromConfig(config),
  };
}

async function main(): Promise<void> {
  assertDemoSeedAllowedEnv(process.env);
  const config = parseEnv(process.env);
  assertDemoSeedProductionRefusal(config);
  const demoPassword = parseDemoPassword(process.env);

  await AppDataSource.initialize();
  try {
    const summary = await seedDemo(AppDataSource, config, demoPassword);
    console.log(`seed:demo complete: ${JSON.stringify(summary)}`);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error(sanitizeSeedError(error, [process.env.DEMO_PASSWORD]));
    process.exitCode = 1;
  });
}
