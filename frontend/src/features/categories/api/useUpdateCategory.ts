import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateCategory } from './categories.api'
import { invalidateCategoryViews } from './categories.invalidation'
import type { UpdateCategoryPayload } from '../types'

interface UpdateCategoryVariables extends UpdateCategoryPayload {
  id: string
}

/**
 * Renames a category or edits its description and refreshes categories,
 * assets that embed the name, and the dashboard (PRD-016).
 */
export function useUpdateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateCategoryVariables) =>
      updateCategory(id, payload),
    onSuccess: () => {
      invalidateCategoryViews(queryClient)
    },
  })
}
