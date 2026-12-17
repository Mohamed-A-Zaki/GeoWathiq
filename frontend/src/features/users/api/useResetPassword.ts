import { useMutation, useQueryClient } from '@tanstack/react-query'
import { resetUserPassword } from './users.api'
import { usersKeys } from './users.keys'

interface ResetPasswordVariables {
  id: string
  newPassword: string
}

/** Resets an account password; the value is never echoed back (PRD-011). */
export function useResetPassword() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, newPassword }: ResetPasswordVariables) =>
      resetUserPassword(id, { newPassword }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: usersKeys.all })
    },
  })
}
