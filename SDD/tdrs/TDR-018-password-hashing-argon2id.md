# TDR-018: Password hashing with Argon2id and password policy

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md)

## Context
Passwords are set by a System Admin at account creation and reset separately, are case-sensitive, and must never be stored, logged, or shown in plain text. The v1 prototype uses Argon2id.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Argon2id with per-password salt, configurable parameters, and a documented password length policy | ✅ | ✅ |
| B | bcrypt |  | |
| C | SHA-256 or another fast hash |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Hash passwords with Argon2id using a random per-password salt and memory-hard parameters documented in configuration. Password policy: 8 to 128 characters, case-sensitive, no composition or expiry requirement; full Unicode allowed with exact comparison; length limit enforced by the backend and shown in the interface. Plain-text passwords exist only in the request lifecycle, are never logged, and the hash is never returned by the API. Argon2id parameters are tuned for the trial hardware and documented; verification uses constant-time comparison.

## Options considered
### Option A: Argon2id with per-password salt, configurable parameters, and a documented password length policy (recommended)
- Pros: Modern memory-hard password hashing; reuses v1 implementation; resists GPU cracking; configurable.
- Cons: Uses memory per hash; parameters need documentation.
### Option B: bcrypt
- Pros: Mature and simple.
- Cons: Less resistant to GPU/ASIC attacks than Argon2id; would replace working code.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: SHA-256 or another fast hash
- Pros: Fast.
- Cons: Completely unsuitable for password storage; trivially cracked.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: strong password protection and explicit policy. Negative: hashing cost and password-length UX. Follow-ups: [TASK-001](../tasks/TASK-001-backend-app-foundation-and-security.md)/002 and tests ensure no plain-text leakage.

## Verification
Stored `password_hash` values are Argon2id hashes; correct case-sensitive password verifies, wrong case or missing password fails; hashes never appear in API responses or logs; lengths below 8 or above 128 are rejected.

## Revisit when
Revisit if password guidance changes or Argon2id parameters need re-tuning after security review.

## v1 traceability
v1 TDR-018; Reuse and add the approved password length policy.
