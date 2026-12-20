import {
  SIGN_IN_FAILURE_WINDOW_MS,
  SIGN_IN_MAX_FAILURES,
  SignInThrottle,
} from './sign-in-throttle';

const BASE = new Date('2026-12-17T08:00:00.000Z');

function at(offsetSeconds: number): Date {
  return new Date(BASE.getTime() + offsetSeconds * 1000);
}

function recordFailures(
  throttle: SignInThrottle,
  count: number,
  usernameLower: string,
  clientIp: string,
  when: Date,
): void {
  for (let index = 0; index < count; index += 1) {
    throttle.recordFailure(usernameLower, clientIp, when);
  }
}

describe('SignInThrottle', () => {
  it('uses the approved 10 failures per 15 minutes limit', () => {
    expect(SIGN_IN_MAX_FAILURES).toBe(10);
    expect(SIGN_IN_FAILURE_WINDOW_MS).toBe(15 * 60 * 1000);
  });

  it('blocks after 10 failures for the same lower(username) and client IP', () => {
    const throttle = new SignInThrottle();

    for (let attempt = 0; attempt < 9; attempt += 1) {
      expect(throttle.isBlocked('admin.user', '10.0.0.1', at(attempt))).toBe(
        false,
      );
      throttle.recordFailure('admin.user', '10.0.0.1', at(attempt));
    }
    expect(throttle.isBlocked('admin.user', '10.0.0.1', at(9))).toBe(false);

    throttle.recordFailure('admin.user', '10.0.0.1', at(9));
    expect(throttle.isBlocked('admin.user', '10.0.0.1', at(10))).toBe(true);
  });

  it('isolates counters by username and by client IP', () => {
    const throttle = new SignInThrottle();
    recordFailures(throttle, 10, 'admin.user', '10.0.0.1', at(0));

    expect(throttle.isBlocked('admin.user', '10.0.0.1', at(1))).toBe(true);
    expect(throttle.isBlocked('viewer.one', '10.0.0.1', at(1))).toBe(false);
    expect(throttle.isBlocked('admin.user', '10.0.0.2', at(1))).toBe(false);
  });

  it('clears the counter for a successful sign-in', () => {
    const throttle = new SignInThrottle();
    recordFailures(throttle, 10, 'admin.user', '10.0.0.1', at(0));

    throttle.clear('admin.user', '10.0.0.1');
    expect(throttle.isBlocked('admin.user', '10.0.0.1', at(1))).toBe(false);
  });

  it('drops failures older than the 15-minute window', () => {
    const throttle = new SignInThrottle();
    recordFailures(throttle, 6, 'admin.user', '10.0.0.1', at(0));
    recordFailures(throttle, 4, 'admin.user', '10.0.0.1', at(600));

    expect(throttle.isBlocked('admin.user', '10.0.0.1', at(899))).toBe(true);
    expect(throttle.isBlocked('admin.user', '10.0.0.1', at(901))).toBe(false);
  });

  it('resets every counter', () => {
    const throttle = new SignInThrottle();
    recordFailures(throttle, 10, 'admin.user', '10.0.0.1', at(0));

    throttle.reset();
    expect(throttle.isBlocked('admin.user', '10.0.0.1', at(1))).toBe(false);
  });
});
