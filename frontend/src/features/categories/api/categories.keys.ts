import { categoriesKeys as sharedCategoriesKeys } from '@/shared/lib/query/keys'
import type { CategoryListParams } from '../types'

/** Keep the common list prefix and locale while including every management filter. */
export const categoriesKeys = {
  ...sharedCategoriesKeys,
  list: ({ lang = 'ar', ...params }: CategoryListParams = {}) => {
    const [root, list, defaults] = sharedCategoriesKeys.list(params)
    return [root, list, { ...params, ...defaults }, lang] as const
  },
}
