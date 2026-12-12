import type { UserListParams } from '../types'

/**
 * Fixed-order key values so equivalent params objects share one cache entry
 * (ARCH-030, TDR-006).
 */
function listKeyParams(params: UserListParams) {
  return {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 10,
    sort: params.sort ?? 'createdAt',
    order: params.order ?? 'desc',
  }
}

/** Stable query keys for the admin users screen (ARCH-030, TDR-006). */
export const usersKeys = {
  all: ['users'] as const,
  list: (params: UserListParams = {}) =>
    [...usersKeys.all, 'list', listKeyParams(params)] as const,
}
