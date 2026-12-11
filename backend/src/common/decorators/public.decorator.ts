import { SetMetadata } from '@nestjs/common';

/** Metadata key read by `JwtAuthGuard` to skip the session check. */
export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marks a route (or controller) as reachable without a session cookie.
 * Only `/api/v1/health` and `POST /api/v1/auth/login` use it (ARCH-029).
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
