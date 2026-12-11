import { apiClient } from '@/shared/lib/api/client'
import type { AuthResponse, LoginCredentials } from '../types'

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
