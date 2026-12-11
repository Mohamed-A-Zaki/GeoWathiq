import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSessionStore } from '@/shared/stores/session.store'
import { login } from './auth.api'
import { authKeys } from './auth.keys'

/** Signs in and stores the returned user in the session store (How step 3). */
export function useLogin() {
  const queryClient = useQueryClient()
  const setSession = useSessionStore((state) => state.setSession)

  return useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      setSession(data.user)
      queryClient.setQueryData(authKeys.me, data)
    },
  })
}
