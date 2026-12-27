import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsOptional,
  IsString,
  Matches,
  registerDecorator,
} from 'class-validator';
import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

export function NotBefore(start: string, message: string): PropertyDecorator {
  return (target, property) =>
    registerDecorator({
      name: 'notBefore',
      target: target.constructor,
      propertyName: String(property),
      options: { message },
      validator: {
        validate(end: unknown, args) {
          const from: unknown = (
            args?.object as Record<string, unknown> | undefined
          )?.[start];
          if (typeof end === 'number' && typeof from === 'number')
            return !(end < from);
          return (
            typeof end !== 'string' || typeof from !== 'string' || end >= from
          );
        },
      },
    });
}
function CalendarDay(): PropertyDecorator {
  return (target, property) => {
    ApiPropertyOptional({
      type: String,
      format: 'date',
      description: 'Inclusive Riyadh calendar day (YYYY-MM-DD)',
    })(target, property);
    IsOptional()(target, property);
    Matches(/^(?!0000)\d{4}-\d{2}-\d{2}$/, { message: 'DATE_INVALID' })(
      target,
      property,
    );
    IsDateString({ strict: true }, { message: 'DATE_INVALID' })(
      target,
      property,
    );
  };
}
export class ManagementListQuery {
  @ApiPropertyOptional({ description: 'Literal case-insensitive substring' })
  @IsOptional()
  @IsString({ message: 'SEARCH_INVALID' })
  search?: string;
  @CalendarDay()
  createdFrom?: string;
  @CalendarDay()
  @NotBefore('createdFrom', 'DATE_RANGE_INVALID')
  createdTo?: string;
  @CalendarDay()
  updatedFrom?: string;
  @CalendarDay()
  @NotBefore('updatedFrom', 'DATE_RANGE_INVALID')
  updatedTo?: string;
}

/** Only static entity property names are accepted from the calling service. */
export function applyManagementFilters<T extends ObjectLiteral>(
  builder: SelectQueryBuilder<T>,
  query: ManagementListQuery,
  fields: readonly (keyof T & string)[],
): void {
  const alias = builder.alias;
  const text = query.search?.trim();
  if (text) {
    const pattern = text.replace(/[\\%_]/g, '\\$&');
    builder.andWhere(
      '(' +
        fields
          .map((field) => alias + '.' + field + ' ILIKE :term')
          .join(' OR ') +
        ')',
      { term: '%' + pattern + '%' },
    );
  }
  for (const [key, from, to] of [
    ['created', query.createdFrom, query.createdTo],
    ['updated', query.updatedFrom, query.updatedTo],
  ] as const) {
    const column = alias + '.' + key + 'At';
    if (from)
      builder.andWhere(column + ' >= :' + key + 'From', {
        [key + 'From']: new Date(from + 'T00:00:00+03:00'),
      });
    if (to)
      builder.andWhere(column + ' < :' + key + 'Until', {
        [key + 'Until']: new Date(
          Date.parse(to + 'T00:00:00+03:00') + 86400000,
        ),
      });
  }
}
