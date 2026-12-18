import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteCategory } from './categories.api'
import { invalidateCategoryViews } from './categories.invalidation'

/**
 * Deletes a category with no assets and refreshes every affected view. The
 * server refuses with `CATEGORY_IN_USE` while assets, including soft-deleted
 * assets, still reference the category (PRD-019).
 */
export function useDeleteCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: () => {
      invalidateCategoryViews(queryClient)
    },
  })
}
