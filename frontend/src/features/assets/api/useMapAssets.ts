import { useQuery } from '@tanstack/react-query'
import { fetchMapAssets } from './assets.api'
import { assetsKeys } from './assets.keys'
import type { AssetFilterParams } from '../types'

/** Marker points matching the shared filters for the map (PRD-024, PRD-026). */
export function useMapAssets(params: AssetFilterParams = {}) {
  return useQuery({
    queryKey: assetsKeys.map(params),
    queryFn: () => fetchMapAssets(params),
  })
}
