import { apiClient } from '@/shared/lib/api/client'
import type { DashboardSummary, DashboardFilters } from '../types'

/** The total, by-category, and by-status counts for both roles (TASK-026, PRD-008). */
export async function fetchDashboardSummary(
  params: DashboardFilters = {},
): Promise<DashboardSummary> {
  const { data } = await apiClient.get<DashboardSummary>('/dashboard/summary', {
    params,
  })

  return data
}
