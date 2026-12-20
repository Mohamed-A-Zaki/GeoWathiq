import type { ReactNode } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Navigate, Outlet, useLocation } from 'react-router'
import { isUnauthorizedError, useMe } from '@/features/auth'
import { useSessionStore } from '@/shared/stores/session.store'
import { Button } from '@/shared/ui/button'

interface RequireAuthProps {
  children?: ReactNode
}

/**
 * Protected-route guard (ARCH-031, PRD-007, PRD-010). While the boot session
 * query resolves it shows a loading state; a 401 clears the session and sends
 * the visitor to `/login`; any other boot failure keeps the session and offers
 * a retry.
 */
export function RequireAuth({ children }: RequireAuthProps) {
  const { t } = useTranslation('auth')
  const location = useLocation()
  const query = useMe()
  const status = useSessionStore((state) => state.status)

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

  return <>{children ?? <Outlet />}</>
}
