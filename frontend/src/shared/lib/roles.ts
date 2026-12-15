/** The signed-in role that sees the admin-only areas (PRD-001, PRD-008). */
export const SYSTEM_ADMIN_ROLE = 'system_admin'

export function isSystemAdmin(role: string | undefined): boolean {
  return role === SYSTEM_ADMIN_ROLE
}

/** Localized role label key in the `common` namespace (PRD-001). */
export function roleLabelKey(
  role: string | undefined,
): 'roles.systemAdmin' | 'roles.viewer' {
  return isSystemAdmin(role) ? 'roles.systemAdmin' : 'roles.viewer'
}
