import type { SystemRole } from '../decorators/roles.decorator';

/** Session cookie name shared by the auth module and the global auth guard. */
export const SESSION_COOKIE_NAME = 'gw_session';

/** Injection token implemented by `AuthService` and consumed by `AuthGuard`. */
export const SESSION_AUTHENTICATOR = Symbol('SESSION_AUTHENTICATOR');

/** Current account state loaded from the database for an authenticated request. */
export interface AuthenticatedUser {
  id: string;
  name: string;
  username: string;
  role: SystemRole;
  status: 'active' | 'inactive';
}

/** Why a presented session token was rejected (for security logs only). */
export type SessionFailureReason =
  'invalid_token' | 'expired' | 'account_missing' | 'inactive_account';

/**
 * Result of authenticating a session cookie: the guard either receives the
 * current account (and an optional refreshed Set-Cookie header) or a reason.
 */
export type SessionAuthenticationResult =
  | {
      authenticated: true;
      user: AuthenticatedUser;
      setCookieHeader?: string;
    }
  | {
      authenticated: false;
      reason: SessionFailureReason;
    };

/**
 * Boundary between the common auth guard and the auth module (ARCH-011):
 * verifies the signed token, reloads the account, applies sliding refresh,
 * and reports the current DB role/status.
 */
export interface SessionAuthenticator {
  authenticate(token: string): Promise<SessionAuthenticationResult>;
}
