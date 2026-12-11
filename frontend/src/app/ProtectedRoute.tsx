import type { ReactNode } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation } from 'react-router'
import { isUnauthorizedError, useMe } from '@/features/auth'
import { useSessionStore } from '@/shared/stores/session.store'
import { Button } from '@/shared/ui/button'

interface ProtectedRouteProps {
  children: ReactNode
  /** Allows a must-change user to reach the forced-change route itself. */
  allowMustChangePassword?: boolean
}

/**
 * Waits for the boot query, sends anonymous visitors to `/login`, and confines
 * must-change users to `/change-password` (How step 5, PRD-007, PRD-035).
 * A non-401 boot failure keeps a still-valid session and offers a retry.
 */
export function ProtectedRoute({
  children,
  allowMustChangePassword = false,
}: ProtectedRouteProps) {
  const { t } = useTranslation('auth')
  const location = useLocation()
  const query = useMe()

  const status = useSessionStore((state) => state.status)
  const mustChangePassword = useSessionStore(
    (state) => state.user?.mustChangePassword ?? false,
  )

  if (status === 'loading') {
    if (query.isError && !isUnauthorizedError(query.error)) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
          <p
            role="alert"
            aria-live="polite"
            className="text-sm text-foreground"
          >
            {t('session.error')}
          </p>
          <Button
            type="button"
            onClick={() => query.refetch()}
            disabled={query.isFetching}
            aria-disabled={query.isFetching}
            aria-busy={query.isFetching}
          >
            {query.isFetching ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            <span>{t('session.retry')}</span>
          </Button>
        </div>
      )
    }

    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen items-center justify-center gap-2 text-muted-foreground"
      >
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        <span>{t('session.loading')}</span>
      </div>
    )
  }

  if (status === 'anonymous') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  if (!allowMustChangePassword && mustChangePassword) {
    return <Navigate to="/change-password" replace />
  }

  return <>{children}</>
}
