import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createUser } from './users.api'
import { usersKeys } from './users.keys'

/** Creates an account and refreshes every accounts list (PRD-002). */
export function useCreateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: usersKeys.all })
    },
  })
}
