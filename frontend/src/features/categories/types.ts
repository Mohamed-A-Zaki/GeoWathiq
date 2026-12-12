/** An asset category as returned by the categories API (PRD-015, PRD-016). */
export interface Category {
  id: string
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
}

/** Sortable category columns (PRD-036). */
export type CategorySortField = 'name' | 'createdAt'

export type CategorySortOrder = 'asc' | 'desc'

/** Query parameters for one page of categories (PRD-036). */
export interface CategoryListParams {
  page?: number
  pageSize?: number
  sort?: CategorySortField
  order?: CategorySortOrder
}

/** One page of categories (PRD-036). */
export interface CategoryListResult {
  items: Category[]
  total: number
  page: number
  pageSize: number
}

export interface CreateCategoryPayload {
  name: string
  description?: string
}

export interface UpdateCategoryPayload {
  name: string
  description?: string | null
}
