# PRD-010: Session persistence until logout

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-006](PRD-006-login-identifier-and-authentication.md), [PRD-007](PRD-007-unauthorized-access-handling.md)

## Context
GeoWathiq requires authenticated access. The session duration policy affects usability and security. The team must define when a signed-in user is required to sign in again.

## Options offered and your choice
**Question:** How long does a login session last?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Session expires after 30 minutes of inactivity, with manual sign-out available | Yes |  |
| B | Session expires after 8 hours or on sign-out (work-day session) |  |  |
| C | Session remains until the user signs out manually (no automatic expiry) |  | Yes |
| D | Not decided yet |  |  |

**Outcome:** Approved: option C chosen.

## Decision
A signed-in session remains active until the user signs out manually. The system does not automatically expire an active session due to inactivity or elapsed time (unless the account is deleted per [PRD-032](PRD-032-account-deletion-creator-protection.md)).

## Consequences
- Users on shared devices must rely on manual sign-out to protect access.
- Technical implementation must use secure session handling (the user specified HTTP-only cookie authentication as a technical decision to be captured in TDRs).
- If the account is deleted, its existing session must no longer grant access.

## Acceptance criteria
- **Given** a signed-in user, **When** they close the browser and return later without signing out, **Then** they remain signed in (session still active).
- **Given** a signed-in user, **When** they choose sign out, **Then** the session ends and protected pages require sign-in again.
- **Given** a signed-in user whose account is deleted, **When** they next attempt an authenticated action, **Then** the system denies access and requires sign-in.
- **Given** a signed-in user, **When** they remain inactive for an extended period and have not signed out, **Then** the session remains active.
