import type { SessionUser } from '@/shared/stores/session.store'

/** The account shape returned by the auth endpoints (duplicated from the API). */
export type AuthUser = SessionUser

export interface LoginCredentials {
  email: string
  password: string
}

export interface AuthResponse {
  user: AuthUser
}

/** Body for `PATCH /auth/password` (no current password; the session identifies the account). */
export interface ChangePasswordPayload {
  newPassword: string
  confirmPassword: string
}
