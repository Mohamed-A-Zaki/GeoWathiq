# TASK-098: Share pending-action eligibility checks

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Refactor
- **Depends on:** [TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md)
- **Blocked by:** None
- **Sources:** [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [ARCH-051](../ARCHITECTURE.md#arch-051), [ARCH-052](../ARCHITECTURE.md#arch-052)
- **Touches:** backend/src/modules/assistant/services/assistant-pending-actions.service.ts
- **Thread:** None
- **Issue:** [#205](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/205)

## What

Share pending-action eligibility checks.

**Out of scope:** Changes to public APIs, schema, design tokens or unrelated behavior.

## Why

Confirm and cancel duplicate the locked lookup and expiration transition. One private helper prevents divergence under [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md).

## How

1. Extract the scoped lookup, status checks and timestamp into one private method on the service using the caller transaction. Return the eligible row and timestamp or the existing rejection outcome. Keep authorization, lock order, SQL writes and logs in their existing paths.

## Acceptance criteria

- **Given** the existing assistant contract, **When** the normal path runs, **Then** both callers use one check and retain their outcomes.
- **Given** the existing assistant contract, **When** boundary and rejection cases run, **Then** expiry at or before the check is persisted as expired and missing or resolved rows retain their errors.
- **Given** the existing assistant contract, **When** verification runs, **Then** the full backend suite passes with unchanged counts, typecheck and lint pass.

## Blockers

None

## Open questions

None

## Planning decisions

Project owner, written project chat, 2026-12-27, answered "A" to confirm the full review and refactoring plan including separate Fix tasks. Derived from the listed sources and review evidence.

The backend baseline blocker was cleared on 2026-12-27 by [TASK-103](TASK-103-integration-schema-isolation.md), [TASK-104](TASK-104-platform-integration-fixtures.md) and [TASK-105](TASK-105-backup-restore-integration.md). All 289 integration and 145 unit tests passed.

## Spec changes

None

## Implementation record

- Started and finished: 2026-12-27. Result: Done.
- Files: backend/src/modules/assistant/services/assistant-pending-actions.service.ts. Extracted the ownership-scoped locked lookup, status checks, expiration check and expiration transition from `cancel` and `confirm` into the private `lockEligibleAction` method. Both callers use it inside their existing transactions and return its `expired`, `not_pending` or `not_found` outcome unchanged. Authorization, SQL writes, logs and lock order are untouched.
- Before/after: 1 file, 1,320 to 1,321 lines; longest function `confirm` 167 to 149 lines; max nesting 2 to 2; 42 to 43 functions (the new private helper).
- Verification: all 20 pending-action confirm and lifecycle integration tests passed on isolated PostgreSQL 19 with PostGIS. Full backend integration run passed 24/24 suites and 289/289 tests, matching the baseline count and including the unchanged `confirm` and `cancel` behavior. All 145 backend unit tests passed. Backend typecheck, lint and Prettier check passed. SQL/template literals, exported declarations and public async signatures were compared with `HEAD` and are unchanged.
- Deviations: none.
- Follow-ups: [TASK-099](TASK-099-assistant-action-lock-order.md) remains a separate Fix task for the opposing lock order between proposal creation and resolution.
