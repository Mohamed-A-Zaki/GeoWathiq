import { Controller, Get } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { DashboardService } from './dashboard.service';
import type { DashboardSummary } from './dashboard.types';

/**
 * Dashboard summary endpoint (PRD-029). Every route requires a System Admin;
 * a Viewer is rejected by the global role guard with 403 and no data
 * (PRD-008, PRD-029).
 */
@ApiTags('dashboard')
@ApiCookieAuth()
@Controller('dashboard')
@Roles('system_admin')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  @ApiOperation({
    summary:
      'Return the total, by-category, and by-status asset counts, including zeros',
  })
  async summary(): Promise<DashboardSummary> {
    return this.dashboard.getSummary();
  }
}
