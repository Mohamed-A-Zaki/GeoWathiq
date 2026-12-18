import { apiClient } from '@/shared/lib/api/client'
import type {
  Category,
  CategoryListParams,
  CategoryListResult,
  CreateCategoryPayload,
  UpdateCategoryPayload,
} from '../types'

interface CategoryOptionsResponse {
  items: Category[]
}

/**
 * Builds the backend query for one page of categories. The API fixes the page
 * size at 10 and rejects unknown query fields, so only page, sort, order, and
 * the active language are sent (TASK-011 list contract).
 */
function toListQuery(params: CategoryListParams): {
  page?: number
  sort?: CategoryListParams['sort']
  order?: CategoryListParams['order']
  lang?: CategoryListParams['lang']
} {
  return {
    ...(params.page !== undefined ? { page: params.page } : {}),
    ...(params.sort !== undefined ? { sort: params.sort } : {}),
    ...(params.order !== undefined ? { order: params.order } : {}),
    ...(params.lang !== undefined ? { lang: params.lang } : {}),
  }
}

/** One page of categories for the admin categories screen (PRD-036). */
export async function fetchCategoriesPage(
  params: CategoryListParams = {},
): Promise<CategoryListResult> {
  const { data } = await apiClient.get<CategoryListResult>(
    '/asset-categories',
    { params: toListQuery(params) },
  )

  return data
}

/** Complete unpaginated category options for asset pickers and filters. */
export async function fetchCategoryOptions(): Promise<Category[]> {
  const { data } = await apiClient.get<CategoryOptionsResponse>(
    '/asset-categories/options',
  )

  return data.items
}

/** Creates a bilingual category and returns the flat category response. */
export async function createCategory(
  payload: CreateCategoryPayload,
): Promise<Category> {
  const { data } = await apiClient.post<Category>('/asset-categories', payload)

  return data
}

/** Edits a category name or description and returns the updated category. */
export async function updateCategory(
  id: string,
  payload: UpdateCategoryPayload,
): Promise<Category> {
  const { data } = await apiClient.patch<Category>(
    `/asset-categories/${id}`,
    payload,
  )

  return data
}

/** Deletes an unused category; the server refuses when assets use it. */
export async function deleteCategory(id: string): Promise<void> {
  await apiClient.delete(`/asset-categories/${id}`)
}
