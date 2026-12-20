import { SESSION_COOKIE_NAME } from '../../common/guards/session-authenticator';

function serializeCookie(
  value: string,
  maxAgeSeconds: number,
  secure: boolean,
): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${value}`,
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
  ];

  if (secure) {
    parts.push('Secure');
  }

  return parts.join('; ');
}

/** Serializes the HttpOnly session cookie for the current expiry window (ARCH-037). */
export function serializeSessionCookie(
  token: string,
  maxAgeSeconds: number,
  secure: boolean,
): string {
  return serializeCookie(token, maxAgeSeconds, secure);
}

/** Serializes the sign-out cookie that immediately expires the session cookie. */
export function serializeClearedSessionCookie(secure: boolean): string {
  return serializeCookie('', 0, secure);
}
