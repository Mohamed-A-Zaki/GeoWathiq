/**
 * An asset category as returned by the categories API. Both names are always
 * present; the description is optional and may be null (PRD-015, PRD-016).
 */
export interface Category {
  id: string
  nameAr: string
  nameEn: string
  description: string | null
  assetCount: number
  createdAt: string
  updatedAt: string
}

/**
 * One localized category option for asset pickers and filters. The API owns
 * both names; consumers that only need a label get the active-language name.
 */
export interface CategoryOption {
  id: string
  name: string
}

/** Sortable category columns: active-language name or created date (PRD-036). */
export type CategorySortField = 'name' | 'created_at'

export type CategorySortOrder = 'asc' | 'desc'

/** Interface language selecting the name column used by `sort=name`. */
export type CategoryListLang = 'ar' | 'en'

/** Query parameters for one page of categories (PRD-036). */
export interface CategoryListParams {
  search?: string
  createdFrom?: string
  createdTo?: string
  updatedFrom?: string
  updatedTo?: string
  minAssetCount?: number
  maxAssetCount?: number
  hasDescription?: boolean
  page?: number
  pageSize?: number
  sort?: CategorySortField
  order?: CategorySortOrder
  lang?: CategoryListLang
}

/** Paging metadata returned with one page of categories (TASK-011). */
export interface CategoryListMeta {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

/** One page of categories (PRD-036). */
export interface CategoryListResult {
  items: Category[]
  meta: CategoryListMeta
}

/** Category creation payload; an empty description is sent as null. */
export interface CreateCategoryPayload {
  nameAr: string
  nameEn: string
  description?: string | null
}

/** Category edit payload; omitted properties stay unchanged (PRD-016). */
export interface UpdateCategoryPayload {
  nameAr?: string
  nameEn?: string
  description?: string | null
}
