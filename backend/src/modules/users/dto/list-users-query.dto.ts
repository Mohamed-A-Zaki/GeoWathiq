import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

/** The sortable user fields (PRD-036); mapped to safe columns in the service. */
export const USER_SORT_FIELDS = ['name', 'createdAt'] as const;

export type UserSortField = (typeof USER_SORT_FIELDS)[number];

/** The allowed sort directions (PRD-036). */
export const USER_SORT_ORDERS = ['asc', 'desc'] as const;

export type UserSortOrder = (typeof USER_SORT_ORDERS)[number];

/**
 * The users list query. Defaults are page 1, page size 10, newest first
 * (PRD-036).
 */
export class ListUsersQueryDto {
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

  @ApiPropertyOptional({ enum: USER_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(USER_SORT_FIELDS)
  sort: UserSortField = 'createdAt';

  @ApiPropertyOptional({ enum: USER_SORT_ORDERS, default: 'desc' })
  @IsOptional()
  @IsIn(USER_SORT_ORDERS)
  order: UserSortOrder = 'desc';
}
