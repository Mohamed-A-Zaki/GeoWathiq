import {
  ASSET_STATUS_OPTIONS,
  ASSET_STATUS_VALUES,
} from '@/shared/lib/asset-status'
import type { DashboardAssetStatus, DashboardStatusCount } from './types'

/**
 * The shared common-namespace label key for a dashboard status (DS-016). The
 * dashboard reuses the same status wording as the filter bar and the list.
 */
export function statusLabelKey(status: DashboardAssetStatus): string {
  return (
    ASSET_STATUS_OPTIONS.find((option) => option.value === status)?.labelKey ??
    status
  )
}

/**
 * Returns all three statuses in their fixed display order (PRD-014,
 * PRD-030, TASK-026), filling any missing status with 0 so the breakdown
 * always shows the complete set even if a response is incomplete.
 */
export function orderedStatusCounts(
  byStatus: readonly DashboardStatusCount[],
): DashboardStatusCount[] {
  return ASSET_STATUS_VALUES.map((status) => ({
    status,
    count: byStatus.find((entry) => entry.status === status)?.count ?? 0,
  }))
}
