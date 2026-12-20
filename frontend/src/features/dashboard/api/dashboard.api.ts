import { apiClient } from '@/shared/lib/api/client'
import type { DashboardSummary } from '../types'

/** The total, by-category, and by-status counts for both roles (TASK-026, PRD-008). */
export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const { data } = await apiClient.get<DashboardSummary>('/dashboard/summary')

  return data
}
