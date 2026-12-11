import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createCategory } from './categories.api'
import { categoriesKeys } from './categories.keys'

/** Creates a category and refreshes the list (PRD-015, PRD-016). */
export function useCreateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createCategory,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: categoriesKeys.all })
    },
  })
}
