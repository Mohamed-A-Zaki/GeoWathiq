# TASK-102: Restore the password reset information notice

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-032](TASK-032-accounts-visual-parity.md)
- **Blocked by:** None
- **Sources:** [PRD-003](../prds/PRD-003-account-management.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [DS-034](../design-system/README.md#ds-034)
- **Touches:** frontend/src/features/users/components/ResetPasswordDialog.tsx
- **Thread:** None
- **Issue:** [#209](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/209)

## What

Restore the password reset information notice.

**Out of scope:** Other baseline failures, business rule changes and the [TASK-098](TASK-098-assistant-action-eligibility.md) refactor.

## Why

The approved reset notice is commented out. Both dialog and page tests fail to find it.

## How

1. Restore the existing localized information alert and key icon. Keep the account context, password handling and error alert unchanged.

## Acceptance criteria

- **Given** the existing contract, **When** the main scenario runs, **Then** the reset dialog shows the localized notice.
- **Given** the existing contract, **When** the regression case runs, **Then** opening from Accounts shows the same notice without prefilled passwords.
- **Given** the existing contract, **When** verification finishes, **Then** the dialog and page suites pass with no changes to password submission.

## Blockers

None

## Open questions

None

## Planning decisions

Project owner, 2026-12-27, written project chat: "A" (confirm all fixes and continue refactoring). This task follows the existing approved contracts and the observed baseline failures.

## Spec changes

None

## Implementation record

- Started and finished: 2026-12-27. Result: Done.
- Files: frontend/src/features/users/components/ResetPasswordDialog.tsx. Restored the existing localized status alert and decorative key icon. Account context, password inputs, error handling and submit logic unchanged.
- Verification: 31/31 tests passed across ResetPasswordDialog and AccountsPage including the notice, empty password field and submission assertions. Both English and Arabic resetNote translations exist. Frontend typecheck, lint and component Prettier check passed.
- Deviations: corrected the task source reference to the account dialog record [DS-034](../design-system/README.md#ds-034). No spec changed.
- Follow-ups: full frontend with four workers passed 843/844. The intermittent assistant deletion test at frontend/src/features/assistant/pages/AssistantChatsPage.test.tsx:1193 could not find the welcome text after navigation. This also occurred before this task.
