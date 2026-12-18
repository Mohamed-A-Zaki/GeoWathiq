import { useQuery } from '@tanstack/react-query'
import { fetchDashboardSummary } from './dashboard.api'
import { dashboardKeys } from './dashboard.keys'

/** The shared dashboard indicators from the summary endpoint (TDR-006, PRD-008). */
export function useDashboardSummary() {
  return useQuery({
    queryKey: dashboardKeys.summary(),
    queryFn: fetchDashboardSummary,
  })
}
