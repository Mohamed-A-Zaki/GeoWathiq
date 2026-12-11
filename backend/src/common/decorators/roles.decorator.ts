import { SetMetadata } from '@nestjs/common';

/** Metadata key read by `RolesGuard`. */
export const ROLES_KEY = 'roles';

/** The two system roles as understood by the shared guards (PRD-001). */
export type SystemRole = 'system_admin' | 'viewer';

/**
 * Restricts a route (or controller) to the given roles. A signed-in user
 * without one of them is rejected with `NOT_AUTHORIZED` (PRD-007).
 */
export const Roles = (...roles: SystemRole[]) => SetMetadata(ROLES_KEY, roles);
