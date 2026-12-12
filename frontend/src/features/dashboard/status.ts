import type { DashboardAssetStatus } from './types'
import { ASSET_STATUS_OPTIONS } from '@/shared/lib/asset-status'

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
