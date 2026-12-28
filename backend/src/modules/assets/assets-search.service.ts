import { Injectable } from '@nestjs/common';
import { normalizeAssetNameForSearch } from '../../common/search/asset-name-normalizer';
import {
  ASSET_LIST_PAGE_SIZE,
  type AssetFilterQueryDto,
  type AssetListQueryDto,
  type AssetListSort,
  type AssetMapQueryDto,
} from './dto/asset-query.dto';
import {
  AssetsSearchRepository,
  type AssetListRow,
  type AssetMapRow,
  type AssetSearchFilters,
} from './data-access/search/asset-search.query';
import type { AssetResponse } from './assets.service';
import type { AssetStatus } from './entities/asset.entity';

/** One map marker returned by `GET /api/v1/assets/map` (PRD-026). */
export interface MapAsset {
  id: string;
  assetNumber: string;
  name: string;
  status: AssetStatus;
  categoryId: string;
  latitude: number;
  longitude: number;
}

export interface AssetMapResult {
  items: MapAsset[];
}

export interface AssetListMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AssetListResult {
  items: AssetResponse[];
  meta: AssetListMeta;
}

/** Asia/Riyadh is a fixed UTC+3 offset with no daylight saving (PRD-042). */
const RIYADH_START_SUFFIX = 'T00:00:00+03:00';
const RIYADH_END_SUFFIX = 'T23:59:59.999+03:00';

function toIsoTimestamp(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

/**
 * Resolves query parameters into the shared normalized filter object used by
 * both the list and map queries so matching rules cannot diverge (PRD-022,
 * PRD-026, TECH-SPEC-FEAT-002). The search term is normalized for matching
 * only; stored and displayed names are never altered. Empty or
 * whitespace-only search text becomes no search.
 */
export function resolveFilters(query: AssetFilterQueryDto): AssetSearchFilters {
  const filters: AssetSearchFilters = {};

  if (query.search !== undefined) {
    const normalized = normalizeAssetNameForSearch(query.search);
    if (normalized.length > 0) {
      filters.search = normalized;
    }
  }

  if (query.categoryId !== undefined) {
    filters.categoryId = query.categoryId;
  }

  if (query.status !== undefined) {
    filters.status = query.status;
  }

  if (query.from !== undefined) {
    filters.fromBound = `${query.from}${RIYADH_START_SUFFIX}`;
  }

  if (query.to !== undefined) {
    filters.toBound = `${query.to}${RIYADH_END_SUFFIX}`;
  }

  return filters;
}

function toAssetResponse(row: AssetListRow): AssetResponse {
  return {
    id: row.id,
    assetNumber: row.assetNumber,
    name: row.name,
    category: {
      id: row.categoryId,
      nameAr: row.categoryNameAr,
      nameEn: row.categoryNameEn,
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

function toMapAsset(row: AssetMapRow): MapAsset {
  return {
    id: row.id,
    assetNumber: row.assetNumber,
    name: row.name,
    status: row.status,
    categoryId: row.categoryId,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
  };
}

/**
 * Shared asset search/filter/sort/pagination service for the registry list and
 * map feed (PRD-022, PRD-026, PRD-036, PRD-048, TDR-024, ARCH-013, ARCH-016).
 * Pagination is fixed at 10 rows and an out-of-range page clamps to the last
 * page; a zero-result list returns page 1 with `totalPages: 0`.
 */
@Injectable()
export class AssetsSearchService {
  constructor(private readonly searchRepository: AssetsSearchRepository) {}

  async list(query: AssetListQueryDto): Promise<AssetListResult> {
    const filters = resolveFilters(query);
    const sort: AssetListSort = query.sort ?? 'created_at';
    const order = query.order ?? 'desc';
    const requestedPage = query.page ?? 1;

    const total = await this.searchRepository.count(filters);
    if (total === 0) {
      return {
        items: [],
        meta: {
          page: 1,
          pageSize: ASSET_LIST_PAGE_SIZE,
          total: 0,
          totalPages: 0,
        },
      };
    }

    const totalPages = Math.ceil(total / ASSET_LIST_PAGE_SIZE);
    const page = Math.min(requestedPage, totalPages);
    const rows = await this.searchRepository.listPage({
      filters,
      sort,
      order,
      limit: ASSET_LIST_PAGE_SIZE,
      offset: (page - 1) * ASSET_LIST_PAGE_SIZE,
    });

    return {
      items: rows.map(toAssetResponse),
      meta: {
        page,
        pageSize: ASSET_LIST_PAGE_SIZE,
        total,
        totalPages,
      },
    };
  }

  async map(query: AssetMapQueryDto): Promise<AssetMapResult> {
    const rows = await this.searchRepository.findMap(resolveFilters(query));
    return { items: rows.map(toMapAsset) };
  }
}
