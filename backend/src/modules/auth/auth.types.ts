import type { Request } from 'express';

/**
 * The fields authentication needs from an account. The `users` entity
 * satisfies this shape structurally; auth never imports the entity directly so
 * the module boundary (ARCH-006) stays intact.
 */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  passwordHash: string;
  mustChangePassword: boolean;
}

/** The user shape returned by the auth endpoints (never includes credentials). */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: string;
  mustChangePassword: boolean;
}

/** Claims carried by the session JWT (TDR-014). */
export interface SessionTokenPayload {
  sub: string;
  role: string;
}

/** A request after `JwtAuthGuard` has attached the authenticated user. */
export interface AuthenticatedRequest extends Request {
  user?: SessionUser;
}
