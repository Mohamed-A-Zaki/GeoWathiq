import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  plainToInstance,
  Transform,
  Type,
  type TransformFnParams,
} from 'class-transformer';
import {
  IsDefined,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { AssetStatus } from '../entities/asset.entity';
import { AssetLocationDto } from './asset-location.dto';

/** Trims surrounding whitespace from a text field before validation. */
function trimString({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Trims notes and stores a blank value as `null` (PRD-013). */
function trimToNull({ value }: TransformFnParams): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();

  return trimmed.length === 0 ? null : trimmed;
}

/** Parses the `location` field sent as JSON in a multipart form (ARCH-038). */
function parseLocation({ value }: TransformFnParams): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  try {
    return plainToInstance(
      AssetLocationDto,
      JSON.parse(value) as Record<string, unknown>,
    );
  } catch {
    return value;
  }
}

/**
 * The admin-supplied fields of a new asset (PRD-013). The number, creator, and
 * dates are never accepted from the client (PRD-017, PRD-023).
 */
export class CreateAssetDto {
  @ApiProperty({ example: 'Street light 12' })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId: string;

  @ApiPropertyOptional({ enum: AssetStatus, default: AssetStatus.Good })
  @IsOptional()
  @IsEnum(AssetStatus)
  status?: AssetStatus;

  @ApiProperty({ type: AssetLocationDto })
  @Transform(parseLocation)
  @IsDefined()
  @ValidateNested()
  @Type(() => AssetLocationDto)
  location: AssetLocationDto;

  @ApiPropertyOptional({ example: 'Near the main gate' })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  notes?: string | null;
}
