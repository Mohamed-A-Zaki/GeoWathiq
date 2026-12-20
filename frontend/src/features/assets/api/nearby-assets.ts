import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { apiClient } from '@/shared/lib/api/client'
import { useDebouncedValue } from '@/shared/lib/hooks/use-debounced-value'
import { getAssetLocationError } from '@/shared/validation'
import type { AssetLocation } from '../types'

/** The backend proximity lookup is fixed at 10 metres (PRD-034, TDR-022). */
export const NEARBY_RADIUS_METRES = 10
export const NEARBY_DEBOUNCE_MS = 300

/** A same-category asset within 10 metres as returned by the API. */
export interface NearbyAssetItem {
  id: string
  assetNumber: string
  name: string
  distanceMeters: number
}

/** Query parameters accepted by `GET /api/v1/assets/nearby` (TDR-012). */
export interface NearbyAssetsParams {
  latitude: number
  longitude: number
  categoryId: string
  excludeAssetId?: string
}

interface NearbyAssetsResponse {
  items: NearbyAssetItem[]
}

export interface UseNearbyAssetsOptions {
  location: AssetLocation | null
  categoryId?: string | null
  excludeAssetId?: string
  debounceMs?: number
}

interface NearbyQueryInput {
  latitude: number | null
  longitude: number | null
  categoryId: string | null
  excludeAssetId: string | null
}

function normalizeId(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function isValidPoint(
  latitude: number | null,
  longitude: number | null,
): boolean {
  return (
    getAssetLocationError({
      latitude: latitude ?? undefined,
      longitude: longitude ?? undefined,
    }) === null
  )
}

function toRequestParams(
  params: NearbyAssetsParams,
): Record<string, string | number> {
  const query: Record<string, string | number> = {
    latitude: params.latitude,
    longitude: params.longitude,
    categoryId: params.categoryId,
  }

  if (params.excludeAssetId) {
    query.excludeAssetId = params.excludeAssetId
  }

  return query
}

/**
 * Query keys for the Task 018 proximity check. Coordinates, category, and the
 * optional excluded asset are part of the key so a late response from an older
 * point can never replace the result for the current point (TDR-006).
 */
export const nearbyAssetsKeys = {
  all: ['assets', 'nearby'] as const,
  idle: () => [...nearbyAssetsKeys.all, 'idle'] as const,
  check: (params: NearbyAssetsParams) =>
    [
      ...nearbyAssetsKeys.all,
      params.latitude,
      params.longitude,
      params.categoryId,
      params.excludeAssetId ?? null,
    ] as const,
}

/**
 * Reads same-category, non-deleted assets within 10 metres of a point
 * (PRD-034, TASK-014). The edited asset is omitted through `excludeAssetId`.
 */
export async function fetchNearbyAssets(
  params: NearbyAssetsParams,
  signal?: AbortSignal,
): Promise<NearbyAssetItem[]> {
  const { data } = await apiClient.get<NearbyAssetsResponse>('/assets/nearby', {
    params: toRequestParams(params),
    signal,
  })

  return Array.isArray(data.items) ? data.items : []
}

/**
 * Debounced proximity check for a valid in-KSA point and a selected category
 * (How steps 4-5). It is disabled while either input is missing or invalid,
 * aborts superseded requests when possible, and keeps each parameter set in
 * its own cache entry so stale responses are ignored.
 */
export function useNearbyAssets({
  location,
  categoryId,
  excludeAssetId,
  debounceMs = NEARBY_DEBOUNCE_MS,
}: UseNearbyAssetsOptions) {
  const latitude = location?.lat ?? null
  const longitude = location?.lng ?? null
  const raw = useMemo<NearbyQueryInput>(
    () => ({
      latitude,
      longitude,
      categoryId: normalizeId(categoryId),
      excludeAssetId: normalizeId(excludeAssetId),
    }),
    [latitude, longitude, categoryId, excludeAssetId],
  )
  const debounced = useDebouncedValue(raw, debounceMs)
  const rawReady =
    raw.categoryId !== null && isValidPoint(raw.latitude, raw.longitude)
  const debouncedReady =
    debounced.categoryId !== null &&
    isValidPoint(debounced.latitude, debounced.longitude)
  const params: NearbyAssetsParams | null = debouncedReady
    ? {
        latitude: debounced.latitude as number,
        longitude: debounced.longitude as number,
        categoryId: debounced.categoryId as string,
        ...(debounced.excludeAssetId
          ? { excludeAssetId: debounced.excludeAssetId }
          : {}),
      }
    : null
  const isDebouncing =
    rawReady &&
    (raw.latitude !== debounced.latitude ||
      raw.longitude !== debounced.longitude ||
      raw.categoryId !== debounced.categoryId ||
      raw.excludeAssetId !== debounced.excludeAssetId)

  const query = useQuery({
    queryKey: params ? nearbyAssetsKeys.check(params) : nearbyAssetsKeys.idle(),
    queryFn: ({ signal }) => {
      if (!params) {
        throw new Error(
          'Nearby assets check requires a valid location and category.',
        )
      }

      return fetchNearbyAssets(params, signal)
    },
    enabled: params !== null,
    retry: false,
  })

  return { ...query, params, rawReady, isDebouncing }
}
