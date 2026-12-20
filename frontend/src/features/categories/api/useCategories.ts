import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { normalizeLanguage } from '@/shared/i18n'
import type { Category, CategoryListParams, CategoryOption } from '../types'
import { fetchCategoriesPage, fetchCategoryOptions } from './categories.api'
import { categoriesKeys } from './categories.keys'

/**
 * Complete category options for asset pickers, filters, and details panels
 * (TDR-006, ARCH-032). The returned `name` is the active-language name so
 * consumers never have to choose between the two stored names.
 */
export function useCategories() {
  const { i18n } = useTranslation()
  const language = normalizeLanguage(i18n.language)
  const select = useMemo(
    () =>
      (categories: Category[]): CategoryOption[] =>
        categories.map((category) => ({
          id: category.id,
          name: language === 'ar' ? category.nameAr : category.nameEn,
        })),
    [language],
  )

  return useQuery({
    queryKey: categoriesKeys.options(),
    queryFn: fetchCategoryOptions,
    select,
  })
}

/** One page of categories for the management screen (TDR-006, ARCH-032). */
export function useCategoriesPage(params: CategoryListParams = {}) {
  return useQuery({
    queryKey: categoriesKeys.list(params),
    queryFn: () => fetchCategoriesPage(params),
  })
}
