import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { AssetFilterQueryDto } from './asset-filter-query.dto';

/** The sortable asset fields (TASK-023); mapped to safe columns in the service. */
export const ASSET_SORT_FIELDS = ['assetNumber', 'name', 'createdAt'] as const;

export type AssetSortField = (typeof ASSET_SORT_FIELDS)[number];

/** The allowed sort directions (TASK-023). */
export const ASSET_SORT_ORDERS = ['asc', 'desc'] as const;

export type AssetSortOrder = (typeof ASSET_SORT_ORDERS)[number];

/**
 * The asset list query: the shared search/filters plus pagination and sorting.
 * Defaults are page 1, page size 20, newest first (PRD-022, TASK-023).
 */
export class ListAssetsQueryDto extends AssetFilterQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;

  @ApiPropertyOptional({ enum: ASSET_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(ASSET_SORT_FIELDS)
  sort: AssetSortField = 'createdAt';

  @ApiPropertyOptional({ enum: ASSET_SORT_ORDERS, default: 'desc' })
  @IsOptional()
  @IsIn(ASSET_SORT_ORDERS)
  order: AssetSortOrder = 'desc';
}
