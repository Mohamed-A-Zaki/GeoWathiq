import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsString,
  IsUUID,
  ValidateIf,
  registerDecorator,
} from 'class-validator';
import { AssetStatus } from '../entities/asset.entity';
import { AssetResponseDto } from './asset-response.dto';

export const ASSET_LIST_SORTS = [
  'asset_number',
  'name',
  'created_at',
  'relevance',
] as const;
export type AssetListSort = (typeof ASSET_LIST_SORTS)[number];

export const ASSET_LIST_ORDERS = ['asc', 'desc'] as const;
export type AssetListOrder = (typeof ASSET_LIST_ORDERS)[number];

export const ASSET_LIST_PAGE_SIZE = 10;

const DATE_FILTER_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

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

function isGregorianDate(value: unknown): boolean {
  if (typeof value !== 'string') {
    return false;
  }

  const match = DATE_FILTER_PATTERN.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) {
    return false;
  }

  const leapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInMonth = [
    31,
    leapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  return day <= daysInMonth[month - 1];
}

/**
 * Strict `YYYY-MM-DD` Gregorian calendar date validation for registration-date
 * filters (PRD-022, PRD-042). Emits `DATE_INVALID`.
 */
function IsValidDateFilter(): PropertyDecorator {
  return (object: object, propertyName: string | symbol): void => {
    registerDecorator({
      name: 'isValidDateFilter',
      target: object.constructor,
      propertyName: propertyName.toString(),
      options: {
        message: 'DATE_INVALID',
      },
      validator: {
        validate(value: unknown): boolean {
          return isGregorianDate(value);
        },
      },
    });
  };
}

/**
 * Cross-field check for registration-date filters: when both `from` and `to`
 * are valid calendar dates, `from` must not be after `to` (PRD-022, PRD-042).
 * Emits `DATE_RANGE_INVALID` on `to`.
 */
function IsValidDateRange(): PropertyDecorator {
  return (object: object, propertyName: string | symbol): void => {
    registerDecorator({
      name: 'isValidDateRange',
      target: object.constructor,
      propertyName: propertyName.toString(),
      options: {
        message: 'DATE_RANGE_INVALID',
      },
      validator: {
        validate(to: unknown, args): boolean {
          const from = (args?.object as { from?: unknown } | undefined)?.from;
          if (!isGregorianDate(from) || !isGregorianDate(to)) {
            return true;
          }
          return (from as string) <= (to as string);
        },
      },
    });
  };
}

/**
 * Shared search/filter parameters for `GET /api/v1/assets` and
 * `GET /api/v1/assets/map` (PRD-022, PRD-026, TECH-SPEC-FEAT-002). Search is
 * partial and case-insensitive after Arabic/English normalization; filters
 * combine with AND. Empty or whitespace-only search text is ignored.
 */
export class AssetFilterQueryDto {
  @ApiPropertyOptional({
    type: String,
    description:
      'Partial case-insensitive name or asset-number search with Arabic/English normalization',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString({ message: 'SEARCH_INVALID' })
  search?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000301',
    description: 'Category id filter',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsUUID('all', { message: 'CATEGORY_ID_INVALID' })
  categoryId?: string;

  @ApiPropertyOptional({
    enum: AssetStatus,
    description: 'Asset status filter',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(AssetStatus, { message: 'ASSET_STATUS_INVALID' })
  status?: AssetStatus;

  @ApiPropertyOptional({
    type: String,
    example: '2026-03-01',
    description:
      'Inclusive start registration date (YYYY-MM-DD, Asia/Riyadh, UTC+3)',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidDateFilter()
  from?: string;

  @ApiPropertyOptional({
    type: String,
    example: '2026-03-05',
    description:
      'Inclusive end registration date (YYYY-MM-DD, Asia/Riyadh, UTC+3)',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidDateFilter()
  @IsValidDateRange()
  to?: string;
}

/**
 * Query for `GET /api/v1/assets` (PRD-022, PRD-036, PRD-048, TDR-024).
 * `sort=relevance` orders by match quality while searching; `order` is
 * validated but has no effect with relevance; explicit column sorts override
 * relevance.
 */
export class AssetListQueryDto extends AssetFilterQueryDto {
  @ApiPropertyOptional({
    description: 'Sort column or `relevance` match-quality ordering',
    enum: [...ASSET_LIST_SORTS],
    default: 'created_at',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn([...ASSET_LIST_SORTS], { message: 'SORT_INVALID' })
  sort?: AssetListSort;

  @ApiPropertyOptional({
    description:
      'Sort direction (default desc); ignored and validated for relevance',
    enum: [...ASSET_LIST_ORDERS],
    default: 'desc',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn([...ASSET_LIST_ORDERS], { message: 'ORDER_INVALID' })
  order?: AssetListOrder;

  @ApiPropertyOptional({
    description: '1-based page number (default 1), fixed page size 10',
    minimum: 1,
    default: 1,
    type: Number,
  })
  @Transform(({ value }): unknown => parsePage(value))
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt({ message: 'PAGE_INVALID' })
  page?: number;
}

/**
 * Query for `GET /api/v1/assets/map` (PRD-026, TDR-024). Only the shared
 * search/filter parameters are accepted; `sort`, `order`, and `relevance` are
 * deliberately absent so the global whitelist rejects them as unknown fields.
 */
export class AssetMapQueryDto extends AssetFilterQueryDto {}

export class AssetListMetaDto {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  pageSize: number;

  @ApiProperty({ example: 23 })
  total: number;

  @ApiProperty({ example: 3 })
  totalPages: number;
}

export class AssetListResponseDto {
  @ApiProperty({ type: [AssetResponseDto] })
  items: AssetResponseDto[];

  @ApiProperty({ type: AssetListMetaDto })
  meta: AssetListMetaDto;
}

/** Minimal map marker fields for one matching non-deleted asset (PRD-026). */
export class MapAssetDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000401',
  })
  id: string;

  @ApiProperty({ example: 'AST-000001' })
  assetNumber: string;

  @ApiProperty({ example: 'Light pole 14' })
  name: string;

  @ApiProperty({ enum: AssetStatus, example: AssetStatus.Good })
  status: AssetStatus;

  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000301',
  })
  categoryId: string;

  @ApiProperty({ example: 24.7136 })
  latitude: number;

  @ApiProperty({ example: 46.6753 })
  longitude: number;
}

export class AssetMapResponseDto {
  @ApiProperty({ type: [MapAssetDto] })
  items: MapAssetDto[];
}
