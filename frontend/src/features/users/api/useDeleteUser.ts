import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteUser } from './users.api'
import { usersKeys } from './users.keys'

/** Hard-deletes an eligible account and refreshes the list (PRD-032). */
export function useDeleteUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: usersKeys.all })
    },
  })
}
