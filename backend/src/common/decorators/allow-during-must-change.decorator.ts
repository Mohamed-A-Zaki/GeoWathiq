import { SetMetadata } from '@nestjs/common';

/** Metadata key read by `MustChangePasswordGuard`. */
export const ALLOW_DURING_MUST_CHANGE_KEY = 'allowDuringMustChange';

/**
 * Exempts a route from the forced-change lockdown. Only the password change,
 * sign-out, and session lookup use it (PRD-035).
 */
export const AllowDuringMustChange = () =>
  SetMetadata(ALLOW_DURING_MUST_CHANGE_KEY, true);
