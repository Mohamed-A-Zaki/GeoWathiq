import { useQuery } from '@tanstack/react-query'
import { fetchNearbyAssets } from './assets.api'
import { assetsKeys } from './assets.keys'
import type { NearbyAssetParams } from '../types'

/**
 * Existing assets within 50 metres of the coordinates (PRD-034). Each
 * coordinate pair has its own cache key, so a late response for older
 * coordinates never replaces the latest result; call sites debounce the
 * coordinates before passing them here.
 */
export function useNearbyAssets(params: NearbyAssetParams) {
  return useQuery({
    queryKey: assetsKeys.nearby(params),
    queryFn: () => fetchNearbyAssets(params),
  })
}
