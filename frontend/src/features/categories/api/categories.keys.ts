import {
  categoriesKeys as sharedCategoriesKeys,
  type CategoryListKeysParams,
} from '@/shared/lib/query/keys'
import type { CategoryListLang } from '../types'

interface CategoryListKeyParams extends CategoryListKeysParams {
  lang?: CategoryListLang
}

/**
 * Categories query keys. The list key extends the shared factory with the
 * active language because `sort=name` returns a different order per language
 * (TASK-011 list contract, PRD-036).
 */
export const categoriesKeys = {
  ...sharedCategoriesKeys,
  list: (params: CategoryListKeyParams = {}) =>
    [...sharedCategoriesKeys.list(params), params.lang ?? 'ar'] as const,
}
