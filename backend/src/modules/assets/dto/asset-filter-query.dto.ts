import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { AssetStatus } from '../entities/asset.entity';

/** Trims surrounding whitespace from a search term before validation. */
function trimString({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/**
 * The shared search and filter fields for the asset list and the map feed
 * (PRD-022, PRD-026). `search` matches the asset number, name, or category;
 * `categoryId` and `status` narrow the results and combine with AND.
 */
export class AssetFilterQueryDto {
  @ApiPropertyOptional({
    description:
      'Case-insensitive partial match on the asset number, name, or category name',
  })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  search?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ enum: AssetStatus })
  @IsOptional()
  @IsEnum(AssetStatus)
  status?: AssetStatus;
}
