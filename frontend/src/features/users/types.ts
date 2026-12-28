/** Account roles (PRD-001). The API owns the values; the UI mirrors them. */
export const USER_ROLES = ['system_admin', 'viewer'] as const

export type UserRole = (typeof USER_ROLES)[number]

/** Account status values (PRD-003). Inactive accounts cannot sign in. */
export const USER_STATUSES = ['active', 'inactive'] as const

export type UserStatus = (typeof USER_STATUSES)[number]

/** An account as returned by the users API; never includes credentials. */
export interface User {
  id: string
  name: string
  username: string
  role: UserRole
  status: UserStatus
  createdAt: string
  updatedAt: string
}

/** Sortable account columns (PRD-036, TDR-024-style API contract). */
export type UserSortField = 'name' | 'created_at'

export type UserSortOrder = 'asc' | 'desc'

/** Query parameters for one page of accounts (PRD-036). */
export interface UserListParams {
  search?: string
  createdFrom?: string
  createdTo?: string
  updatedFrom?: string
  updatedTo?: string
  role?: UserRole
  status?: UserStatus
  page?: number
  pageSize?: number
  sort?: UserSortField
  order?: UserSortOrder
}

/** Paging metadata returned with one page of accounts (TASK-009). */
export interface UserListMeta {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

/** One page of accounts (PRD-036). */
export interface UserListResult {
  items: User[]
  meta: UserListMeta
}

/** Account creation payload; status defaults to active on the server. */
export interface CreateUserPayload {
  name: string
  username: string
  password: string
  role: UserRole
}

/** Account edit payload; never carries a password (PRD-047). */
export interface UpdateUserPayload {
  name?: string
  username?: string
  role?: UserRole
  status?: UserStatus
}

/** Separate password reset payload (PRD-011, PRD-047). */
export interface ResetPasswordPayload {
  newPassword: string
}
