import { SetMetadata } from '@nestjs/common';

/** Metadata key read by `AuthGuard` to skip the session check. */
export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marks a route (or controller) as reachable without a session cookie.
 * `GET /api/v1/health`, `POST /api/v1/auth/sign-in`, and
 * `POST /api/v1/auth/sign-out` use it (ARCH-029); sign-out stays reachable so
 * an expired cookie can be cleared harmlessly.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
