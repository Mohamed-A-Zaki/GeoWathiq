# TASK-090: Users failure-path toast test

- **Status:** Ready
- **Date:** 2026-12-13
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [PRD-011](../prds/PRD-011-admin-created-initial-password.md), [PRD-012](../prds/PRD-012-account-core-fields.md), [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md), [DS-016](../design-system/README.md#ds-016), [components.md](../design-system/components.md)
- **Touches:** `frontend/src/features/users/pages/UsersPage.test.tsx`
- **Thread:** None
- **Issue:** [#96](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/96)

## What
The user-create failure test submits the form through a failing mutation and proves that no success toast appears while the inline error stays visible.

**Out of scope:** production dialogs, toast copy, translations, and the other users tests.

## Why
The review of [TASK-087](TASK-087-users-action-success-toasts.md) found that `keeps the inline error and shows no success toast when create fails` only presets the hook error and never submits. It would still pass if a success toast were moved onto the submit or error path, so it does not protect the [DS-016](../design-system/README.md#ds-016) rule that failures use an inline Alert.

## How
1. In `frontend/src/features/users/pages/UsersPage.test.tsx`, inside `keeps the inline error and shows no success toast when create fails`, fill the same valid fields as the create-success test.
2. Replace the `mutate: vi.fn()` stub with a mutation that calls the callbacks' `onError` (and never `onSuccess`) with the hook error.
3. Submit the dialog and assert that the inline "Something went wrong. Try again." Alert is still shown and `toast.success` was not called.
4. Run `yarn typecheck`, `yarn lint`, `yarn format:check`, and `yarn test` in `frontend/`.

## Acceptance criteria
- **Given** a create attempt fails, **When** the dialog submits, **Then** the mocked mutation runs, no success toast is shown, and the inline error Alert remains.
- **Given** a success toast is moved onto the submit or error path, **When** this test runs, **Then** it fails.
- **Given** the change is complete, **When** type check, lint, format check, and tests run in `frontend/`, **Then** all pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** How is the failure path exercised?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Submit the form with a failing mutation that calls `onError` and never `onSuccess` | ✅ | ✅ |
| B | Keep the preset hook error without submitting | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen.

## Spec changes
None. This is a test-only fix for the review of [TASK-087](TASK-087-users-action-success-toasts.md).
