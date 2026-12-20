import type { SessionUser } from '@/shared/stores/session.store'

/** The account shape returned by the v2 auth endpoints (`GET /auth/me`). */
export type AuthUser = SessionUser

export interface SignInCredentials {
  username: string
  password: string
}

/** The `POST /auth/sign-in` response wraps the authenticated user. */
export interface SignInResponse {
  user: AuthUser
}
