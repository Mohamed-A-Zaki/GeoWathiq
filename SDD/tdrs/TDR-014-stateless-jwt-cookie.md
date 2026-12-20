# TDR-014: Expiring stateless JWT session cookie with per-request account check

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-010](../prds/PRD-010-session-duration.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-009](TDR-009-http-only-cookie-auth.md)

## Context
The business owner requires sessions to expire, with exact lifetime and idle timeout deferred to Engineering Planning ([PRD-010](../prds/PRD-010-session-duration.md), BQ-007). Disabling an account or changing its role must take effect on the next protected request. The v1 implementation used a long-lived JWT until logout, which conflicts with the v2 expiry rule; the correction must replace that behavior.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Stateless JWT in the HttpOnly cookie with fixed absolute and idle expiry, plus per-request account/role lookup | ✅ | ✅ |
| B | Keep a non-expiring JWT until logout (v1 behavior) |  | |
| C | Server-side session table in PostgreSQL with expiry and revocation |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 — written answer "الخيار A — جلسة منتهية (موصى به)" recorded in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md).

## Decision
Approved: Issue a signed JWT in the HTTP-only cookie with a short-lived configurable idle timeout and an absolute maximum session lifetime; defaults are 30 minutes idle and 8 hours absolute, configurable by environment and documented in the technical spec. On every protected request the backend verifies the signature and expiry and re-reads the account to require it is active and to use the current role. A disabled account or changed role is effective on the next protected request. Sign-in resets the idle timer only through a refresh/touch mechanism that keeps the cookie HttpOnly; logout clears the cookie. No session table is added.

## Options considered
### Option A: Stateless JWT in the HttpOnly cookie with fixed absolute and idle expiry, plus per-request account/role lookup (recommended)
- Pros: Satisfies expiry and immediate disable/role-change rules; reuses stateless JWT and per-request lookup from v1; no session table maintenance.
- Cons: Per-request user lookup; idle timeout refresh must be implemented carefully.
### Option B: Keep a non-expiring JWT until logout (v1 behavior)
- Pros: No expiry code changes.
- Cons: Directly violates the approved requirement that sessions expire.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Server-side session table in PostgreSQL with expiry and revocation
- Pros: Central session control and revocation.
- Cons: Adds schema and maintenance not required; rewrite of v1 auth.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: compliant expiry without new tables. Negative: one account lookup per protected request; configuration values must be documented. Follow-ups: [TASK-001](../tasks/TASK-001-backend-app-foundation-and-security.md)/002 tests for expiry, idle timeout, disable, and role change.

## Verification
A session expires after the configured idle timeout and absolute lifetime; sign-out ends it; disabling an account or changing its role denies the next protected request; expired/disabled sessions cannot access APIs.

## Revisit when
Revisit if multi-device session management, forced global sign-out, or high request volume makes server-side sessions preferable. Exact lifetime values are recorded in this TDR and configurable by environment.

## v1 traceability
v1 TDR-014; Adjust (replaces long-lived JWT until logout).
