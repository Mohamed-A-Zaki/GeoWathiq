import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsUUID, ValidateIf } from 'class-validator';
import {
  IsValidAssetLocation,
  IsValidAssetName,
  IsValidAssetNotes,
} from '../../../common/validation';
import { AssetStatus } from '../entities/asset.entity';
import { AssetLocationDto } from './asset-location.dto';

/**
 * Asset creation payload (PRD-013, PRD-014, PRD-020, PRD-021, TDR-022).
 * Automatic fields (`assetNumber`, `createdAt`, `deletedAt`,
 * `createdByUserId`) are deliberately absent so whitelist validation rejects
 * them with `UNKNOWN_FIELD`.
 */
export class CreateAssetDto {
  @ApiProperty({
    example: 'عمود إنارة - طريق الملك فهد',
    description: 'Asset name (trimmed, 1-100 code points, duplicates allowed)',
  })
  @IsValidAssetName()
  name: string;

  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000301',
    description: 'Existing asset category id',
  })
  @IsUUID('all', { message: 'CATEGORY_ID_INVALID' })
  categoryId: string;

  @ApiPropertyOptional({
    enum: AssetStatus,
    default: AssetStatus.Good,
    description: 'Asset status; defaults to good when omitted',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(AssetStatus, { message: 'ASSET_STATUS_INVALID' })
  status?: AssetStatus;

  @ApiProperty({
    type: AssetLocationDto,
    description: 'Location inside the Saudi Arabia boundary',
  })
  @IsValidAssetLocation()
  location: AssetLocationDto;

  @ApiPropertyOptional({
    example: 'ملاحظات الموقع',
    description:
      'Optional notes (at most 1,000 code points; exact user text, line breaks preserved)',
    maxLength: 1_000,
    nullable: true,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidAssetNotes()
  notes?: string | null;
}
