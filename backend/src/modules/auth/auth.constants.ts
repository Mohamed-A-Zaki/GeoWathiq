/** Name of the HTTP-only session cookie (TDR-009, TDR-014). */
export const SESSION_COOKIE_NAME = 'gw_session';

/** Session cookie lifetime: 400 days, so the session persists until sign-out (PRD-010). */
export const SESSION_MAX_AGE_MS = 400 * 24 * 60 * 60 * 1000;
