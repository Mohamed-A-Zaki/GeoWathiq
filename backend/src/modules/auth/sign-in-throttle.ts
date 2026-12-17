import { Injectable } from '@nestjs/common';

/** Approved default: 10 failed sign-ins per 15 minutes per key. */
export const SIGN_IN_MAX_FAILURES = 10;
export const SIGN_IN_FAILURE_WINDOW_MS = 15 * 60 * 1000;

/**
 * Lightweight in-memory failed sign-in counter keyed by
 * `(lower(username), client IP)` (PROJECT-TECHNICAL-SPEC section 4). Single
 * process local-trial behavior only; a production deployment would move this
 * to a shared store.
 */
@Injectable()
export class SignInThrottle {
  private readonly failures = new Map<string, number[]>();

  private key(usernameLower: string, clientIp: string): string {
    return `${usernameLower}\u0000${clientIp}`;
  }

  private recentFailures(key: string, nowMs: number): number[] {
    const cutoff = nowMs - SIGN_IN_FAILURE_WINDOW_MS;
    const recent = (this.failures.get(key) ?? []).filter(
      (timestamp) => timestamp > cutoff,
    );

    if (recent.length === 0) {
      this.failures.delete(key);
    } else {
      this.failures.set(key, recent);
    }

    return recent;
  }

  isBlocked(usernameLower: string, clientIp: string, now: Date): boolean {
    const key = this.key(usernameLower, clientIp);
    return (
      this.recentFailures(key, now.getTime()).length >= SIGN_IN_MAX_FAILURES
    );
  }

  recordFailure(usernameLower: string, clientIp: string, now: Date): void {
    const key = this.key(usernameLower, clientIp);
    const recent = this.recentFailures(key, now.getTime());
    recent.push(now.getTime());
    this.failures.set(key, recent);
  }

  clear(usernameLower: string, clientIp: string): void {
    this.failures.delete(this.key(usernameLower, clientIp));
  }

  reset(): void {
    this.failures.clear();
  }
}
