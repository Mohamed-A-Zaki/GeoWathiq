import { apiClient } from '@/shared/lib/api/client'
import type {
  CreateUserPayload,
  ResetPasswordPayload,
  UpdateUserPayload,
  User,
  UserListParams,
  UserListResult,
} from '../types'

// The service fixes the page size and rejects it as a query parameter.
function toListQuery(params: UserListParams) {
  const query = { ...params }
  delete query.pageSize
  return query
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
