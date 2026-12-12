# TASK-042: User creation rejects missing required fields in e2e tests

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-013](TASK-013-users-backend-and-admin-guards.md)
- **Blocked by:** None
- **Sources:** [PRD-012](../prds/PRD-012-account-core-fields.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-017](../ARCHITECTURE.md#arch-017), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `backend/test/users.e2e-spec.ts`
- **Thread:** None
- **Issue:** [#46](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/46)

## What
The users e2e suite rejects every create request that omits a required account field.

**Out of scope:** Password strength/complexity (not specified) and frontend form validation ([TASK-017](TASK-017-users-frontend.md)).

## Why
[TASK-013](TASK-013-users-backend-and-admin-guards.md) review finding #3. [PRD-012](../prds/PRD-012-account-core-fields.md) requires a clear validation error when name, email, role, or password is missing; no users-specific test exists, and the generic DTO test in `app.e2e-spec.ts` uses a different DTO. [ARCH-017](../ARCHITECTURE.md#arch-017) requires class-validator DTOs at the boundary and [ARCH-028](../ARCHITECTURE.md#arch-028) defines the error envelope; [TDR-020](../tdrs/TDR-020-testing-strategy.md) and [ARCH-033](../ARCHITECTURE.md#arch-033) place the test in `backend/test/users.e2e-spec.ts`.

## How
1. Under `POST /api/v1/users`, add a table-driven test for four cases: missing `name`, `email`, `role`, and `password`.
2. Each case sends the other three valid fields with `adminCookie` and the allowed `Origin`, using a fresh unique email when the email is present.
3. Expect 400; assert `error.code` is `VALIDATION_ERROR` and `error.details` mentions the missing field.
4. Assert no account was created for that email.
5. Keep the existing create-success and duplicate-email tests passing.

## Acceptance criteria
- **Given** a create request missing name, email, role, or password, **When** a System Admin submits it, **Then** the API returns 400 `VALIDATION_ERROR`, names the missing field in `details`, and creates no account.
- **Given** a complete create request, **When** the admin submits it, **Then** the existing 201 test still passes.
- **Given** the whole users e2e suite, **When** it runs, **Then** all tests pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs and the [TASK-013](TASK-013-users-backend-and-admin-guards.md) review finding listed in Sources; no options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/test/users.e2e-spec.ts | Modified | Added table-driven create tests for each missing required field (How steps 1-4); existing create/duplicate tests kept (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a create request missing name, email, role, or password, When a System Admin submits it, Then the API returns 400 `VALIDATION_ERROR`, names the missing field in `details`, and creates no account | `users.e2e-spec.ts > POST /api/v1/users > rejects a create request missing <field> with 400 VALIDATION_ERROR` (name, email, role, password) | Pass |
| 2 | Given a complete create request, When the admin submits it, Then the existing 201 test still passes | `users.e2e-spec.ts > POST /api/v1/users > creates an Argon2id account that can sign in` | Pass |
| 3 | Given the whole users e2e suite, When it runs, Then all tests pass | `npm run test:e2e -- users.e2e-spec.ts` | Pass (15/15) |

Commands run: `npm run typecheck` : pass; `eslint test/users.e2e-spec.ts` : pass; `prettier --check test/users.e2e-spec.ts` : pass; `npm run test:e2e` (all 8 suites) : pass (100/100).

### Deviations
None.

### Follow-ups
None.
