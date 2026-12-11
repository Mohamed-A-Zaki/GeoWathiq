import { apiClient } from '@/shared/lib/api/client'
import type {
  Asset,
  AssetFilterParams,
  AssetListParams,
  AssetListResult,
  AssetMapPoint,
  CreateAssetPayload,
  NearbyAsset,
  NearbyAssetParams,
  UpdateAssetPayload,
} from '../types'

interface AssetResponse {
  asset: Asset
}

interface AssetMapResponse {
  items: AssetMapPoint[]
}

interface NearbyAssetsResponse {
  items: NearbyAsset[]
}

const MULTIPART_CONFIG = {
  headers: { 'Content-Type': 'multipart/form-data' },
} as const

/**
 * Builds the multipart body the assets endpoints expect (ARCH-038). `location`
 * travels as a JSON string and blank notes are sent as an empty field so the
 * API can store `null`.
 */
function toFormData(
  payload: CreateAssetPayload | UpdateAssetPayload,
): FormData {
  const formData = new FormData()

  if (payload.name !== undefined) {
    formData.append('name', payload.name)
  }

  if (payload.categoryId !== undefined) {
    formData.append('categoryId', payload.categoryId)
  }

  if (payload.status !== undefined) {
    formData.append('status', payload.status)
  }

  if (payload.location !== undefined) {
    formData.append('location', JSON.stringify(payload.location))
  }

  if (payload.notes !== undefined) {
    formData.append('notes', payload.notes ?? '')
  }

  if (payload.photo !== undefined) {
    formData.append('photo', payload.photo)
  }

  return formData
}

/** One page of assets matching the search, filters, paging, and sort (TASK-023). */
export async function fetchAssets(
  params: AssetListParams,
): Promise<AssetListResult> {
  const { data } = await apiClient.get<AssetListResult>('/assets', { params })

  return data
}

/** A single asset or a 404 `ASSET_NOT_FOUND` (PRD-013). */
export async function fetchAsset(id: string): Promise<Asset> {
  const { data } = await apiClient.get<AssetResponse>(`/assets/${id}`)

  return data.asset
}

/** Creates an asset with the required photo as multipart (PRD-020, ARCH-038). */
export async function createAsset(payload: CreateAssetPayload): Promise<Asset> {
  const { data } = await apiClient.post<AssetResponse>(
    '/assets',
    toFormData(payload),
    MULTIPART_CONFIG,
  )

  return data.asset
}

/** Updates the editable fields; the photo is sent only when replaced (PRD-020). */
export async function updateAsset(
  id: string,
  payload: UpdateAssetPayload,
): Promise<Asset> {
  const { data } = await apiClient.patch<AssetResponse>(
    `/assets/${id}`,
    toFormData(payload),
    MULTIPART_CONFIG,
  )

  return data.asset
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

/** Existing assets within 50 metres of the point, nearest first (PRD-034). */
export async function fetchNearbyAssets(
  params: NearbyAssetParams,
): Promise<NearbyAsset[]> {
  const { data } = await apiClient.get<NearbyAssetsResponse>('/assets/nearby', {
    params,
  })

  return data.items
}
