import {
  ManagementListQuery,
  NotBefore,
} from '../../../common/search/management-list-query';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  ValidateIf,
  IsOptional,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';

export const CATEGORY_LIST_SORTS = ['name', 'created_at'] as const;
export type CategoryListSort = (typeof CATEGORY_LIST_SORTS)[number];

export const CATEGORY_LIST_ORDERS = ['asc', 'desc'] as const;
export type CategoryListOrder = (typeof CATEGORY_LIST_ORDERS)[number];

export const CATEGORY_LIST_LANGS = ['ar', 'en'] as const;
export type CategoryListLang = (typeof CATEGORY_LIST_LANGS)[number];

function parseCount(value: unknown): unknown {
  return typeof value === 'string' && /^\d+$/.test(value)
    ? Number(value)
    : value;
}

function parsePage(value: unknown): unknown {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value >= 1 ? value : Number.NaN;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^[1-9]\d*$/.test(trimmed)) {
      return Number.NaN;
    }

    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) ? parsed : Number.NaN;
  }

  return Number.NaN;
}

/**
 * Category list query for `GET /api/v1/asset-categories` (PRD-036,
 * TECH-SPEC-FEAT-002). Page size is fixed at 10 in the service; `lang`
 * selects which bilingual name column is used when `sort=name` and defaults
 * to Arabic.
 */
export class ListCategoriesQueryDto extends ManagementListQuery {
  @ApiPropertyOptional({ type: Number, minimum: 0 })
  @Transform(({ value }): unknown => parseCount(value))
  @IsOptional()
  @IsInt({ message: 'COUNT_INVALID' })
  @Min(0, { message: 'COUNT_INVALID' })
  @Max(Number.MAX_SAFE_INTEGER, { message: 'COUNT_INVALID' })
  minAssetCount?: number;

  @ApiPropertyOptional({ type: Number, minimum: 0 })
  @Transform(({ value }): unknown => parseCount(value))
  @IsOptional()
  @IsInt({ message: 'COUNT_INVALID' })
  @Min(0, { message: 'COUNT_INVALID' })
  @Max(Number.MAX_SAFE_INTEGER, { message: 'COUNT_INVALID' })
  @NotBefore('minAssetCount', 'COUNT_RANGE_INVALID')
  maxAssetCount?: number;

  @ApiPropertyOptional({ type: Boolean })
  @Transform(({ value }): unknown =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsOptional()
  @IsBoolean({ message: 'DESCRIPTION_FILTER_INVALID' })
  hasDescription?: boolean;

  @ApiPropertyOptional({
    description: '1-based page number (default 1)',
    minimum: 1,
    default: 1,
    type: Number,
  })
  @Transform(({ value }): unknown => parsePage(value))
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt({ message: 'PAGE_INVALID' })
  page?: number;

  @ApiPropertyOptional({
    description: 'Sortable category column (default created_at)',
    enum: [...CATEGORY_LIST_SORTS],
    default: 'created_at',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn([...CATEGORY_LIST_SORTS], { message: 'SORT_INVALID' })
  sort?: CategoryListSort;

  @ApiPropertyOptional({
    description: 'Sort direction (default desc)',
    enum: [...CATEGORY_LIST_ORDERS],
    default: 'desc',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn([...CATEGORY_LIST_ORDERS], { message: 'ORDER_INVALID' })
  order?: CategoryListOrder;

  @ApiPropertyOptional({
    description:
      'Active interface language selecting the name column for name sorting (default ar)',
    enum: [...CATEGORY_LIST_LANGS],
    default: 'ar',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn([...CATEGORY_LIST_LANGS], { message: 'LANG_INVALID' })
  lang?: CategoryListLang;
}
