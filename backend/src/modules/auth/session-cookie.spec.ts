import {
  serializeClearedSessionCookie,
  serializeSessionCookie,
} from './session-cookie';

describe('session cookie serialization', () => {
  it('sets HttpOnly, SameSite=Lax, Path=/, and Max-Age without Secure by default', () => {
    expect(serializeSessionCookie('signed-token', 1800, false)).toBe(
      'gw_session=signed-token; Max-Age=1800; Path=/; HttpOnly; SameSite=Lax',
    );
  });

  it('adds Secure when COOKIE_SECURE is enabled', () => {
    expect(serializeSessionCookie('signed-token', 1800, true)).toBe(
      'gw_session=signed-token; Max-Age=1800; Path=/; HttpOnly; SameSite=Lax; Secure',
    );
  });

  it('clears the cookie with Max-Age=0 and matching attributes', () => {
    expect(serializeClearedSessionCookie(false)).toBe(
      'gw_session=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax',
    );
    expect(serializeClearedSessionCookie(true)).toBe(
      'gw_session=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax; Secure',
    );
  });
});
