import { Injectable } from '@nestjs/common';
import { DashboardCountsQuery } from './data-access/dashboard-counts.query';
import type { DashboardSummary } from './dashboard.types';

/**
 * The dashboard indicators (PRD-029). The totals include every asset, with no
 * status filter, so out-of-service assets are counted (PRD-031); empty
 * categories and statuses are still returned with a count of 0 (PRD-030).
 */
@Injectable()
export class DashboardService {
  constructor(private readonly counts: DashboardCountsQuery) {}

  /** Returns the total, by-category, and by-status asset counts. */
  getSummary(): Promise<DashboardSummary> {
    return this.counts.load();
  }
}
