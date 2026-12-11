# TDR-018: Password hashing with Argon2id

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-006](../prds/PRD-006-login-identifier-and-authentication.md), [PRD-011](../prds/PRD-011-admin-created-initial-password.md)

## Context
Accounts use email and password ([PRD-006](../prds/PRD-006-login-identifier-and-authentication.md)) and the admin sets/resets passwords ([PRD-011](../prds/PRD-011-admin-created-initial-password.md)). Passwords must never be stored or shown in plain text. A modern, slow password hash is required.

## Options offered and your choice
Assumed default, confirmed by the user in the summary.

## Decision
Passwords are hashed with Argon2id before storage and verified with constant-time comparison through the hashing library. Plain-text passwords are never stored, logged, or returned.

## Options considered
### Option A: Argon2id (chosen)
- Pros: modern, memory-hard, resistant to GPU cracking, recommended by current security guidance.
- Cons: needs native bindings or a well-maintained library; tuning parameters.
### Option B: bcrypt
- Pros: widely used, simple.
- Cons: less memory-hard than Argon2id.
- Why not: Argon2id is the stronger modern default.
### Option C: PBKDF2
- Pros: broadly available.
- Cons: weaker against GPU attacks than Argon2id/bcrypt at comparable settings.
- Why not: inferior default choice.

## Consequences
- Positive: strong at-rest protection for passwords.
- Negative / trade-offs we accept: dependency on an Argon2id library and parameter tuning.
- Follow-ups: hash parameters set in backend config; never expose hashes via the API.

## Verification
A stored user record contains a hash (not the plain password), and sign-in succeeds only with the correct password.

## Revisit when
Security guidance changes or the runtime environment cannot support Argon2id reliably.
