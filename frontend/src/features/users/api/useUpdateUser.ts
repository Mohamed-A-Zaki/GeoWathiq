import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateUser } from './users.api'
import { usersKeys } from './users.keys'
import type { UpdateUserPayload } from '../types'

interface UpdateUserVariables extends UpdateUserPayload {
  id: string
}

/** Updates name, email, or role and refreshes the list (PRD-032). */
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
