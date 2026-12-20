import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateUser } from './users.api'
import { usersKeys } from './users.keys'
import type { UpdateUserPayload } from '../types'

interface UpdateUserVariables extends UpdateUserPayload {
  id: string
}

/** Updates profile, role, or status and refreshes the accounts list. */
export function useUpdateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateUserVariables) =>
      updateUser(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: usersKeys.all })
    },
  })
}
