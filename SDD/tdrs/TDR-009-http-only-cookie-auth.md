# TDR-009: Authentication carried in an HTTP-only cookie

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-006](../prds/PRD-006-login-identifier-and-authentication.md), [PRD-010](../prds/PRD-010-session-persistence-until-logout.md)

## Context
Users sign in with email and password ([PRD-006](../prds/PRD-006-login-identifier-and-authentication.md)) and stay signed in until they sign out ([PRD-010](../prds/PRD-010-session-persistence-until-logout.md)). The authentication state must be sent securely between the browser and the API without exposing credentials to page scripts.

## Options offered and your choice
Provided by the user; no options were offered.

## Decision
Authentication state is carried in an HTTP-only cookie so that browser JavaScript cannot read the credential. The cookie is `HttpOnly`, `Secure`, and uses an appropriate `SameSite` policy, set by the backend. What the cookie contains and how the session is validated are decided in [TDR-014](TDR-014-stateless-jwt-cookie.md).

## Options considered
### Option A: HTTP-only cookie (chosen)
- Pros: not accessible to JS (mitigates token theft via XSS), automatically attached to requests, aligns with [PRD-006](../prds/PRD-006-login-identifier-and-authentication.md)/[PRD-010](../prds/PRD-010-session-persistence-until-logout.md).
- Cons: requires CSRF protection; cross-origin setup needs care.
### Option B: Bearer token in `localStorage`
- Pros: simple to send with `Authorization` headers.
- Cons: readable by JS, vulnerable to XSS token theft.
- Why not: weaker security than an HTTP-only cookie.
### Option C: Bearer token in memory only
- Pros: not persisted, reduced theft surface.
- Cons: lost on page refresh; conflicts with [PRD-010](../prds/PRD-010-session-persistence-until-logout.md) (stay signed in across visits).
- Why not: breaks session persistence.

## Consequences
- Positive: credential is hidden from scripts and sent automatically.
- Negative / trade-offs we accept: CSRF protection is required; cookie attributes must be configured correctly.
- Follow-ups: CSRF strategy and cookie attributes documented in `SDD/ARCHITECTURE.md`.

## Verification
After sign-in, the Set-Cookie response has `HttpOnly` (and `Secure` in production), and `document.cookie` in the browser cannot read the session value.

## Revisit when
The app must be served cross-origin in a way that makes cookie auth impractical.
