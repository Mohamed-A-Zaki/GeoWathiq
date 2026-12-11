import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

/** Trims surrounding whitespace from the category name before validation. */
function trimString({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Trims the description and stores a blank one as `null` (PRD-016). */
function trimToNull({ value }: TransformFnParams): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();

  return trimmed.length === 0 ? null : trimmed;
}

export class UpdateCategoryDto {
  @ApiPropertyOptional({ example: 'Street lighting poles' })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({ example: 'Street lighting columns' })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  description?: string | null;
}
