/** Account roles (PRD-001). The API owns the values; the UI mirrors them. */
export type UserRole = 'system_admin' | 'viewer'

/** An account as returned by the users API; never includes credentials. */
export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  createdAt: string
  updatedAt: string
}

/** Sortable account columns (PRD-036). */
export type UserSortField = 'name' | 'createdAt'

export type UserSortOrder = 'asc' | 'desc'

/** Query parameters for one page of accounts (PRD-036). */
export interface UserListParams {
  page?: number
  pageSize?: number
  sort?: UserSortField
  order?: UserSortOrder
}

/** One page of accounts (PRD-036). */
export interface UserListResult {
  items: User[]
  total: number
  page: number
  pageSize: number
}

export interface CreateUserPayload {
  name: string
  email: string
  role: UserRole
  password: string
}

export interface UpdateUserPayload {
  name: string
  email: string
  role: UserRole
}

export interface ResetPasswordPayload {
  password: string
}

export const USER_ROLES: readonly UserRole[] = ['system_admin', 'viewer']

/** Localized role label key in the `common` namespace (PRD-001). */
export function roleLabelKey(
  role: UserRole,
): 'roles.systemAdmin' | 'roles.viewer' {
  return role === 'system_admin' ? 'roles.systemAdmin' : 'roles.viewer'
}
