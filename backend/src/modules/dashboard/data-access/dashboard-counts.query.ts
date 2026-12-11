import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type {
  DashboardAssetStatus,
  DashboardCategoryCount,
  DashboardStatusCount,
  DashboardSummary,
} from '../dashboard.types';

/**
 * The minimal query surface the aggregate functions need. `DataSource` and a
 * `QueryRunner` both satisfy it, so the empty-table check can run inside a
 * rolled-back transaction. This keeps the raw SQL in `data-access/` instead of
 * the service (ARCH-005, ARCH-016).
 */
export interface DashboardQueryExecutor {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

/** The fixed status list, in display order, so every status always appears. */
const STATUSES: readonly DashboardAssetStatus[] = [
  'good',
  'needs_maintenance',
  'out_of_service',
];

/** The total population: every asset row, with no status filter (PRD-031). */
const TOTAL_SQL = 'SELECT COUNT(*)::int AS total FROM assets';

/**
 * Every category left-joined to its assets, so a category with no assets still
 * appears with a count of 0, sorted by name (PRD-030, DB-010).
 */
const BY_CATEGORY_SQL = `
  SELECT c.id::text AS id, c.name, COUNT(a.id)::int AS count
  FROM asset_categories c
  LEFT JOIN assets a ON a.category_id = c.id
  GROUP BY c.id, c.name
  ORDER BY c.name ASC
`;

/**
 * The fixed status list left-joined to the assets, so all three statuses always
 * appear, including a 0 count for a status with no assets (PRD-030, PRD-031).
 */
const BY_STATUS_SQL = `
  SELECT s.status::text AS status, COUNT(a.id)::int AS count
  FROM (
    VALUES
      ('good'::asset_status),
      ('needs_maintenance'::asset_status),
      ('out_of_service'::asset_status)
  ) AS s(status)
  LEFT JOIN assets a ON a.status = s.status
  GROUP BY s.status
  ORDER BY array_position(
    ARRAY['good', 'needs_maintenance', 'out_of_service']::asset_status[],
    s.status
  )
`;

interface TotalRow {
  total: number;
}

interface CategoryRow {
  id: string;
  name: string;
  count: number;
}

interface StatusRow {
  status: DashboardAssetStatus;
  count: number;
}

/** Runs the three aggregate queries and shapes them for the response. */
export async function loadDashboardCounts(
  executor: DashboardQueryExecutor,
): Promise<DashboardSummary> {
  // Sequential on purpose: a `QueryRunner` (the empty-table check) owns one
  // client, so overlapping queries on it are not allowed.
  const totalRows = (await executor.query(TOTAL_SQL)) as TotalRow[];
  const categoryRows = (await executor.query(BY_CATEGORY_SQL)) as CategoryRow[];
  const statusRows = (await executor.query(BY_STATUS_SQL)) as StatusRow[];

  const byCategory: DashboardCategoryCount[] = categoryRows.map((row) => ({
    id: row.id,
    name: row.name,
    count: Number(row.count),
  }));

  const byStatus: DashboardStatusCount[] = statusRows.map((row) => ({
    status: row.status,
    count: Number(row.count),
  }));

  // A status always comes back from the fixed list; the fallback keeps the
  // contract intact if the enum ever gains a value before this list does.
  if (byStatus.length !== STATUSES.length) {
    for (const status of STATUSES) {
      if (!byStatus.some((entry) => entry.status === status)) {
        byStatus.push({ status, count: 0 });
      }
    }
    byStatus.sort(
      (left, right) =>
        STATUSES.indexOf(left.status) - STATUSES.indexOf(right.status),
    );
  }

  return {
    total: Number(totalRows[0]?.total ?? 0),
    byCategory,
    byStatus,
  };
}

/**
 * Dashboard aggregate data access. Raw SQL over the `assets` and
 * `asset_categories` tables keeps the dashboard out of other modules'
 * entities and services while it reads their tables (ARCH-005, ARCH-016).
 */
@Injectable()
export class DashboardCountsQuery {
  constructor(private readonly dataSource: DataSource) {}

  load(): Promise<DashboardSummary> {
    return loadDashboardCounts(this.dataSource);
  }
}
