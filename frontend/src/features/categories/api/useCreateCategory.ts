import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createCategory } from './categories.api'
import { invalidateCategoryViews } from './categories.invalidation'
import type { CreateCategoryPayload } from '../types'

/** Creates a category and refreshes every affected view (PRD-015, PRD-016). */
export function useCreateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateCategoryPayload) => createCategory(payload),
    onSuccess: () => {
      invalidateCategoryViews(queryClient)
    },
  })
}
