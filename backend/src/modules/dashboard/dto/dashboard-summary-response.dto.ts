import { ApiProperty } from '@nestjs/swagger';

/** Fixed dashboard status order (PRD-014, PRD-030). */
export const DASHBOARD_STATUS_ORDER = [
  'good',
  'needs_maintenance',
  'out_of_service',
] as const;

export type DashboardStatus = (typeof DASHBOARD_STATUS_ORDER)[number];

export class DashboardCategoryCountDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000301',
  })
  categoryId: string;

  @ApiProperty({ example: 'أعمدة الإنارة' })
  nameAr: string;

  @ApiProperty({ example: 'Light poles' })
  nameEn: string;

  @ApiProperty({ example: 80 })
  count: number;
}

export class DashboardStatusCountDto {
  @ApiProperty({
    enum: [...DASHBOARD_STATUS_ORDER],
    example: 'good',
  })
  status: DashboardStatus;

  @ApiProperty({ example: 100 })
  count: number;
}

export class DashboardSummaryResponseDto {
  @ApiProperty({ example: 120 })
  total: number;

  @ApiProperty({ type: [DashboardCategoryCountDto] })
  byCategory: DashboardCategoryCountDto[];

  @ApiProperty({ type: [DashboardStatusCountDto] })
  byStatus: DashboardStatusCountDto[];
}
