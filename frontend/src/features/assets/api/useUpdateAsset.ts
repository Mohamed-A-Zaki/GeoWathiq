import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateAsset } from './assets.api'
import { invalidateAssetViews } from './assets.invalidation'
import type { UpdateAssetPayload } from '../types'

interface UpdateAssetVariables extends UpdateAssetPayload {
  id: string
}

/** Updates an asset and refreshes every asset view and the dashboard (PRD-013). */
export function useUpdateAsset() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateAssetVariables) =>
      updateAsset(id, payload),
    onSuccess: () => {
      invalidateAssetViews(queryClient)
    },
  })
}
