import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/shared/lib/api/client'
import type { SerializedAssetListParams } from '@/shared/lib/asset-filter-params'
import { serializeAssetListParams } from '@/shared/lib/asset-filter-params'
import type { AssetStatus } from '../types'

export type AssetRegistryListParams = SerializedAssetListParams

/** Category summary embedded in every v2 asset list row (PRD-013, PRD-015). */
export interface AssetRegistryCategory {
  id: string
  nameAr: string
  nameEn: string
}

/** One asset row returned by `GET /api/v1/assets` (TASK-015, TDR-012). */
export interface AssetRegistryItem {
  id: string
  assetNumber: string
  name: string
  category: AssetRegistryCategory
  status: AssetStatus
  location: {
    latitude: number
    longitude: number
  }
  photoUrl: string | null
  notes: string | null
  createdByUserId: string
  createdAt: string
  updatedAt: string
}

/** Server paging metadata for one asset list page (TASK-015, PRD-036). */
export interface AssetRegistryMeta {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

/** One server-paginated page of assets. */
export interface AssetRegistryListResult {
  items: AssetRegistryItem[]
  meta: AssetRegistryMeta
}

/**
 * Fetches one server-paginated page from `GET /api/v1/assets` (TASK-015,
 * TDR-012). Parameters are serialized by the shared serializer so the list
 * request carries the relevance/column-sort contract and fixed page size.
 */
export async function fetchAssets(
  params: AssetRegistryListParams,
): Promise<AssetRegistryListResult> {
  const { data } = await apiClient.get<AssetRegistryListResult>('/assets', {
    params: serializeAssetListParams(params),
  })

  return data
}

export interface UseAssetsOptions {
  /** Lets the page block a request while the client-side date range is invalid. */
  enabled?: boolean
}

/**
 * One server-paginated asset list page (TDR-006, TDR-024, TASK-025). The
 * query key is `['assets', 'list', params]` with the normalized request
 * parameters, so relevance/sort/order/page only appear when applicable.
 */
export function useAssets(
  params: AssetRegistryListParams = {},
  options: UseAssetsOptions = {},
) {
  const normalized = useMemo(() => serializeAssetListParams(params), [params])

  return useQuery({
    queryKey: ['assets', 'list', normalized] as const,
    queryFn: () => fetchAssets(normalized),
    enabled: options.enabled ?? true,
  })
}
