import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation } from 'react-router'
import { useMe } from '@/features/auth'
import { useSessionStore } from '@/shared/stores/session.store'

interface ProtectedRouteProps {
  children: ReactNode
  /** Allows a must-change user to reach the forced-change route itself. */
  allowMustChangePassword?: boolean
}

/**
 * Waits for the boot query, sends anonymous visitors to `/login`, and confines
 * must-change users to `/change-password` (How step 5, PRD-007, PRD-035).
 */
export function ProtectedRoute({
  children,
  allowMustChangePassword = false,
}: ProtectedRouteProps) {
  const { t } = useTranslation('auth')
  const location = useLocation()
  useMe()

  const status = useSessionStore((state) => state.status)
  const mustChangePassword = useSessionStore(
    (state) => state.user?.mustChangePassword ?? false,
  )

  if (status === 'loading') {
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
