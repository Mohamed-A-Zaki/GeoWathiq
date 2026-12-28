import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AssetAggregates } from '../assets/assets.service';
import { DashboardService } from './dashboard.service';
import { DashboardSummaryResponseDto } from './dto/dashboard-summary-response.dto';

@ApiTags('dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiOperation({
    description:
      'Combine category, status and inclusive Riyadh registration dates. Empty groups remain visible with zero counts.',
    summary:
      'Get live non-deleted asset totals, every category count, and fixed-order status counts',
  })
  @ApiOkResponse({ type: DashboardSummaryResponseDto })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiBadRequestResponse({
    description: 'Invalid category, status or registration dates.',
  })
  getSummary(@Query() query: DashboardQueryDto): Promise<AssetAggregates> {
    return this.dashboardService.getSummary(query);
  }
}
