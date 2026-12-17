/** The two authenticated roles in GeoWathiq (PRD-001). */
export type SystemRole = 'system_admin' | 'viewer'

/** The signed-in role that sees the admin-only areas (PRD-001, PRD-008). */
export const SYSTEM_ADMIN_ROLE: SystemRole = 'system_admin'

/** The read-only role. */
export const VIEWER_ROLE: SystemRole = 'viewer'

export function isSystemAdmin(role: string | undefined): boolean {
  return role === SYSTEM_ADMIN_ROLE
}

/** Localized role label key in the `common` namespace (PRD-001). */
export function roleLabelKey(
  role: string | undefined,
): 'roles.systemAdmin' | 'roles.viewer' {
  return isSystemAdmin(role) ? 'roles.systemAdmin' : 'roles.viewer'
}
