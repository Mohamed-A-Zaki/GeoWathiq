import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteCategory } from './categories.api'
import { categoriesKeys } from './categories.keys'

/** Deletes a category with no assets and refreshes the list (PRD-019). */
export function useDeleteCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: categoriesKeys.all })
    },
  })
}
