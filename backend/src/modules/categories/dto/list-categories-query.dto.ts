import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

/** The sortable category fields (PRD-036); mapped to safe columns in the service. */
export const CATEGORY_SORT_FIELDS = ['name', 'createdAt'] as const;

export type CategorySortField = (typeof CATEGORY_SORT_FIELDS)[number];

/** The allowed sort directions (PRD-036). */
export const CATEGORY_SORT_ORDERS = ['asc', 'desc'] as const;

export type CategorySortOrder = (typeof CATEGORY_SORT_ORDERS)[number];

/**
 * The categories list query. Defaults are page 1, page size 10, newest first
 * (PRD-036).
 */
export class ListCategoriesQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 10;

  @ApiPropertyOptional({ enum: CATEGORY_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(CATEGORY_SORT_FIELDS)
  sort: CategorySortField = 'createdAt';

  @ApiPropertyOptional({ enum: CATEGORY_SORT_ORDERS, default: 'desc' })
  @IsOptional()
  @IsIn(CATEGORY_SORT_ORDERS)
  order: CategorySortOrder = 'desc';
}
