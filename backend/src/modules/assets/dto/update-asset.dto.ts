import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsUUID, ValidateIf } from 'class-validator';
import {
  IsValidAssetLocation,
  IsValidAssetName,
  IsValidAssetNotes,
} from '../../../common/validation';
import { AssetStatus } from '../entities/asset.entity';
import { AssetLocationDto } from './asset-location.dto';

/**
 * Asset edit payload (PRD-013, PRD-014, PRD-038, TDR-022). At least one of
 * `name`, `categoryId`, `status`, `location`, or `notes` must be provided.
 * `assetNumber`, `createdAt`, `deletedAt`, and `createdByUserId` are
 * deliberately absent so whitelist validation rejects them as unknown fields.
 */
export class UpdateAssetDto {
  @ApiPropertyOptional({
    example: 'عمود إنارة - طريق الملك عبدالعزيز',
    description: 'Asset name (trimmed, 1-100 code points, duplicates allowed)',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidAssetName()
  name?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000301',
    description: 'Existing asset category id',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsUUID('all', { message: 'CATEGORY_ID_INVALID' })
  categoryId?: string;

  @ApiPropertyOptional({
    enum: AssetStatus,
    description: 'Asset status; any status may change to any other',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(AssetStatus, { message: 'ASSET_STATUS_INVALID' })
  status?: AssetStatus;

  @ApiPropertyOptional({
    type: AssetLocationDto,
    description: 'Location inside the Saudi Arabia boundary',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidAssetLocation()
  location?: AssetLocationDto;

  @ApiPropertyOptional({
    example: 'ملاحظات الموقع',
    description:
      'Optional notes (at most 1,000 code points; exact user text, null clears them)',
    maxLength: 1_000,
    nullable: true,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidAssetNotes()
  notes?: string | null;
}
