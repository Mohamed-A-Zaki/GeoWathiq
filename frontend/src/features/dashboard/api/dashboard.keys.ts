import { dashboardKeys as sharedDashboardKeys } from '@/shared/lib/query/keys'

/** Stable dashboard query keys (ARCH-030, TDR-006). */
export const dashboardKeys = {
  all: sharedDashboardKeys.all,
  summary: () => [...sharedDashboardKeys.all, 'summary'] as const,
}
