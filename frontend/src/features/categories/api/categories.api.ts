import { apiClient } from '@/shared/lib/api/client'
import type {
  Category,
  CreateCategoryPayload,
  UpdateCategoryPayload,
} from '../types'

interface CategoriesResponse {
  categories: Category[]
}

interface CategoryResponse {
  category: Category
}

/** Authenticated category list, already sorted by name (PRD-015). */
export async function fetchCategories(): Promise<Category[]> {
  const { data } = await apiClient.get<CategoriesResponse>('/asset-categories')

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
