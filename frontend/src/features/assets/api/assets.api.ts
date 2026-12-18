import { apiClient } from '@/shared/lib/api/client'
import {
  normalizeAssetResponse,
  type AssetResponseDto,
} from './asset-mutations'
import type {
  Asset,
  AssetFilterParams,
  AssetListParams,
  AssetListResult,
  AssetMapPoint,
} from '../types'

interface AssetMapResponse {
  items: AssetMapPoint[]
}

/**
 * One page of assets matching the search, filters, paging, and sort (TASK-023).
 * The v2 list/map queries live in TASK-025's `asset-queries.ts`.
 */
export async function fetchAssets(
  params: AssetListParams,
): Promise<AssetListResult> {
  const { data } = await apiClient.get<AssetListResult>('/assets', { params })

  return data
}

/**
 * A single non-deleted asset or a 404 `ASSET_NOT_FOUND` (PRD-013). The API
 * returns the asset body directly; it is normalized to the frontend shape.
 */
export async function fetchAsset(id: string): Promise<Asset> {
  const { data } = await apiClient.get<AssetResponseDto>(`/assets/${id}`)

  return normalizeAssetResponse(data)
}

/** Permanently deletes an asset (PRD-018). */
export async function deleteAsset(id: string): Promise<void> {
  await apiClient.delete(`/assets/${id}`)
}

/** Every asset matching the shared filters as marker points (PRD-024, PRD-026). */
export async function fetchMapAssets(
  params: AssetFilterParams,
): Promise<AssetMapPoint[]> {
  const { data } = await apiClient.get<AssetMapResponse>('/assets/map', {
    params,
  })

  return data.items
}
