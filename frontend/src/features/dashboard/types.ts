/** The three asset statuses as the dashboard API reports them (PRD-014, DB-005). */
export type DashboardAssetStatus =
  'good' | 'needs_maintenance' | 'out_of_service'

/** The asset count for one category, shown even when it is 0 (PRD-030). */
export interface DashboardCategoryCount {
  categoryId: string
  nameAr: string
  nameEn: string
  count: number
}

/** The asset count for one status, shown even when it is 0 (PRD-030). */
export interface DashboardStatusCount {
  status: DashboardAssetStatus
  count: number
}

/** The three dashboard indicators (PRD-029, PRD-031). */
export interface DashboardSummary {
  total: number
  byCategory: DashboardCategoryCount[]
  byStatus: DashboardStatusCount[]
}

export type DashboardFilters = Partial<
  Record<'categoryId' | 'status' | 'from' | 'to', string>
>
