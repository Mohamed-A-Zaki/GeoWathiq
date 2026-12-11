import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteAsset } from './assets.api'
import { invalidateAssetViews } from './assets.invalidation'

/** Deletes an asset and refreshes every asset view and the dashboard (PRD-018). */
export function useDeleteAsset() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteAsset,
    onSuccess: () => {
      invalidateAssetViews(queryClient)
    },
  })
}
