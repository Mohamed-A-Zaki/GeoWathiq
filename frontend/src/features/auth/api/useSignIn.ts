import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSessionStore } from '@/shared/stores/session.store'
import { signIn } from './auth.api'
import { authKeys } from './auth.keys'

/**
 * Signs in and stores the returned user in the session store (How steps 1, 2).
 * The session query (`GET /auth/me`) is dropped so the authenticated shell
 * reloads the authoritative `me` record once it mounts.
 */
export function useSignIn() {
  const queryClient = useQueryClient()
  const setSession = useSessionStore((state) => state.setSession)

  return useMutation({
    mutationFn: signIn,
    onSuccess: ({ user }) => {
      setSession(user)
      queryClient.removeQueries({ queryKey: authKeys.me })
    },
  })
}
