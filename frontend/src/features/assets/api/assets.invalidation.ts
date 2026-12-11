import type { QueryClient } from '@tanstack/react-query'
import { dashboardKeys } from '@/shared/lib/query/keys'
import { assetsKeys } from './assets.keys'

/**
 * Refreshes every asset view (list, detail, and map) plus the dashboard counts
 * after a successful change (TDR-006, ARCH-032).
 */
export function invalidateAssetViews(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: assetsKeys.all })
  void queryClient.invalidateQueries({ queryKey: dashboardKeys.all })
}
