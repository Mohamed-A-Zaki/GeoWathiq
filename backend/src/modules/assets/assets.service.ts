import { buildWhereClause } from './data-access/search/asset-search.query';
import { resolveFilters } from './assets-search.service';
import type { AssetFilterQueryDto } from './dto/asset-query.dto';
export { AssetFilterQueryDto } from './dto/asset-query.dto';
import {
  BadRequestException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, type EntityManager } from 'typeorm';
import { uuidv7 } from 'uuidv7';
import { StructuredLogger } from '../../common/interceptors/structured-logger';
import type { AppConfig } from '../../config/configuration';
import {
  CategoriesService,
  type CategoryResponse,
} from '../categories/categories.service';
import {
  STORAGE_SERVICE,
  type PhotoUpload,
  type StorageService,
} from '../storage/storage.service';
import { normalizeAssetNameForSearch } from '../../common/search/asset-name-normalizer';
import type { CreateAssetDto } from './dto/create-asset.dto';
import type { UpdateAssetDto } from './dto/update-asset.dto';
import { AssetStatus } from './entities/asset.entity';

/** Category summary embedded in an asset response (PRD-013). */
export interface AssetCategorySummary {
  id: string;
  nameAr: string;
  nameEn: string;
}

export interface AssetLocationResponse {
  latitude: number;
  longitude: number;
}

/**
 * Asset shape returned by every assets endpoint (PROJECT-TECHNICAL-SPEC
 * "Assets"). `createdByUserId` records the registering session; storage keys,
 * `name_search`, and `deleted_at` are never exposed.
 */
export interface AssetResponse {
  id: string;
  assetNumber: string;
  name: string;
  category: AssetCategorySummary;
  status: AssetStatus;
  location: AssetLocationResponse;
  photoUrl: string | null;
  notes: string | null;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssetMutationContext {
  actorId: string;
  actorRole?: string;
  requestId: string;
  route: string;
  clientIp: string;
  method: string;
  /**
   * When false the service skips its own success and failure log entries so a
   * caller (assistant confirm) can emit one marked entry for the outcome.
   */
  logEvents?: boolean;
}

export interface AssetAggregateByCategory {
  categoryId: string;
  nameAr: string;
  nameEn: string;
  count: number;
}

export interface AssetAggregateByStatus {
  status: AssetStatus;
  count: number;
}

export interface AssetAggregates {
  total: number;
  byCategory: AssetAggregateByCategory[];
  byStatus: AssetAggregateByStatus[];
}

interface AssetRow {
  id: string;
  assetNumber: string;
  name: string;
  categoryId: string;
  status: AssetStatus;
  latitude: number | string;
  longitude: number | string;
  photoPath: string | null;
  notes: string | null;
  createdByUserId: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

const POSTGRES_FOREIGN_KEY_VIOLATION = '23503';
const ASSET_CATEGORY_FK = 'fk_assets_category';
const ASSET_STATUS_ORDER: readonly AssetStatus[] = [
  AssetStatus.Good,
  AssetStatus.NeedsMaintenance,
  AssetStatus.OutOfService,
];

const ASSET_SELECT = `
  "id",
  "asset_number" AS "assetNumber",
  "name",
  "category_id" AS "categoryId",
  "status",
  ST_Y("location"::geometry) AS "latitude",
  ST_X("location"::geometry) AS "longitude",
  "photo_path" AS "photoPath",
  "notes",
  "created_by_user_id" AS "createdByUserId",
  "created_at" AS "createdAt",
  "updated_at" AS "updatedAt"
`;

function assetNotFound(): NotFoundException {
  return new NotFoundException({
    code: 'ASSET_NOT_FOUND',
    message: 'Asset not found',
  });
}

function categoryNotFound(): NotFoundException {
  return new NotFoundException({
    code: 'CATEGORY_NOT_FOUND',
    message: 'Category not found',
  });
}

function emptyUpdate(): BadRequestException {
  return new BadRequestException({
    code: 'VALIDATION_FAILED',
    message: 'Validation failed',
    details: [
      {
        field: 'body',
        code: 'AT_LEAST_ONE_FIELD_REQUIRED',
        message:
          'At least one of name, categoryId, status, location, or notes is required',
      },
    ],
  });
}

interface PostgresErrorShape {
  code?: string;
  constraint?: string;
}

/** Reads PostgreSQL error details from a TypeORM driver error without leaks. */
function postgresErrorShape(error: unknown): PostgresErrorShape {
  if (error === null || typeof error !== 'object') {
    return {};
  }

  const candidate = error as {
    code?: unknown;
    constraint?: unknown;
    driverError?: unknown;
  };
  let driver: { code?: unknown; constraint?: unknown } | undefined;
  if (
    candidate.driverError !== null &&
    typeof candidate.driverError === 'object'
  ) {
    driver = candidate.driverError;
  }

  const code =
    typeof driver?.code === 'string'
      ? driver.code
      : typeof candidate.code === 'string'
        ? candidate.code
        : undefined;
  const constraint =
    typeof driver?.constraint === 'string'
      ? driver.constraint
      : typeof candidate.constraint === 'string'
        ? candidate.constraint
        : undefined;

  return { code, constraint };
}

function isCategoryForeignKeyViolation(error: unknown): boolean {
  const { code, constraint } = postgresErrorShape(error);
  return (
    code === POSTGRES_FOREIGN_KEY_VIOLATION && constraint === ASSET_CATEGORY_FK
  );
}

/**
 * TypeORM's PostgreSQL driver returns `[rows, affectedRowCount]` for UPDATE and
 * DELETE statements (even with `RETURNING`), while SELECT/INSERT return the
 * row array directly. Normalize both shapes for callers that need the rows.
 */
function returnedRows<T>(result: unknown): T[] {
  if (!Array.isArray(result)) {
    return [];
  }
  if (
    result.length === 2 &&
    Array.isArray(result[0]) &&
    typeof result[1] === 'number'
  ) {
    return result[0] as T[];
  }
  return result as T[];
}

function toIsoTimestamp(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function toAssetResponse(
  row: AssetRow,
  category: CategoryResponse,
): AssetResponse {
  return {
    id: row.id,
    assetNumber: row.assetNumber,
    name: row.name,
    category: {
      id: category.id,
      nameAr: category.nameAr,
      nameEn: category.nameEn,
    },
    status: row.status,
    location: {
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
    },
    photoUrl: row.photoPath ? `/api/v1/photos/${row.photoPath}` : null,
    notes: row.notes,
    createdByUserId: row.createdByUserId,
    createdAt: toIsoTimestamp(row.createdAt),
    updatedAt: toIsoTimestamp(row.updatedAt),
  };
}

/**
 * Asset data-access boundary for the assets module (ARCH-011). Other modules
 * consume these methods instead of importing the `Asset` entity directly.
 * Automatic fields (`asset_number`, `created_at`, `updated_at`) are generated
 * by PostgreSQL defaults and never written from client input.
 */
@Injectable()
export class AssetsService {
  private readonly logger: StructuredLogger;

  constructor(
    @Inject(DataSource) private readonly dataSource: DataSource,
    private readonly categoriesService: CategoriesService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
    configService: ConfigService,
  ) {
    const config = configService.getOrThrow<AppConfig>('app');
    this.logger = new StructuredLogger({
      logDir: config.logDir,
      logLevel: config.logLevel,
      logRetentionDays: config.logRetentionDays,
    });
  }

  async createAsset(
    dto: CreateAssetDto,
    photo: PhotoUpload,
    context: AssetMutationContext,
    manager?: EntityManager,
  ): Promise<AssetResponse> {
    const name = dto.name.trim();
    const category = await this.categoryOrThrow(dto.categoryId, manager);
    const id = uuidv7();
    const status = dto.status ?? AssetStatus.Good;
    const notes = dto.notes ?? null;
    const { latitude, longitude } = dto.location;
    let photoKey: string | null = null;

    try {
      photoKey = await this.storage.savePhoto(photo, { required: false });
      const executor = manager ?? this.dataSource;
      const rows = await executor.query<AssetRow[]>(
        `INSERT INTO "assets" (
           "id", "name", "name_search", "category_id", "status", "location",
           "photo_path", "notes", "created_by_user_id"
         )
         VALUES (
           $1, $2, $3, $4, $5::asset_status,
           ST_SetSRID(ST_MakePoint($6, $7), 4326)::geography,
           $8, $9, $10
         )
         RETURNING ${ASSET_SELECT}`,
        [
          id,
          name,
          normalizeAssetNameForSearch(name),
          category.id,
          status,
          longitude,
          latitude,
          photoKey,
          notes,
          context.actorId,
        ],
      );
      const row = rows[0];
      if (!row) {
        throw new Error('Asset insert returned no row');
      }

      if (context.logEvents !== false) {
        this.logger.securityEvent('asset_created', {
          requestId: context.requestId,
          method: context.method,
          route: context.route,
          statusCode: 201,
          actorId: context.actorId,
          actorRole: context.actorRole ?? 'system_admin',
          targetAssetId: row.id,
          action: 'create_asset',
          clientIp: context.clientIp,
        });
      }

      return toAssetResponse(row, category);
    } catch (error) {
      if (photoKey !== null) {
        try {
          await this.storage.removePhoto(photoKey);
        } catch {
          // Keep the original insert failure; the stored orphan is not served.
        }
      }
      if (isCategoryForeignKeyViolation(error)) {
        throw categoryNotFound();
      }
      if (!(error instanceof HttpException) && context.logEvents !== false) {
        this.logWriteFailure('asset_create_failed', context, error, id);
      }
      throw error;
    }
  }

  async getAsset(id: string): Promise<AssetResponse> {
    const row = await this.findAssetRow(id);
    const category = await this.categoryOrThrow(row.categoryId);
    return toAssetResponse(row, category);
  }

  async updateAsset(
    id: string,
    dto: UpdateAssetDto,
    context: AssetMutationContext,
    manager?: EntityManager,
  ): Promise<AssetResponse> {
    if (
      dto.name === undefined &&
      dto.categoryId === undefined &&
      dto.status === undefined &&
      dto.location === undefined &&
      dto.notes === undefined
    ) {
      throw emptyUpdate();
    }

    const executor = manager ?? this.dataSource;
    const existing = await this.findAssetRow(id, manager);
    const category = await this.categoryOrThrow(
      dto.categoryId ?? existing.categoryId,
      manager,
    );

    const assignments: string[] = [];
    const values: unknown[] = [id];
    let parameterIndex = 1;
    const changedFields: string[] = [];

    const addAssignment = (columnSql: string, value: unknown): void => {
      parameterIndex += 1;
      values.push(value);
      assignments.push(`${columnSql} = $${parameterIndex}`);
    };

    if (dto.name !== undefined) {
      const name = dto.name.trim();
      addAssignment('"name"', name);
      addAssignment('"name_search"', normalizeAssetNameForSearch(name));
      changedFields.push('name');
    }
    if (dto.categoryId !== undefined) {
      addAssignment('"category_id"', dto.categoryId);
      changedFields.push('categoryId');
    }
    if (dto.status !== undefined) {
      addAssignment('"status"', dto.status);
      changedFields.push('status');
    }
    if (dto.location !== undefined) {
      parameterIndex += 1;
      values.push(dto.location.longitude);
      const longitudeParameter = parameterIndex;
      parameterIndex += 1;
      values.push(dto.location.latitude);
      const latitudeParameter = parameterIndex;
      assignments.push(
        `"location" = ST_SetSRID(ST_MakePoint($${longitudeParameter}, $${latitudeParameter}), 4326)::geography`,
      );
      changedFields.push('location');
    }
    if (dto.notes !== undefined) {
      addAssignment('"notes"', dto.notes);
      changedFields.push('notes');
    }
    assignments.push(`"updated_at" = now()`);

    try {
      const rows = returnedRows<AssetRow>(
        await executor.query<unknown>(
          `UPDATE "assets"
           SET ${assignments.join(', ')}
           WHERE "id" = $1 AND "deleted_at" IS NULL
           RETURNING ${ASSET_SELECT}`,
          values,
        ),
      );
      const row = rows[0];
      if (!row) {
        throw assetNotFound();
      }

      if (context.logEvents !== false) {
        this.logger.securityEvent('asset_updated', {
          requestId: context.requestId,
          method: context.method,
          route: context.route,
          statusCode: 200,
          actorId: context.actorId,
          actorRole: context.actorRole ?? 'system_admin',
          targetAssetId: row.id,
          action: 'update_asset',
          changedFields,
          clientIp: context.clientIp,
        });
      }

      return toAssetResponse(row, category);
    } catch (error) {
      if (isCategoryForeignKeyViolation(error)) {
        throw categoryNotFound();
      }
      if (!(error instanceof HttpException) && context.logEvents !== false) {
        this.logWriteFailure('asset_update_failed', context, error, id);
      }
      throw error;
    }
  }

  async deleteAsset(
    id: string,
    context: AssetMutationContext,
    manager?: EntityManager,
  ): Promise<void> {
    try {
      const rows = returnedRows<{ id: string }>(
        await (manager ?? this.dataSource).query<unknown>(
          `UPDATE "assets"
           SET "deleted_at" = now()
           WHERE "id" = $1 AND "deleted_at" IS NULL
           RETURNING "id"`,
          [id],
        ),
      );
      if (rows.length === 0) {
        throw assetNotFound();
      }

      if (context.logEvents !== false) {
        this.logger.securityEvent('asset_deleted', {
          requestId: context.requestId,
          method: context.method,
          route: context.route,
          statusCode: 204,
          actorId: context.actorId,
          actorRole: context.actorRole ?? 'system_admin',
          targetAssetId: id,
          action: 'delete_asset',
          clientIp: context.clientIp,
        });
      }
    } catch (error) {
      if (!(error instanceof HttpException) && context.logEvents !== false) {
        this.logWriteFailure('asset_delete_failed', context, error, id);
      }
      throw error;
    }
  }

  /**
   * Attaches or replaces the single asset photo: the storage helper validates
   * and writes the new file, this update switches `photo_path`, and only then
   * is the previous file removed. A failed update removes the new file and
   * keeps the old photo intact.
   */
  async updateAssetPhoto(
    id: string,
    photo: PhotoUpload,
    context: AssetMutationContext,
  ): Promise<AssetResponse> {
    const existing = await this.findAssetRow(id);

    try {
      await this.storage.replacePhoto(
        existing.photoPath,
        photo,
        async (newKey: string): Promise<void> => {
          const rows = returnedRows<{ id: string }>(
            await this.dataSource.query<unknown>(
              `UPDATE "assets"
               SET "photo_path" = $2, "updated_at" = now()
               WHERE "id" = $1 AND "deleted_at" IS NULL
               RETURNING "id"`,
              [id, newKey],
            ),
          );
          if (rows.length === 0) {
            throw assetNotFound();
          }
        },
      );
    } catch (error) {
      if (!(error instanceof HttpException)) {
        this.logWriteFailure('asset_photo_update_failed', context, error, id);
      }
      throw error;
    }

    const updated = await this.findAssetRow(id);
    const category = await this.categoryOrThrow(updated.categoryId);

    this.logger.securityEvent('asset_photo_updated', {
      requestId: context.requestId,
      method: context.method,
      route: context.route,
      statusCode: 200,
      actorId: context.actorId,
      actorRole: context.actorRole ?? 'system_admin',
      targetAssetId: id,
      action: 'update_asset_photo',
      changedFields: ['photo'],
      clientIp: context.clientIp,
    });

    return toAssetResponse(updated, category);
  }

  /**
   * Clears `photo_path` first and then removes the stored file. Removing an
   * absent photo is a successful no-op; the row is retained.
   */
  async removeAssetPhoto(
    id: string,
    context: AssetMutationContext,
  ): Promise<void> {
    let previousPhotoKey: string | null = null;

    try {
      previousPhotoKey = await this.dataSource.transaction(
        async (manager): Promise<string | null> => {
          const rows = await manager.query<Array<{ photoPath: string | null }>>(
            `SELECT "photo_path" AS "photoPath"
             FROM "assets"
             WHERE "id" = $1 AND "deleted_at" IS NULL
             FOR UPDATE`,
            [id],
          );
          const row = rows[0];
          if (!row) {
            throw assetNotFound();
          }

          await manager.query(
            `UPDATE "assets"
             SET "photo_path" = NULL, "updated_at" = now()
             WHERE "id" = $1`,
            [id],
          );
          return row.photoPath;
        },
      );

      if (previousPhotoKey) {
        try {
          await this.storage.removePhoto(previousPhotoKey);
        } catch {
          this.logger.log('error', 'asset_photo_file_remove_failed', {
            requestId: context.requestId,
            method: context.method,
            route: context.route,
            actorId: context.actorId,
            targetAssetId: id,
          });
        }
      }

      this.logger.securityEvent('asset_photo_removed', {
        requestId: context.requestId,
        method: context.method,
        route: context.route,
        statusCode: 204,
        actorId: context.actorId,
        actorRole: context.actorRole ?? 'system_admin',
        targetAssetId: id,
        action: 'remove_asset_photo',
        changedFields: ['photo'],
        clientIp: context.clientIp,
      });
    } catch (error) {
      if (!(error instanceof HttpException)) {
        this.logWriteFailure('asset_photo_remove_failed', context, error, id);
      }
      throw error;
    }
  }

  /**
   * Live, non-deleted asset counts for the dashboard (TASK-026, ARCH-044):
   * the overall total, one count for every category in deterministic category
   * order (including zeros), and the three statuses in fixed order. When a
   * transaction `manager` is provided, every read uses that transaction's
   * snapshot.
   */
  async getAssetAggregates(
    manager: EntityManager,
    query: Omit<AssetFilterQueryDto, 'search'>,
  ): Promise<AssetAggregates> {
    const categories = await this.categoriesService.listAllCategories(manager);
    const params: unknown[] = [];
    const where = buildWhereClause(resolveFilters(query), params);
    // Sequential reads keep a transaction-bound manager on its single client.
    const totalRows = await manager.query<Array<{ total: number | string }>>(
      `SELECT count(*)::int AS "total"
       FROM "assets" a
       WHERE ${where}`,
      params,
    );
    const categoryRows = await manager.query<
      Array<{ categoryId: string; count: number | string }>
    >(
      `SELECT "category_id" AS "categoryId", count(*)::int AS "count"
       FROM "assets" a
       WHERE ${where}
       GROUP BY "category_id"`,
      params,
    );
    const statusRows = await manager.query<
      Array<{ status: AssetStatus; count: number | string }>
    >(
      `SELECT "status", count(*)::int AS "count"
       FROM "assets" a
       WHERE ${where}
       GROUP BY "status"`,
      params,
    );

    const categoryCounts = new Map(
      categoryRows.map((row) => [row.categoryId, Number(row.count)]),
    );
    const statusCounts = new Map(
      statusRows.map((row) => [row.status, Number(row.count)]),
    );

    return {
      total: Number(totalRows[0]?.total ?? 0),
      byCategory: categories.map((category) => ({
        categoryId: category.id,
        nameAr: category.nameAr,
        nameEn: category.nameEn,
        count: categoryCounts.get(category.id) ?? 0,
      })),
      byStatus: ASSET_STATUS_ORDER.map((status) => ({
        status,
        count: statusCounts.get(status) ?? 0,
      })),
    };
  }

  private async findAssetRow(
    id: string,
    manager?: EntityManager,
  ): Promise<AssetRow> {
    const rows = await (manager ?? this.dataSource).query<AssetRow[]>(
      `SELECT ${ASSET_SELECT}
       FROM "assets"
       WHERE "id" = $1 AND "deleted_at" IS NULL`,
      [id],
    );
    const row = rows[0];
    if (!row) {
      throw assetNotFound();
    }
    return row;
  }

  private async categoryOrThrow(
    categoryId: string,
    manager?: EntityManager,
  ): Promise<CategoryResponse> {
    const categories = await this.categoriesService.listAllCategories(manager);
    const category = categories.find((entry) => entry.id === categoryId);
    if (!category) {
      throw categoryNotFound();
    }
    return category;
  }

  private logWriteFailure(
    event: string,
    context: AssetMutationContext,
    error: unknown,
    targetAssetId?: string,
  ): void {
    const { code, constraint } = postgresErrorShape(error);
    this.logger.log('error', event, {
      requestId: context.requestId,
      method: context.method,
      route: context.route,
      actorId: context.actorId,
      ...(targetAssetId ? { targetAssetId } : {}),
      ...(code ? { databaseErrorCode: code } : {}),
      ...(constraint ? { constraint } : {}),
    });
  }
}
