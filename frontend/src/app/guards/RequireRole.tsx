import type { ReactNode } from 'react'
import { Outlet } from 'react-router'
import type { SystemRole } from '@/shared/lib/roles'
import { useSessionStore } from '@/shared/stores/session.store'
import { NotAuthorizedPage } from './NotAuthorizedPage'

interface RequireRoleProps {
  /**
   * Roles allowed to render the route. Omitted or empty allows every
   * authenticated role (TASK-007 route manifest contract).
   */
  allowedRoles?: readonly SystemRole[]
  children?: ReactNode
}

/**
 * Role metadata guard (PRD-001, PRD-007, ARCH-031). A signed-in user whose
 * role is not allowed sees the localized not-authorized view and stays signed
 * in; the server remains the security boundary.
 */
export function RequireRole({ allowedRoles, children }: RequireRoleProps) {
  const role = useSessionStore((state) => state.user?.role)
  const allowsEveryRole = !allowedRoles || allowedRoles.length === 0
  const isAllowed =
    allowsEveryRole || (role !== undefined && allowedRoles.includes(role))

  if (!isAllowed) {
    return <NotAuthorizedPage />
  }

  return <>{children ?? <Outlet />}</>
}
