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
