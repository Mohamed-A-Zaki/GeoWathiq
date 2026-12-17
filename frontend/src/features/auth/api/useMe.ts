import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSessionStore } from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import { fetchMe } from './auth.api'
import { authKeys } from './auth.keys'

/**
 * True only for the auth-specific 401 that means "no valid session".
 * Any other failure (500, network) must keep a still-valid session alive
 * (PRD-010).
 */
export function isUnauthorizedError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 401 || error.code === 'UNAUTHORIZED')
  )
}

/**
 * Boot query that restores the session from `GET /auth/me` using the
 * `['auth', 'me']` key (How step 1, PRD-010). A 401 clears the store so the
 * route guard sends the visitor to `/login`; other errors leave the store
 * untouched for the guard to retry.
 */
export function useMe() {
  const setSession = useSessionStore((state) => state.setSession)
  const clearSession = useSessionStore((state) => state.clearSession)

  const query = useQuery({
    queryKey: authKeys.me,
    queryFn: fetchMe,
    staleTime: Infinity,
  })

  const { data, isSuccess, isError, error } = query

  useEffect(() => {
    if (isSuccess && data) {
      setSession(data)
    } else if (isError && isUnauthorizedError(error)) {
      clearSession()
    }
  }, [data, error, isError, isSuccess, clearSession, setSession])

  return query
}
