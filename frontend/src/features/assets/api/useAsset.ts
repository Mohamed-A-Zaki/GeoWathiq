import { useQuery } from '@tanstack/react-query'
import { fetchAsset } from './assets.api'
import { assetsKeys } from './assets.keys'

/** A single asset for the edit form and details views (TDR-006). */
export function useAsset(id: string) {
  return useQuery({
    queryKey: assetsKeys.detail(id),
    queryFn: () => fetchAsset(id),
  })
}
