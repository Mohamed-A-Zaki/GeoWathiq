import { Module } from '@nestjs/common';
import { DashboardCountsQuery } from './data-access/dashboard-counts.query';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  controllers: [DashboardController],
  providers: [DashboardService, DashboardCountsQuery],
})
export class DashboardModule {}
