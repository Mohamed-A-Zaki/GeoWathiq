import { useMutation, useQueryClient } from '@tanstack/react-query'
import { resetUserPassword } from './users.api'
import { usersKeys } from './users.keys'

interface ResetPasswordVariables {
  id: string
  password: string
}

/** Resets an account password; the value is never echoed back (PRD-011). */
export function useResetPassword() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, password }: ResetPasswordVariables) =>
      resetUserPassword(id, { password }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: usersKeys.all })
    },
  })
}
