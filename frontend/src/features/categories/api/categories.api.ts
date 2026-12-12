import { apiClient } from '@/shared/lib/api/client'
import type {
  Category,
  CategoryListParams,
  CategoryListResult,
  CreateCategoryPayload,
  UpdateCategoryPayload,
} from '../types'

interface CategoriesResponse {
  categories: Category[]
}

interface CategoryResponse {
  category: Category
}

/** One page of categories for the management screen (PRD-036). */
export async function fetchCategoriesPage(
  params: CategoryListParams = {},
): Promise<CategoryListResult> {
  const { data } = await apiClient.get<CategoryListResult>(
    '/asset-categories',
    {
      params,
    },
  )

  return data
}

/** Authenticated complete category options, independent of the list page. */
export async function fetchCategoryOptions(): Promise<Category[]> {
  const { data } = await apiClient.get<CategoriesResponse>(
    '/asset-categories/options',
  )

  return data.categories
}

export async function createCategory(
  payload: CreateCategoryPayload,
): Promise<Category> {
  const { data } = await apiClient.post<CategoryResponse>(
    '/asset-categories',
    payload,
  )

  return data.category
}

export async function updateCategory(
  id: string,
  payload: UpdateCategoryPayload,
): Promise<Category> {
  const { data } = await apiClient.patch<CategoryResponse>(
    `/asset-categories/${id}`,
    payload,
  )

  return data.category
}

export async function deleteCategory(id: string): Promise<void> {
  await apiClient.delete(`/asset-categories/${id}`)
}
