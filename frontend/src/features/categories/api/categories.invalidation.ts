import type { QueryClient } from '@tanstack/react-query'
import { assetsKeys, dashboardKeys } from '@/shared/lib/query/keys'
import { categoriesKeys } from './categories.keys'

/**
 * Refreshes every view a category change can affect: the management list and
 * options, asset lists/details/maps that embed category names, and the
 * dashboard category breakdown (TDR-006, ARCH-030, ARCH-032, ARCH-044).
 */
export function invalidateCategoryViews(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: categoriesKeys.all })
  void queryClient.invalidateQueries({ queryKey: assetsKeys.all })
  void queryClient.invalidateQueries({ queryKey: dashboardKeys.all })
}
