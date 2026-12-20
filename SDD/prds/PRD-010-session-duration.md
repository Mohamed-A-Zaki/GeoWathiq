# PRD-010: Session duration and expiry

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; it replaces the archived v1 session-until-logout decision)
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-003](PRD-003-account-management.md), [PRD-006](PRD-006-username-and-authentication.md), [PRD-007](PRD-007-unauthorized-access-handling.md)

## Context
GeoWathiq requires authenticated access, and some users work on shared or field devices. The business owner rejected a session that never expires. The exact lifetime and idle timeout are technical values, but the business rules about expiry and permission changes must be fixed.

## Options offered and your choice
**Question (BQ-007):** How long does a signed-in session last?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | 30 minutes of inactivity, with manual sign-out | ✅ | |
| B | 8 hours or manual sign-out (work-day session) | | |
| C | Until the user signs out manually (no automatic expiry) | | |
| D | Not decided yet | | |
| E | Other: sessions must expire; exact lifetime and idle timeout deferred to Engineering Planning | | ✅ |

**Outcome:** Approved: the owner rejected option C and approved the principle that sessions must expire. The exact lifetime and idle timeout are deferred to Engineering Planning (TQ-004). See [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md).

## Decision
A signed-in session must have a finite lifetime and an idle timeout. It must not remain active indefinitely. The exact duration values, renewal behavior, and session storage mechanism are Engineering Planning decisions and must be recorded as technical decisions before implementation.

Manual sign-out is always available and immediately ends the session.

When an account is disabled or its role changes, the new authorization state must be applied on the next protected request, even if the session has not reached its expiry time (see [PRD-003](PRD-003-account-management.md) and [PRD-007](PRD-007-unauthorized-access-handling.md)).

## Consequences
- A session cannot be kept alive forever by inactivity.
- The implementation must define both an absolute lifetime and an idle timeout.
- Disabling an account or changing its role does not wait for the session to expire.
- A signed-out or expired session cannot access protected pages.
- The technical values are pending Engineering Planning; the business rule is approved now.

## Acceptance criteria
- **Given** a signed-in user, **When** the configured session lifetime or idle timeout is reached, **Then** the session ends and protected pages require sign-in again.
- **Given** a signed-in user, **When** they choose sign out, **Then** the session ends immediately and protected pages require sign-in again.
- **Given** a signed-in user whose account is disabled, **When** they make their next protected request, **Then** the backend denies access and requires sign-in.
- **Given** a signed-in user whose role changed, **When** they make their next protected request, **Then** the backend applies the new role.
- **Given** an expired or signed-out session, **When** the user attempts a protected request, **Then** the backend rejects it.
- **Given** the documented session configuration, **When** implementation is reviewed, **Then** both an absolute lifetime and an idle timeout are defined.
