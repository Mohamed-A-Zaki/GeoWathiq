import { apiClient } from '@/shared/lib/api/client'
import type {
  CreateUserPayload,
  ResetPasswordPayload,
  UpdateUserPayload,
  User,
} from '../types'

interface UsersResponse {
  users: User[]
}

interface UserResponse {
  user: User
}

/** Admin-only account list (PRD-002). */
export async function fetchUsers(): Promise<User[]> {
  const { data } = await apiClient.get<UsersResponse>('/users')

  return data.users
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
