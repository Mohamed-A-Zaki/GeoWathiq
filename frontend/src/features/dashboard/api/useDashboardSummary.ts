import { useQuery } from '@tanstack/react-query'
import { fetchDashboardSummary } from './dashboard.api'
import { dashboardKeys } from './dashboard.keys'

/** The dashboard indicators from the admin-only summary endpoint (TDR-006). */
export function useDashboardSummary() {
  return useQuery({
    queryKey: dashboardKeys.summary(),
    queryFn: fetchDashboardSummary,
  })
}
