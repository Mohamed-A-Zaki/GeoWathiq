import { ApiProperty } from '@nestjs/swagger';

/** Category fields returned by every categories endpoint (PRD-015, PRD-016). */
export class CategoryResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000001',
  })
  id: string;

  @ApiProperty({ example: 'أعمدة الإنارة' })
  nameAr: string;

  @ApiProperty({ example: 'Light poles' })
  nameEn: string;

  @ApiProperty({
    example: 'Lighting poles across the city',
    nullable: true,
    type: String,
  })
  description: string | null;

  @ApiProperty({
    example: 3,
    description:
      'Number of assets in this category, including soft-deleted assets',
  })
  assetCount: number;

  @ApiProperty({ format: 'date-time', example: '2026-12-17T08:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ format: 'date-time', example: '2026-12-17T08:00:00.000Z' })
  updatedAt: string;
}

export class CategoryListMetaDto {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  pageSize: number;

  @ApiProperty({ example: 25 })
  total: number;

  @ApiProperty({ example: 3 })
  totalPages: number;
}

export class CategoryListResponseDto {
  @ApiProperty({ type: [CategoryResponseDto] })
  items: CategoryResponseDto[];

  @ApiProperty({ type: CategoryListMetaDto })
  meta: CategoryListMetaDto;
}

export class CategoryOptionsResponseDto {
  @ApiProperty({
    type: [CategoryResponseDto],
    description: 'Every category, unpaginated and in deterministic order',
  })
  items: CategoryResponseDto[];
}
