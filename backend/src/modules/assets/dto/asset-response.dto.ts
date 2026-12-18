import { ApiProperty } from '@nestjs/swagger';
import { AssetStatus } from '../entities/asset.entity';
import { AssetLocationDto } from './asset-location.dto';

/** Category summary embedded in every asset response (PRD-013, PRD-015). */
export class AssetCategorySummaryDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000301',
  })
  id: string;

  @ApiProperty({ example: 'أعمدة الإنارة' })
  nameAr: string;

  @ApiProperty({ example: 'Light poles' })
  nameEn: string;
}

/** Asset fields returned by every asset endpoint (PRD-013, PRD-020). */
export class AssetResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000401',
  })
  id: string;

  @ApiProperty({ example: 'AST-000001' })
  assetNumber: string;

  @ApiProperty({ example: 'عمود إنارة - طريق الملك فهد' })
  name: string;

  @ApiProperty({ type: AssetCategorySummaryDto })
  category: AssetCategorySummaryDto;

  @ApiProperty({ enum: AssetStatus, example: AssetStatus.Good })
  status: AssetStatus;

  @ApiProperty({ type: AssetLocationDto })
  location: AssetLocationDto;

  @ApiProperty({
    example:
      '/api/v1/photos/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef.jpg',
    nullable: true,
    type: String,
    description:
      'Authenticated photo URL when the asset has a photo, otherwise null',
  })
  photoUrl: string | null;

  @ApiProperty({
    example: 'ملاحظات الموقع',
    nullable: true,
    type: String,
  })
  notes: string | null;

  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000201',
    description: 'Account that registered the asset',
  })
  createdByUserId: string;

  @ApiProperty({ format: 'date-time', example: '2026-12-17T08:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ format: 'date-time', example: '2026-12-17T08:00:00.000Z' })
  updatedAt: string;
}
