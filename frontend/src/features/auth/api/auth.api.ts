import { apiClient } from '@/shared/lib/api/client'
import type {
  AuthResponse,
  ChangePasswordPayload,
  LoginCredentials,
} from '../types'

/** Boot query: restore the signed-in user from the session cookie. */
export async function fetchMe(): Promise<AuthResponse> {
  const { data } = await apiClient.get<AuthResponse>('/auth/me')

  return data
}

export async function login(
  credentials: LoginCredentials,
): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>(
    '/auth/login',
    credentials,
  )

  return data
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout')
}

/** Applies a self-service password change for the signed-in user (PRD-035). */
export async function changePassword(
  payload: ChangePasswordPayload,
): Promise<AuthResponse> {
  const { data } = await apiClient.patch<AuthResponse>(
    '/auth/password',
    payload,
  )

  return data
}
