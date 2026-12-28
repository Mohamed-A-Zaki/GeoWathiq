import { ManagementListQuery } from '../../../common/search/management-list-query';
import { UserRole, AccountStatus } from '../entities/user.entity';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, ValidateIf, IsOptional, IsEnum } from 'class-validator';

export const USER_LIST_SORTS = ['name', 'created_at'] as const;
export type UserListSort = (typeof USER_LIST_SORTS)[number];

export const USER_LIST_ORDERS = ['asc', 'desc'] as const;
export type UserListOrder = (typeof USER_LIST_ORDERS)[number];

export const USER_LIST_LANGS = ['ar', 'en'] as const;
export type UserListLang = (typeof USER_LIST_LANGS)[number];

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
 * Shared registry list query for `GET /api/v1/users` (PRD-036,
 * TECH-SPEC-FEAT-001). Page size is fixed at 10 in the service; `lang` is
 * accepted for the shared list contract and does not change account sorting.
 */
export class ListUsersQueryDto extends ManagementListQuery {
  @ApiPropertyOptional({ enum: UserRole })
  @IsOptional()
  @IsEnum(UserRole, { message: 'ROLE_INVALID' })
  role?: UserRole;

  @ApiPropertyOptional({ enum: AccountStatus })
  @IsOptional()
  @IsEnum(AccountStatus, { message: 'STATUS_INVALID' })
  status?: AccountStatus;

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
    description: 'Sortable account column (default created_at)',
    enum: [...USER_LIST_SORTS],
    default: 'created_at',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn([...USER_LIST_SORTS], { message: 'SORT_INVALID' })
  sort?: UserListSort;

  @ApiPropertyOptional({
    description: 'Sort direction (default desc)',
    enum: [...USER_LIST_ORDERS],
    default: 'desc',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn([...USER_LIST_ORDERS], { message: 'ORDER_INVALID' })
  order?: UserListOrder;

  @ApiPropertyOptional({
    description: 'Interface language accepted by the shared list contract',
    enum: [...USER_LIST_LANGS],
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn([...USER_LIST_LANGS], { message: 'LANG_INVALID' })
  lang?: UserListLang;
}
