# TDR-014: Stateless JWT in an HTTP-only cookie with a user-existence check

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-006](../prds/PRD-006-login-identifier-and-authentication.md), [PRD-010](../prds/PRD-010-session-persistence-until-logout.md), [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md), [TDR-009](TDR-009-http-only-cookie-auth.md)

## Context
The user chose HTTP-only cookie authentication and a stateless JWT cookie. [PRD-010](../prds/PRD-010-session-persistence-until-logout.md) requires the session to remain active until the user signs out manually (no automatic expiry). [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) requires that a deleted account can no longer access the system, including an already-signed-in session. A purely stateless JWT cannot be revoked at deletion without some server-side check.

## Options offered and your choice
**Q1. With HTTP-only cookie auth, where is the session state kept?**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Server-side sessions in Postgres | Yes |  |
| B | Stateless JWT cookie |  | Yes |
| C | Server-side sessions in Redis |  |  |
| D | Not decided yet |  |  |

**Q2. How do we reconcile [PRD-010](../prds/PRD-010-session-persistence-until-logout.md)/[PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) with a stateless JWT?**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | JWT + user-existence check on each request | Yes | Yes |
| B | Fully stateless JWT with finite lifetime (would change [PRD-010](../prds/PRD-010-session-persistence-until-logout.md)) |  |  |
| C | JWT + server-side revocation list |  |  |
| D | Not decided yet |  |  |

**Outcome:** Approved: Q1 option B (Stateless JWT cookie) and Q2 option A (user-existence check).

## Decision
On successful sign-in the backend issues a signed JWT placed in the HTTP-only cookie (see [TDR-009](TDR-009-http-only-cookie-auth.md)). The JWT carries the user identity and role and has no fixed inactivity/time expiry so the session persists until manual sign-out ([PRD-010](../prds/PRD-010-session-persistence-until-logout.md)).

On every authenticated request the backend validates the JWT signature and also verifies that the referenced user account still exists (and is allowed). If the account has been deleted ([PRD-032](../prds/PRD-032-account-deletion-creator-protection.md)), the request is denied and treated as unauthenticated. Signing out clears the cookie. Password reset does not require token revocation in this version because admins control credentials.

The signing algorithm, secret, and cookie attributes are configuration (not recorded as a product rule).

## Options considered
### Option A: JWT + user-existence check on each request (chosen)
- Pros: satisfies [PRD-010](../prds/PRD-010-session-persistence-until-logout.md) (no forced expiry) and [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) (deleted accounts blocked immediately); keeps no session table.
- Cons: each request performs a small user lookup; not fully stateless in effect.
### Option B: Fully stateless JWT with finite lifetime
- Pros: no per-request user lookup for revocation.
- Cons: conflicts with [PRD-010](../prds/PRD-010-session-persistence-until-logout.md) (would force re-login) and cannot revoke a deleted account before expiry.
- Why not: contradicts [PRD-010](../prds/PRD-010-session-persistence-until-logout.md) and [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md).
### Option C: JWT + server-side revocation list
- Pros: immediate revocation.
- Cons: adds state and maintenance of a revoke list.
- Why not: a simple existence check is enough for the delete case.
### Option D: Server-side sessions in Postgres
- Pros: natural revocation and expiry control.
- Cons: adds a session store the user did not choose.
- Why not: the user chose stateless JWT.

## Consequences
- Positive: long-lived sign-in without auto-expiry, while deleted users are blocked immediately.
- Negative / trade-offs we accept: a per-request user existence lookup; cannot revoke a token early except by deletion/sign-out.
- Follow-ups: the existence check and auth guard are implemented in the backend auth module.

## Verification
A signed-in user remains signed in after closing/reopening the browser without signing out ([PRD-010](../prds/PRD-010-session-persistence-until-logout.md)). After an admin deletes the account, the next request with that cookie is denied ([PRD-032](../prds/PRD-032-account-deletion-creator-protection.md)). Signing out clears the cookie and access is denied.

## Revisit when
The system needs forced expiry, multi-device session management, or the per-request lookup becomes a performance concern.
