import { useQuery } from '@tanstack/react-query'
import { fetchAssets } from './assets.api'
import { assetsKeys } from './assets.keys'
import type { AssetListParams } from '../types'

/** One page of assets for the list screen (TDR-006, ARCH-032). */
export function useAssets(params: AssetListParams = {}) {
  return useQuery({
    queryKey: assetsKeys.list(params),
    queryFn: () => fetchAssets(params),
  })
}
