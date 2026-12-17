import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSessionStore } from '@/shared/stores/session.store'
import { signOut } from './auth.api'

/**
 * Ends the session, clears cached private queries, and resets auth state
 * (How step 5, PRD-010). The caller redirects to `/login` on success.
 */
export function useSignOut() {
  const queryClient = useQueryClient()
  const clearSession = useSessionStore((state) => state.clearSession)

  return useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      clearSession()
      queryClient.clear()
    },
  })
}
