import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSessionStore } from '@/shared/stores/session.store'
import { logout } from './auth.api'
import { authKeys } from './auth.keys'

/** Ends the session and drops cached server data (How step 3, PRD-010). */
export function useLogout() {
  const queryClient = useQueryClient()
  const clearSession = useSessionStore((state) => state.clearSession)

  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      clearSession()
      queryClient.removeQueries({ queryKey: authKeys.all })
    },
  })
}
