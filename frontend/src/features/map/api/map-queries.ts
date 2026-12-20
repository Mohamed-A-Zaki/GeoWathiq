import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Asset, AssetMapPoint, AssetStatus } from '@/features/assets'
import { apiClient } from '@/shared/lib/api/client'
import {
  serializeAssetMapParams,
  type AssetFilterValues,
  type SerializedAssetFilterParams,
} from '@/shared/lib/asset-filter-params'

/** One map feed point with its category id as returned by `GET /assets/map`. */
export interface MapAssetPoint extends AssetMapPoint {
  categoryId: string
}

/** Raw map item returned by `GET /api/v1/assets/map` (TASK-015). */
interface MapAssetDto {
  id: string
  assetNumber: string
  name: string
  status: AssetStatus
  categoryId: string
  latitude: number
  longitude: number
}

interface MapAssetsResponse {
  items: MapAssetDto[]
}

/** Raw direct asset body returned by `GET /api/v1/assets/:id`. */
interface AssetDetailDto {
  id: string
  assetNumber: string
  name: string
  category: {
    id: string
    nameAr: string
    nameEn: string
  }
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

/** Normalizes the map DTO (`latitude`/`longitude`) into the frontend point. */
export function normalizeMapAsset(dto: MapAssetDto): MapAssetPoint {
  return {
    id: dto.id,
    assetNumber: dto.assetNumber,
    name: dto.name,
    status: dto.status,
    categoryId: dto.categoryId,
    lat: dto.latitude,
    lng: dto.longitude,
  }
}

/** Normalizes the direct asset body into the shared frontend `Asset` shape. */
export function normalizeAssetDetail(dto: AssetDetailDto): Asset {
  return {
    id: dto.id,
    assetNumber: dto.assetNumber,
    name: dto.name,
    categoryId: dto.category.id,
    status: dto.status,
    location: {
      lat: dto.location.latitude,
      lng: dto.location.longitude,
    },
    photoUrl: dto.photoUrl ?? null,
    notes: dto.notes ?? null,
    createdByUserId: dto.createdByUserId,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  }
}

/** Fetches every non-deleted asset matching the shared map filters. */
export async function fetchMapAssets(
  params: SerializedAssetFilterParams,
): Promise<MapAssetPoint[]> {
  const { data } = await apiClient.get<MapAssetsResponse>('/assets/map', {
    params,
  })

  return data.items.map(normalizeMapAsset)
}

/** Fetches one asset by id for the read-only details panel. */
export async function fetchAssetDetail(id: string): Promise<Asset> {
  const { data } = await apiClient.get<AssetDetailDto>(`/assets/${id}`)

  return normalizeAssetDetail(data)
}

export interface UseMapAssetsOptions {
  /** Lets the page block the request while the client-side date range is invalid. */
  enabled?: boolean
}

/**
 * Full map feed (PRD-024, PRD-026). The key uses the normalized shared filter
 * parameters (`['assets','map',normalizedFilters]`) and the request carries
 * only the shared filter serialization, never list sort/order/page.
 */
export function useMapAssets(
  filters: Partial<AssetFilterValues> = {},
  options: UseMapAssetsOptions = {},
) {
  const normalized = useMemo(() => serializeAssetMapParams(filters), [filters])

  return useQuery({
    queryKey: ['assets', 'map', normalized],
    queryFn: () => fetchMapAssets(normalized),
    enabled: options.enabled ?? true,
  })
}

/**
 * Selected asset details (PRD-025). Enabled only while a marker is selected;
 * its cache key stays separate from the map feed so a detail failure never
 * removes plotted markers.
 */
export function useAssetDetail(assetId: string | null) {
  return useQuery({
    queryKey: ['assets', 'detail', assetId ?? ''],
    queryFn: () => fetchAssetDetail(assetId as string),
    enabled: Boolean(assetId),
  })
}
