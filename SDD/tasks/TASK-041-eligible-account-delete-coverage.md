# TASK-041: Eligible account deletion is covered by e2e tests

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-013](TASK-013-users-backend-and-admin-guards.md)
- **Blocked by:** None
- **Sources:** [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `backend/test/users.e2e-spec.ts`
- **Thread:** None
- **Issue:** [#45](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/45)

## What
The users e2e suite proves an eligible account is hard-deleted and can no longer sign in.

**Out of scope:** The users UI delete dialog ([TASK-017](TASK-017-users-frontend.md)) and asset-photo cleanup.

## Why
[TASK-013](TASK-013-users-backend-and-admin-guards.md) review finding #2. The suite covers the blocked deletes only. [PRD-009](../prds/PRD-009-minimum-one-active-admin.md) requires deleting one of two or more active admins to succeed, and [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) requires an eligible account to be permanently removed with no further sign-in; without this test a regression to soft-delete or an always-409 delete would pass. [TDR-020](../tdrs/TDR-020-testing-strategy.md) and [ARCH-033](../ARCHITECTURE.md#arch-033) place this coverage in `backend/test/users.e2e-spec.ts`.

## How
1. In `backend/test/users.e2e-spec.ts`, under `DELETE /api/v1/users/:id`, add a test after the blocked-delete cases.
2. Create a second System Admin with `createUserViaApi(UserRole.SystemAdmin)` so the actor `adminId` remains an admin and the new account has no assets.
3. Delete the second admin with `adminCookie` and the allowed `Origin`; expect 204.
4. Assert `users().findOneBy({ id: second.id })` is null.
5. Attempt login with the deleted account's email and `PASSWORD`; expect 401.
6. Rely on the existing `createdEmails` cleanup and do not demote any admin.

## Acceptance criteria
- **Given** two or more active System Admins, **When** one deletes the other, **Then** the API returns 204 and the row is permanently gone.
- **Given** the deleted account's email and password, **When** it attempts to sign in, **Then** the API returns 401.
- **Given** the whole users e2e suite, **When** it runs, **Then** all tests pass and the acting admin remains a System Admin.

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
| `backend/test/users.e2e-spec.ts` | Modified | Added an eligible-account hard-delete test under `DELETE /api/v1/users/:id` (How steps 1–6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given two or more active System Admins, when one deletes the other, then the API returns 204 and the row is permanently gone | e2e `DELETE /api/v1/users/:id > hard-deletes an eligible account that can no longer sign in`: a second `SystemAdmin` is created via `createUserViaApi`, `DELETE` with `adminCookie` and the allowed `Origin` returns 204, and `users().findOneBy({ id })` is `null` | Pass |
| 2 | Given the deleted account's email and password, when it attempts to sign in, then the API returns 401 | Same e2e test: login with the deleted account's email and `PASSWORD` returns 401 | Pass |
| 3 | Given the whole users e2e suite, when it runs, then all tests pass and the acting admin remains a System Admin | `yarn test:e2e users.e2e-spec`: 1 suite, 11 tests passed; the test asserts the acting `adminId` row still has role `SystemAdmin` | Pass |

Commands run: `yarn typecheck` : pass; `yarn lint` : pass; `yarn test:e2e users.e2e-spec` : 11 tests passed; `yarn test:e2e` : 8 suites / 96 tests passed.

### Deviations
- None.

### Follow-ups
- None.
