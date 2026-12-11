import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSessionStore } from '@/shared/stores/session.store'
import { changePassword } from './auth.api'
import { authKeys } from './auth.keys'

/**
 * Applies a self-service password change and refreshes the session so the
 * forced-change flag clears without a new sign-in (How step 3, PRD-035).
 */
export function useChangePassword() {
  const queryClient = useQueryClient()
  const setSession = useSessionStore((state) => state.setSession)

  return useMutation({
    mutationFn: changePassword,
    onSuccess: (data) => {
      setSession(data.user)
      queryClient.setQueryData(authKeys.me, data)
    },
  })
}
