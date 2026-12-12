import { apiClient } from '@/shared/lib/api/client'
import type { DashboardSummary } from '../types'

/** The admin-only total, by-category, and by-status counts (TASK-034). */
export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const { data } = await apiClient.get<DashboardSummary>('/dashboard/summary')

  return data
}
