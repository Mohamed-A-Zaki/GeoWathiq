import { useQuery } from '@tanstack/react-query'
import type { CategoryListParams } from '../types'
import { fetchCategoriesPage, fetchCategoryOptions } from './categories.api'
import { categoriesKeys } from './categories.keys'

/** Complete category options for asset pickers (TDR-006, ARCH-032). */
export function useCategories() {
  return useQuery({
    queryKey: categoriesKeys.options(),
    queryFn: fetchCategoryOptions,
  })
}

/** One page of categories for the management screen (TDR-006, ARCH-032). */
export function useCategoriesPage(params: CategoryListParams = {}) {
  return useQuery({
    queryKey: categoriesKeys.list(params),
    queryFn: () => fetchCategoriesPage(params),
  })
}
