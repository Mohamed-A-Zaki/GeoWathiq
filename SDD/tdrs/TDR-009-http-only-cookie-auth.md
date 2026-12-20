# TDR-009: Authentication carried in an HTTP-only cookie

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-010](../prds/PRD-010-session-duration.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-014](TDR-014-stateless-jwt-cookie.md)

## Context
Users sign in with a username and password and must keep an expiring authenticated session. Credentials must not be readable by page scripts. The v1 prototype already uses an HTTP-only cookie.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | HTTP-only session cookie set by the backend with Secure-in-production and SameSite policy | ✅ | ✅ |
| B | Bearer token stored in localStorage |  | |
| C | Bearer token held only in browser memory |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Authentication state is carried in an HTTP-only cookie set by the backend. The cookie is `HttpOnly`, `SameSite=Lax` (or stricter where compatible), `Secure` wherever HTTPS is used, and `Path=/`. Because cookie auth is used, state-changing requests require CSRF protection: the `SameSite=Lax` cookie plus an allowed Origin/Referer check ([ARCH-037](../ARCHITECTURE.md#arch-037)). The exact token format and expiry are [TDR-014](TDR-014-stateless-jwt-cookie.md).

## Options considered
### Option A: HTTP-only session cookie set by the backend with Secure-in-production and SameSite policy (recommended)
- Pros: Not readable by JavaScript, automatically attached to requests, reuses v1 auth code; works with CSRF protection.
- Cons: Requires CSRF protection and careful cookie attributes.
### Option B: Bearer token stored in localStorage
- Pros: Simple header-based API calls.
- Cons: Readable by scripts, vulnerable to token theft through XSS.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Bearer token held only in browser memory
- Pros: Never persisted.
- Cons: Lost on refresh; conflicts with usable session behavior.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: reduced token-theft surface and reuse of v1 cookie setup. Negative: CSRF protection is mandatory. Follow-ups: CSRF strategy and cookie config in PROJECT-TECHNICAL-SPEC and [TASK-001](../tasks/TASK-001-backend-app-foundation-and-security.md)/002.

## Verification
Sign-in sets an HttpOnly cookie not visible to `document.cookie`; state-changing requests without a valid CSRF token are rejected; sign-out clears the cookie.

## Revisit when
Revisit if the API and frontend must be hosted on different origins.

## v1 traceability
v1 TDR-009; Reuse and update PRD links.
