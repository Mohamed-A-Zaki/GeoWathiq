/**
 * Query-key roots and factories shared across features. A feature keeps its
 * own key module as a thin re-export so a mutation in one feature can
 * invalidate another feature's data through one fixed contract (ARCH-030,
 * ARCH-032).
 */

export interface AssetFilterKeysParams {
  search?: string
  categoryId?: string
  status?: string
}

export interface AssetListKeysParams extends AssetFilterKeysParams {
  page?: number
  pageSize?: number
  sort?: string
  order?: string
}

export interface NearbyKeysParams {
  lat: number
  lng: number
  excludeId?: string
}

export interface UserListKeysParams {
  page?: number
  pageSize?: number
  sort?: string
  order?: string
}

export interface CategoryListKeysParams {
  page?: number
  pageSize?: number
  sort?: string
  order?: string
}

function assetListKeyParams(params: AssetListKeysParams) {
  return {
    search: params.search ?? '',
    categoryId: params.categoryId ?? '',
    status: params.status ?? '',
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 10,
    sort: params.sort ?? 'createdAt',
    order: params.order ?? 'desc',
  }
}

function assetFilterKeyParams(params: AssetFilterKeysParams) {
  return {
    search: params.search ?? '',
    categoryId: params.categoryId ?? '',
    status: params.status ?? '',
  }
}

function nearbyKeyParams(params: NearbyKeysParams) {
  return {
    lat: params.lat,
    lng: params.lng,
    excludeId: params.excludeId ?? '',
  }
}

function userListKeyParams(params: UserListKeysParams) {
  return {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 10,
    sort: params.sort ?? 'createdAt',
    order: params.order ?? 'desc',
  }
}

function categoryListKeyParams(params: CategoryListKeysParams) {
  return {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 10,
    sort: params.sort ?? 'createdAt',
    order: params.order ?? 'desc',
  }
}

/** Stable query keys for every asset view (ARCH-030, TDR-006). */
export const assetsKeys = {
  all: ['assets'] as const,
  lists: () => [...assetsKeys.all, 'list'] as const,
  list: (params: AssetListKeysParams) =>
    [...assetsKeys.lists(), assetListKeyParams(params)] as const,
  details: () => [...assetsKeys.all, 'detail'] as const,
  detail: (id: string) => [...assetsKeys.details(), id] as const,
  maps: () => [...assetsKeys.all, 'map'] as const,
  map: (params: AssetFilterKeysParams) =>
    [...assetsKeys.maps(), assetFilterKeyParams(params)] as const,
  nearby: (params: NearbyKeysParams) =>
    [...assetsKeys.all, 'nearby', nearbyKeyParams(params)] as const,
}

/** Map keys share the asset map/nearby cache entries. */
export const mapKeys = {
  all: assetsKeys.maps(),
  markers: (params: AssetFilterKeysParams) => assetsKeys.map(params),
  nearby: (params: NearbyKeysParams) => assetsKeys.nearby(params),
}

/** Stable query keys for the admin users screen. */
export const usersKeys = {
  all: ['users'] as const,
  list: (params: UserListKeysParams = {}) =>
    [...usersKeys.all, 'list', userListKeyParams(params)] as const,
}

/** Stable query keys for the categories management screen. */
export const categoriesKeys = {
  all: ['categories'] as const,
  list: (params: CategoryListKeysParams = {}) =>
    [...categoriesKeys.all, 'list', categoryListKeyParams(params)] as const,
  options: () => ['categories', 'options'] as const,
}

/** Stable query keys for the session endpoints. */
export const authKeys = {
  all: ['auth'] as const,
  me: ['auth', 'me'] as const,
}

/** Stable query keys for the dashboard summary. */
export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: () => [...dashboardKeys.all, 'summary'] as const,
}
