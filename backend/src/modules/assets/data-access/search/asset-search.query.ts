import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { AssetStatus } from '../../entities/asset.entity';

/**
 * Normalized search term and optional filters shared by the asset list and
 * map feed (PRD-022, PRD-026, TECH-SPEC-FEAT-002). Date bounds are already
 * converted to inclusive Asia/Riyadh instants by the caller.
 */
export interface AssetSearchFilters {
  search?: string;
  categoryId?: string;
  status?: AssetStatus;
  fromBound?: string;
  toBound?: string;
}

export type AssetListSort =
  'asset_number' | 'name' | 'created_at' | 'relevance';
export type AssetListOrder = 'asc' | 'desc';

export interface AssetListSqlInput {
  filters: AssetSearchFilters;
  sort: AssetListSort;
  order: AssetListOrder;
  limit: number;
  offset: number;
}

export interface AssetListRow {
  id: string;
  assetNumber: string;
  name: string;
  categoryId: string;
  categoryNameAr: string;
  categoryNameEn: string;
  status: AssetStatus;
  latitude: number | string;
  longitude: number | string;
  photoPath: string | null;
  notes: string | null;
  createdByUserId: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface AssetMapRow {
  id: string;
  assetNumber: string;
  name: string;
  status: AssetStatus;
  categoryId: string;
  latitude: number | string;
  longitude: number | string;
}

/**
 * Escapes LIKE wildcards (`%`, `_`) and the escape character (`\`) so search
 * input is matched literally (TECH-SPEC-FEAT-002).
 */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

/**
 * Builds the shared AND-combined WHERE predicate for list, count, and map
 * queries. Every client-supplied value is bound as a parameter; the same
 * partial-match predicate on `name_search` or `asset_number` is used by both
 * feeds so the matching sets cannot diverge.
 */
export function buildWhereClause(
  filters: AssetSearchFilters,
  params: unknown[],
): string {
  const clauses: string[] = ['a."deleted_at" IS NULL'];

  if (filters.search !== undefined) {
    params.push(`%${escapeLikePattern(filters.search)}%`);
    const searchParam = `$${params.length}`;
    clauses.push(
      `(a."name_search" ILIKE ${searchParam} ESCAPE '\\' OR a."asset_number" ILIKE ${searchParam} ESCAPE '\\')`,
    );
  }

  if (filters.categoryId !== undefined) {
    params.push(filters.categoryId);
    clauses.push(`a."category_id" = $${params.length}::uuid`);
  }

  if (filters.status !== undefined) {
    params.push(filters.status);
    clauses.push(`a."status" = $${params.length}::asset_status`);
  }

  if (filters.fromBound !== undefined) {
    params.push(filters.fromBound);
    clauses.push(`a."created_at" >= $${params.length}::timestamptz`);
  }

  if (filters.toBound !== undefined) {
    params.push(filters.toBound);
    clauses.push(`a."created_at" <= $${params.length}::timestamptz`);
  }

  return clauses.join('\n    AND ');
}

/** Parameterized count query for the asset list. */
export function buildAssetCountSql(filters: AssetSearchFilters): {
  sql: string;
  params: unknown[];
} {
  const params: unknown[] = [];
  const where = buildWhereClause(filters, params);
  return {
    sql: `SELECT count(*)::int AS "total"
  FROM "assets" a
  WHERE ${where}`,
    params,
  };
}

/**
 * Parameterized list page query. Explicit column sorts use the requested
 * direction with a stable `id` tiebreaker. `sort=relevance` ranks each
 * matching row by its best match-quality tier across the normalized name and
 * asset number (1 exact, 2 prefix, 3 partial), then newest-first and the same
 * stable id tiebreaker; `order` is ignored. With no effective search text,
 * relevance falls back to `created_at desc` (TDR-024).
 */
export function buildAssetListSql(input: AssetListSqlInput): {
  sql: string;
  params: unknown[];
} {
  const params: unknown[] = [];
  const where = buildWhereClause(input.filters, params);
  let orderBy: string;

  if (input.sort === 'relevance' && input.filters.search !== undefined) {
    const term = input.filters.search;
    params.push(term);
    const exactParam = `$${params.length}`;
    params.push(`${escapeLikePattern(term)}%`);
    const prefixParam = `$${params.length}`;
    orderBy = `CASE
      WHEN a."name_search" = ${exactParam} OR lower(a."asset_number") = ${exactParam} THEN 1
      WHEN a."name_search" LIKE ${prefixParam} ESCAPE '\\' OR lower(a."asset_number") LIKE ${prefixParam} ESCAPE '\\' THEN 2
      ELSE 3
    END ASC, a."created_at" DESC, a."id" DESC`;
  } else if (input.sort === 'relevance') {
    orderBy = 'a."created_at" DESC, a."id" DESC';
  } else {
    const direction = input.order === 'asc' ? 'ASC' : 'DESC';
    const column =
      input.sort === 'asset_number'
        ? 'a."asset_number"'
        : input.sort === 'name'
          ? 'a."name"'
          : 'a."created_at"';
    orderBy = `${column} ${direction}, a."id" ${direction}`;
  }

  params.push(input.limit);
  const limitParam = `$${params.length}`;
  params.push(input.offset);
  const offsetParam = `$${params.length}`;

  return {
    sql: `SELECT
    a."id",
    a."asset_number" AS "assetNumber",
    a."name",
    a."category_id" AS "categoryId",
    c."name_ar" AS "categoryNameAr",
    c."name_en" AS "categoryNameEn",
    a."status",
    ST_Y(a."location"::geometry) AS "latitude",
    ST_X(a."location"::geometry) AS "longitude",
    a."photo_path" AS "photoPath",
    a."notes",
    a."created_by_user_id" AS "createdByUserId",
    a."created_at" AS "createdAt",
    a."updated_at" AS "updatedAt"
  FROM "assets" a
  JOIN "asset_categories" c ON c."id" = a."category_id"
  WHERE ${where}
  ORDER BY ${orderBy}
  LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  };
}

/**
 * Parameterized unpaginated map feed query with the minimal marker fields
 * (PRD-026). It shares the exact same WHERE predicate as the list and has no
 * relevance or pagination ordering.
 */
export function buildAssetMapSql(filters: AssetSearchFilters): {
  sql: string;
  params: unknown[];
} {
  const params: unknown[] = [];
  const where = buildWhereClause(filters, params);
  return {
    sql: `SELECT
    a."id",
    a."asset_number" AS "assetNumber",
    a."name",
    a."status",
    a."category_id" AS "categoryId",
    ST_Y(a."location"::geometry) AS "latitude",
    ST_X(a."location"::geometry) AS "longitude"
  FROM "assets" a
  WHERE ${where}
  ORDER BY a."asset_number" ASC, a."id" ASC`,
    params,
  };
}

/**
 * Data-access boundary for both asset feeds (ARCH-013, ARCH-016). All
 * client-supplied values are bound as query parameters.
 */
@Injectable()
export class AssetsSearchRepository {
  constructor(@Inject(DataSource) private readonly dataSource: DataSource) {}

  async count(filters: AssetSearchFilters): Promise<number> {
    const { sql, params } = buildAssetCountSql(filters);
    const rows = await this.dataSource.query<Array<{ total: number | string }>>(
      sql,
      params,
    );
    return Number(rows[0]?.total ?? 0);
  }

  async listPage(input: AssetListSqlInput): Promise<AssetListRow[]> {
    const { sql, params } = buildAssetListSql(input);
    return this.dataSource.query<AssetListRow[]>(sql, params);
  }

  async findMap(filters: AssetSearchFilters): Promise<AssetMapRow[]> {
    const { sql, params } = buildAssetMapSql(filters);
    return this.dataSource.query<AssetMapRow[]>(sql, params);
  }
}
