import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSessionStore } from '@/shared/stores/session.store'
import { fetchMe } from './auth.api'
import { authKeys } from './auth.keys'

/**
 * Boot query that restores the session from `/auth/me` (How step 3, PRD-010).
 * A 401 clears the store so the route guard sends the visitor to `/login`.
 */
export function useMe() {
  const setSession = useSessionStore((state) => state.setSession)
  const clearSession = useSessionStore((state) => state.clearSession)

  const query = useQuery({
    queryKey: authKeys.me,
    queryFn: fetchMe,
    retry: false,
    staleTime: Infinity,
  })

  const { data, isSuccess, isError } = query

  useEffect(() => {
    if (isSuccess && data) {
      setSession(data.user)
    } else if (isError) {
      clearSession()
    }
  }, [data, isError, isSuccess, clearSession, setSession])

  return query
}
