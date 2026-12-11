import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateCategory } from './categories.api'
import { categoriesKeys } from './categories.keys'
import type { UpdateCategoryPayload } from '../types'

interface UpdateCategoryVariables extends UpdateCategoryPayload {
  id: string
}

/** Renames a category or edits its description and refreshes the list. */
export function useUpdateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateCategoryVariables) =>
      updateCategory(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: categoriesKeys.all })
    },
  })
}
