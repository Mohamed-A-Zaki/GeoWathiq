import type { CategoryListParams } from '../types'

/**
 * Fixed-order key values so equivalent params objects share one cache entry
 * (ARCH-030, TDR-006).
 */
function listKeyParams(params: CategoryListParams) {
  return {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 10,
    sort: params.sort ?? 'createdAt',
    order: params.order ?? 'desc',
  }
}

/** Stable query keys for the categories management screen (ARCH-030, TDR-006). */
export const categoriesKeys = {
  all: ['categories'] as const,
  list: (params: CategoryListParams = {}) =>
    [...categoriesKeys.all, 'list', listKeyParams(params)] as const,
  options: () => ['categories', 'options'] as const,
}
