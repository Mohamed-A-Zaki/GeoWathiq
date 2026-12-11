import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createAsset } from './assets.api'
import { invalidateAssetViews } from './assets.invalidation'

/** Creates an asset and refreshes every asset view and the dashboard (PRD-013). */
export function useCreateAsset() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createAsset,
    onSuccess: () => {
      invalidateAssetViews(queryClient)
    },
  })
}
