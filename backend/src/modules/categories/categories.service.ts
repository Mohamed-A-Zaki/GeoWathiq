import { applyManagementFilters } from '../../common/search/management-list-query';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, type EntityManager, type Repository } from 'typeorm';
import { StructuredLogger } from '../../common/interceptors/structured-logger';
import type { AppConfig } from '../../config/configuration';
import type { CreateCategoryDto } from './dto/create-category.dto';
import type { ListCategoriesQueryDto } from './dto/list-categories-query.dto';
import type { UpdateCategoryDto } from './dto/update-category.dto';
import { AssetCategory } from './entities/asset-category.entity';

/** Category shape returned by every categories endpoint (PRD-015, PRD-016). */
export interface CategoryResponse {
  id: string;
  nameAr: string;
  nameEn: string;
  description: string | null;
  assetCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryListMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface CategoryListResult {
  items: CategoryResponse[];
  meta: CategoryListMeta;
}

export interface CategoryOptionsResult {
  items: CategoryResponse[];
}

export interface CategoryMutationContext {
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

const PAGE_SIZE = 10;
const POSTGRES_UNIQUE_VIOLATION = '23505';
const POSTGRES_FOREIGN_KEY_VIOLATION = '23503';
const ARABIC_NAME_UNIQUE_INDEX = 'uix_asset_categories_name_ar';
const ENGLISH_NAME_UNIQUE_INDEX = 'uix_asset_categories_name_en_lower';
const CATEGORY_IN_USE_FK = 'fk_assets_category';

function toCategoryResponse(
  category: AssetCategory,
  assetCount = 0,
): CategoryResponse {
  return {
    id: category.id,
    nameAr: category.nameAr,
    nameEn: category.nameEn,
    description: category.description,
    assetCount,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

function normalizeDescription(value: string | null): string | null {
  if (value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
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

function categoryNameConflict(error: unknown): ConflictException | null {
  const { code, constraint } = postgresErrorShape(error);
  if (code !== POSTGRES_UNIQUE_VIOLATION) {
    return null;
  }
  if (constraint === ARABIC_NAME_UNIQUE_INDEX) {
    return new ConflictException({
      code: 'CATEGORY_NAME_AR_TAKEN',
      message: 'Arabic category name is already in use',
    });
  }
  if (constraint === ENGLISH_NAME_UNIQUE_INDEX) {
    return new ConflictException({
      code: 'CATEGORY_NAME_EN_TAKEN',
      message: 'English category name is already in use',
    });
  }
  return null;
}

function isCategoryInUseError(error: unknown): boolean {
  const { code, constraint } = postgresErrorShape(error);
  return (
    code === POSTGRES_FOREIGN_KEY_VIOLATION && constraint === CATEGORY_IN_USE_FK
  );
}

function categoryNotFound(): NotFoundException {
  return new NotFoundException({
    code: 'CATEGORY_NOT_FOUND',
    message: 'Category not found',
  });
}

function categoryInUse(): ConflictException {
  return new ConflictException({
    code: 'CATEGORY_IN_USE',
    message:
      'Category is in use by assets, including deleted assets, and cannot be deleted',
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
        message: 'At least one of nameAr, nameEn, or description is required',
      },
    ],
  });
}

/**
 * Category data-access boundary for the categories module (ARCH-011). Other
 * modules consume these methods instead of importing the `AssetCategory`
 * entity directly.
 */
@Injectable()
export class CategoriesService {
  private readonly logger: StructuredLogger;

  constructor(
    @Inject(DataSource) private readonly dataSource: DataSource,
    configService: ConfigService,
  ) {
    const config = configService.getOrThrow<AppConfig>('app');
    this.logger = new StructuredLogger({
      logDir: config.logDir,
      logLevel: config.logLevel,
      logRetentionDays: config.logRetentionDays,
    });
  }

  private repository(manager?: EntityManager): Repository<AssetCategory> {
    return (manager ?? this.dataSource).getRepository(AssetCategory);
  }

  /**
   * Returns every category ordered deterministically by `created_at ASC,
   * id ASC` for pickers, filters, and dashboard summaries (ARCH-032). When a
   * transaction `manager` is provided, the read uses that transaction's
   * snapshot.
   */
  async listAllCategories(
    manager?: EntityManager,
  ): Promise<CategoryResponse[]> {
    const repository = manager
      ? manager.getRepository(AssetCategory)
      : this.repository();
    const categories = await repository
      .createQueryBuilder('category')
      .orderBy('category.createdAt', 'ASC')
      .addOrderBy('category.id', 'ASC')
      .getMany();
    const counts = await this.assetCountsByCategory(
      categories.map((category) => category.id),
      manager,
    );
    return categories.map((category) =>
      toCategoryResponse(category, counts.get(category.id) ?? 0),
    );
  }

  /**
   * Counts every asset row per category, including soft-deleted assets, so the
   * in-use indicator matches the deletion rule (PRD-019).
   */
  private async assetCountsByCategory(
    categoryIds: string[],
    manager?: EntityManager,
  ): Promise<Map<string, number>> {
    if (categoryIds.length === 0) {
      return new Map();
    }
    const query = `SELECT "category_id" AS "categoryId", COUNT(*)::int AS "assetCount"
       FROM "assets"
       WHERE "category_id" = ANY($1::uuid[])
       GROUP BY "category_id"`;
    const rows: Array<{ categoryId: string; assetCount: number | string }> =
      manager
        ? await manager.query(query, [categoryIds])
        : await this.dataSource.query(query, [categoryIds]);
    return new Map(
      rows.map((row) => [row.categoryId, Number(row.assetCount) || 0]),
    );
  }

  private async assetCountForCategory(
    categoryId: string,
    manager?: EntityManager,
  ): Promise<number> {
    const rows = await (manager ?? this.dataSource).query<
      Array<{ assetCount: number | string }>
    >(
      `SELECT COUNT(*)::int AS "assetCount" FROM "assets" WHERE "category_id" = $1`,
      [categoryId],
    );
    return Number(rows[0]?.assetCount) || 0;
  }

  /** Complete unpaginated category options for both authenticated roles. */
  async listOptions(): Promise<CategoryOptionsResult> {
    return { items: await this.listAllCategories() };
  }

  async listCategories(
    query: ListCategoriesQueryDto,
  ): Promise<CategoryListResult> {
    const requestedPage = query.page ?? 1;
    const sort = query.sort ?? 'created_at';
    const order = query.order ?? 'desc';
    const lang = query.lang ?? 'ar';
    const repository = this.repository();
    const list = repository.createQueryBuilder('category');
    applyManagementFilters(list, query, ['nameAr', 'nameEn', 'description']);
    if (query.hasDescription !== undefined) {
      list.andWhere(
        "COALESCE(category.description, '') ~ '[^[:space:]]' = :present",
        { present: query.hasDescription },
      );
    }
    const byCount =
      query.minAssetCount !== undefined || query.maxAssetCount !== undefined;
    if (byCount) {
      // One row per category, including soft-deleted assets just like the deletion guard.
      list
        .leftJoin(
          '(SELECT category_id, COUNT(*) AS total FROM assets GROUP BY category_id)',
          'counts',
          'counts.category_id = category.id',
        )
        .addSelect('COALESCE(counts.total, 0)', 'assetCount');
      if (query.minAssetCount !== undefined)
        list.andWhere('COALESCE(counts.total, 0) >= :minimum', {
          minimum: query.minAssetCount,
        });
      if (query.maxAssetCount !== undefined)
        list.andWhere('COALESCE(counts.total, 0) <= :maximum', {
          maximum: query.maxAssetCount,
        });
    }
    const total = await list.getCount();
    const totalPages = total === 0 ? 0 : Math.ceil(total / PAGE_SIZE);

    if (total === 0) {
      return {
        items: [],
        meta: { page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 0 },
      };
    }

    const page = Math.min(requestedPage, totalPages);
    const direction: 'ASC' | 'DESC' = order === 'asc' ? 'ASC' : 'DESC';
    const sortColumn =
      sort === 'name'
        ? lang === 'en'
          ? 'category.nameEn'
          : 'category.nameAr'
        : 'category.createdAt';
    list
      .orderBy(sortColumn, direction)
      .addOrderBy('category.id', direction)
      .offset((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE);
    if (byCount) {
      const { entities, raw } = await list.getRawAndEntities<{
        assetCount: string;
      }>();
      return {
        items: entities.map((category, index) =>
          toCategoryResponse(category, Number(raw[index].assetCount)),
        ),
        meta: { page, pageSize: PAGE_SIZE, total, totalPages },
      };
    }
    const categories = await list.getMany();
    const counts = await this.assetCountsByCategory(
      categories.map((category) => category.id),
    );
    return {
      items: categories.map((category) =>
        toCategoryResponse(category, counts.get(category.id) ?? 0),
      ),
      meta: { page, pageSize: PAGE_SIZE, total, totalPages },
    };
  }

  async createCategory(
    dto: CreateCategoryDto,
    context: CategoryMutationContext,
    manager?: EntityManager,
  ): Promise<CategoryResponse> {
    const repository = this.repository(manager);
    const category = repository.create({
      nameAr: dto.nameAr.trim(),
      nameEn: dto.nameEn.trim(),
      description:
        dto.description === undefined
          ? null
          : normalizeDescription(dto.description),
    });

    try {
      const saved = await repository.save(category);
      if (context.logEvents !== false) {
        this.logger.securityEvent('category_created', {
          requestId: context.requestId,
          method: context.method,
          route: context.route,
          statusCode: 201,
          actorId: context.actorId,
          actorRole: context.actorRole ?? 'system_admin',
          targetCategoryId: saved.id,
          action: 'create_category',
          clientIp: context.clientIp,
        });
      }
      return toCategoryResponse(saved);
    } catch (error) {
      const conflict = categoryNameConflict(error);
      if (conflict) {
        throw conflict;
      }
      if (context.logEvents !== false) {
        this.logWriteFailure('category_create_failed', context, error);
      }
      throw error;
    }
  }

  async updateCategory(
    id: string,
    dto: UpdateCategoryDto,
    context: CategoryMutationContext,
    manager?: EntityManager,
  ): Promise<CategoryResponse> {
    if (
      dto.nameAr === undefined &&
      dto.nameEn === undefined &&
      dto.description === undefined
    ) {
      throw emptyUpdate();
    }

    const fields: Partial<AssetCategory> = {};
    if (dto.nameAr !== undefined) {
      fields.nameAr = dto.nameAr.trim();
    }
    if (dto.nameEn !== undefined) {
      fields.nameEn = dto.nameEn.trim();
    }
    if (dto.description !== undefined) {
      fields.description = normalizeDescription(dto.description);
    }
    fields.updatedAt = new Date();

    try {
      const repository = this.repository(manager);
      const existing = await repository.findOne({ where: { id } });
      if (!existing) {
        throw categoryNotFound();
      }

      const result = await repository.update({ id }, fields);
      if (!result.affected) {
        throw categoryNotFound();
      }

      const updated = await repository.findOne({ where: { id } });
      if (!updated) {
        throw categoryNotFound();
      }

      const changedFields = (
        ['nameAr', 'nameEn', 'description'] as const
      ).filter((field) => dto[field] !== undefined);

      if (context.logEvents !== false) {
        this.logger.securityEvent('category_updated', {
          requestId: context.requestId,
          method: context.method,
          route: context.route,
          statusCode: 200,
          actorId: context.actorId,
          actorRole: context.actorRole ?? 'system_admin',
          targetCategoryId: updated.id,
          action: 'update_category',
          changedFields,
          clientIp: context.clientIp,
        });
      }

      const assetCount = await this.assetCountForCategory(updated.id, manager);
      return toCategoryResponse(updated, assetCount);
    } catch (error) {
      const conflict = categoryNameConflict(error);
      if (conflict) {
        throw conflict;
      }
      if (!(error instanceof HttpException) && context.logEvents !== false) {
        this.logWriteFailure('category_update_failed', context, error, id);
      }
      throw error;
    }
  }

  async deleteCategory(
    id: string,
    context: CategoryMutationContext,
    manager?: EntityManager,
  ): Promise<void> {
    try {
      const repository = this.repository(manager);
      const existing = await repository.findOne({ where: { id } });
      if (!existing) {
        throw categoryNotFound();
      }

      const usage = await (manager ?? this.dataSource).query<
        Array<Record<string, unknown>>
      >(`SELECT 1 AS "inUse" FROM "assets" WHERE "category_id" = $1 LIMIT 1`, [
        id,
      ]);
      if (usage.length > 0) {
        throw categoryInUse();
      }

      const result = await repository.delete({ id });
      if (!result.affected) {
        throw categoryNotFound();
      }

      if (context.logEvents !== false) {
        this.logger.securityEvent('category_deleted', {
          requestId: context.requestId,
          method: context.method,
          route: context.route,
          statusCode: 204,
          actorId: context.actorId,
          actorRole: context.actorRole ?? 'system_admin',
          targetCategoryId: id,
          action: 'delete_category',
          clientIp: context.clientIp,
        });
      }
    } catch (error) {
      if (isCategoryInUseError(error)) {
        throw categoryInUse();
      }
      if (!(error instanceof HttpException) && context.logEvents !== false) {
        this.logWriteFailure('category_delete_failed', context, error, id);
      }
      throw error;
    }
  }

  private logWriteFailure(
    event: string,
    context: CategoryMutationContext,
    error: unknown,
    targetCategoryId?: string,
  ): void {
    const { code, constraint } = postgresErrorShape(error);
    this.logger.log('error', event, {
      requestId: context.requestId,
      method: context.method,
      route: context.route,
      actorId: context.actorId,
      ...(targetCategoryId ? { targetCategoryId } : {}),
      ...(code ? { databaseErrorCode: code } : {}),
      ...(constraint ? { constraint } : {}),
    });
  }
}
