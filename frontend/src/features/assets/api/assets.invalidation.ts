import type { QueryClient } from '@tanstack/react-query'
import { dashboardKeys } from '@/shared/lib/query/keys'
import { assetsKeys } from './assets.keys'

/**
 * Refreshes every asset view (list, detail, and map) plus the dashboard counts
 * after a successful create, edit, photo, or delete change (TDR-006, ARCH-032,
 * TASK-016 How step 2).
 */
export function invalidateAssetViews(
  queryClient: QueryClient,
  assetId?: string,
): void {
  void queryClient.invalidateQueries({ queryKey: assetsKeys.all })
  void queryClient.invalidateQueries({ queryKey: assetsKeys.maps() })
  void queryClient.invalidateQueries({
    queryKey: assetId ? assetsKeys.detail(assetId) : assetsKeys.details(),
  })
  void queryClient.invalidateQueries({ queryKey: dashboardKeys.all })
}
