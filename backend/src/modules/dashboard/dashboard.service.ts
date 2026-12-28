import type { DashboardQueryDto } from './dto/dashboard-query.dto';
import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AssetsService, type AssetAggregates } from '../assets/assets.service';

/**
 * Dashboard aggregate boundary (ARCH-044): every summary is computed in one
 * read-only REPEATABLE READ transaction so total, category, and status counts
 * come from the same snapshot.
 */
@Injectable()
export class DashboardService {
  constructor(
    @Inject(DataSource) private readonly dataSource: DataSource,
    private readonly assetsService: AssetsService,
  ) {}

  getSummary(query: DashboardQueryDto = {}): Promise<AssetAggregates> {
    return this.dataSource.transaction('REPEATABLE READ', async (manager) => {
      await manager.query('SET TRANSACTION READ ONLY');
      return this.assetsService.getAssetAggregates(manager, query);
    });
  }
}
