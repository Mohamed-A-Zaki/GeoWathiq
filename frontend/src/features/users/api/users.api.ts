import { apiClient } from '@/shared/lib/api/client'
import type {
  CreateUserPayload,
  ResetPasswordPayload,
  UpdateUserPayload,
  User,
  UserListParams,
  UserListResult,
} from '../types'

/**
 * Builds the backend query for one page of accounts. The API fixes the page
 * size at 10 and rejects unknown query fields, so only page, sort, and order
 * are sent (TASK-009 list contract).
 */
function toListQuery(params: UserListParams): {
  page?: number
  sort?: UserListParams['sort']
  order?: UserListParams['order']
} {
  return {
    ...(params.page !== undefined ? { page: params.page } : {}),
    ...(params.sort !== undefined ? { sort: params.sort } : {}),
    ...(params.order !== undefined ? { order: params.order } : {}),
  }
}

/** One page of accounts for the admin accounts screen (PRD-002, PRD-036). */
export async function fetchUsers(
  params: UserListParams = {},
): Promise<UserListResult> {
  const { data } = await apiClient.get<UserListResult>('/users', {
    params: toListQuery(params),
  })

  return data
}

/** Creates an account with an initial password; status defaults to active. */
export async function createUser(payload: CreateUserPayload): Promise<User> {
  const { data } = await apiClient.post<User>('/users', payload)

  return data
}

/** Updates profile, role, or status; never sends a password (PRD-047). */
export async function updateUser(
  id: string,
  payload: UpdateUserPayload,
): Promise<User> {
  const { data } = await apiClient.patch<User>(`/users/${id}`, payload)

  return data
}

/** Resets an account password through its own endpoint (PRD-011). */
export async function resetUserPassword(
  id: string,
  payload: ResetPasswordPayload,
): Promise<void> {
  await apiClient.post(`/users/${id}/reset-password`, payload)
}
