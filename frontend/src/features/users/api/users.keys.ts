import type { UserListParams } from '../types'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 10
const DEFAULT_SORT = 'created_at'
const DEFAULT_ORDER = 'desc'

/**
 * Query keys for the accounts screen (ARCH-030, TDR-006). The root is
 * `['users']` so every account mutation can invalidate all list pages; each
 * list key includes the normalized list parameters.
 */
export const usersKeys = {
  all: ['users'] as const,
  lists: () => [...usersKeys.all, 'list'] as const,
  list: (params: UserListParams = {}) =>
    [
      ...usersKeys.lists(),
      {
        ...params,
        page: params.page ?? DEFAULT_PAGE,
        pageSize: params.pageSize ?? DEFAULT_PAGE_SIZE,
        sort: params.sort ?? DEFAULT_SORT,
        order: params.order ?? DEFAULT_ORDER,
      },
    ] as const,
}
