import type {
  AssetFilterParams,
  AssetListParams,
  NearbyAssetParams,
} from '../types'

/**
 * Fixed-order key values so two equivalent params objects (for example one
 * built from URL search params and one from defaults) share one cache entry.
 */
function listKeyParams(params: AssetListParams) {
  return {
    search: params.search ?? '',
    categoryId: params.categoryId ?? '',
    status: params.status ?? '',
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    sort: params.sort ?? 'createdAt',
    order: params.order ?? 'desc',
  }
}

function filterKeyParams(params: AssetFilterParams) {
  return {
    search: params.search ?? '',
    categoryId: params.categoryId ?? '',
    status: params.status ?? '',
  }
}

function nearbyKeyParams(params: NearbyAssetParams) {
  return {
    lat: params.lat,
    lng: params.lng,
    excludeId: params.excludeId ?? '',
  }
}

/** Stable query keys for every asset view (ARCH-030, TDR-006). */
export const assetsKeys = {
  all: ['assets'] as const,
  lists: () => [...assetsKeys.all, 'list'] as const,
  list: (params: AssetListParams) =>
    [...assetsKeys.lists(), listKeyParams(params)] as const,
  details: () => [...assetsKeys.all, 'detail'] as const,
  detail: (id: string) => [...assetsKeys.details(), id] as const,
  maps: () => [...assetsKeys.all, 'map'] as const,
  map: (params: AssetFilterParams) =>
    [...assetsKeys.maps(), filterKeyParams(params)] as const,
  nearby: (params: NearbyAssetParams) =>
    [...assetsKeys.all, 'nearby', nearbyKeyParams(params)] as const,
}
