import { apiClient } from '@/shared/lib/api/client'
import { ApiError } from '@/shared/types/api'
import type { AuthUser, SignInCredentials, SignInResponse } from '../types'

/**
 * Boot query: restore the signed-in user from the session cookie. The v2
 * endpoint returns the user fields directly (no `{ user }` wrapper).
 */
export async function fetchMe(): Promise<AuthUser> {
  const { data } = await apiClient.get<AuthUser>('/auth/me')

  return data
}

/**
 * Signs in with username and password. Any 401 is normalized to the single
 * generic `INVALID_CREDENTIALS` code so callers never reveal which part was
 * wrong (PRD-006, PRD-046).
 */
export async function signIn(
  credentials: SignInCredentials,
): Promise<SignInResponse> {
  try {
    const { data } = await apiClient.post<SignInResponse>(
      '/auth/sign-in',
      credentials,
    )

    return data
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      throw new ApiError(
        'INVALID_CREDENTIALS',
        'Invalid username or password',
        undefined,
        401,
      )
    }

    throw error
  }
}

/** Ends the server session and clears the HttpOnly session cookie. */
export async function signOut(): Promise<void> {
  await apiClient.post('/auth/sign-out')
}
