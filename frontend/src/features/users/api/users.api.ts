import { apiClient } from '@/shared/lib/api/client'
import type {
  CreateUserPayload,
  ResetPasswordPayload,
  UpdateUserPayload,
  User,
  UserListParams,
  UserListResult,
} from '../types'

interface UserResponse {
  user: User
}

/** One page of accounts for the admin users screen (PRD-002, PRD-036). */
export async function fetchUsers(
  params: UserListParams = {},
): Promise<UserListResult> {
  const { data } = await apiClient.get<UserListResult>('/users', { params })

  return data
}

export async function createUser(payload: CreateUserPayload): Promise<User> {
  const { data } = await apiClient.post<UserResponse>('/users', payload)

  return data.user
}

export async function updateUser(
  id: string,
  payload: UpdateUserPayload,
): Promise<User> {
  const { data } = await apiClient.patch<UserResponse>(`/users/${id}`, payload)

  return data.user
}

export async function resetUserPassword(
  id: string,
  payload: ResetPasswordPayload,
): Promise<User> {
  const { data } = await apiClient.patch<UserResponse>(
    `/users/${id}/password`,
    payload,
  )

  return data.user
}

export async function deleteUser(id: string): Promise<void> {
  await apiClient.delete(`/users/${id}`)
}
