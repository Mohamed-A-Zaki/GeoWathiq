# TASK-068: Add pending-action confirm and cancel endpoints with transactional execution and assistant logging

- **Status:** Ready
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-067](TASK-067-assistant-pending-actions-lifecycle.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [DB-021](../DATABASE.md#db-021), [DB-023](../DATABASE.md#db-023), [ARCH-051](../ARCHITECTURE.md#arch-051), [ARCH-052](../ARCHITECTURE.md#arch-052), [ARCH-060](../ARCHITECTURE.md#arch-060)
- **Touches:** backend/src/modules/assistant/controllers/assistant-pending-actions.controller.ts, backend/src/modules/assistant/services/assistant-pending-actions.service.ts, backend/src/modules/assistant/dto/assistant-pending-action.dto.ts, backend/src/modules/assistant/assistant.module.ts, backend/test/assistant/pending-actions-confirm/
- **Thread:** None
- **Issue:** [#176](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/176)

## What

Add the owner-scoped confirm and cancel endpoints for pending actions, executing a confirmed action through the existing asset/category services inside one transaction with atomic single-use state transition, conversation transcript events, and structured technical/security logging.

**Out of scope:** Creating proposals or the base lifecycle ([TASK-067](TASK-067-assistant-pending-actions-lifecycle.md)); write-proposal tool handlers and validation ([TASK-070](TASK-070-assistant-write-proposal-tools.md)); any model-accessible execution tool; a business audit table, audit-history screen, or new log store ([DB-023](../DATABASE.md#db-023)); automatic retry of a failed action.

## Why

[TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md) requires execution only through explicit confirm and cancel endpoints using the existing NestJS services inside a transaction that marks the pending action `executed` with the result, and [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md) requires failures to change nothing and report the reason. [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [ARCH-060](../ARCHITECTURE.md#arch-060), and [DB-023](../DATABASE.md#db-023) require executed and failed confirmed actions to be logged through the existing `StructuredLogger` with the assistant source marker, and no business audit log (planning Q4).

## How

1. Add to `AssistantPendingActionsService` a `confirm({ userId, conversationId, pendingActionId })` method that, in one TypeORM transaction/atomic conditional update, transitions a `pending`, non-expired, owner-matching row to `executed` only if it is still pending; it re-validates `payload` and `target_id` through the same exported services used by the asset/category screens (asset add/edit/status change/soft delete, category add/edit/delete), applies the operation, stores the returned `result`, sets `resolved_at`, and appends a `confirmation` event and a `result` event linked to `pending_action_id` in `assistant_messages`.
2. When the existing service rejects the operation (validation, missing target, category in use, permission), roll back every business-data change in the transaction, record the pending action as `failed` with `failure_reason` and `resolved_at` in a separate committed write, append the failure `result` event (actual reason, no partial success), and return a clear failure response; a second confirm or a confirm after `cancelled`/`superseded`/`expired`/`failed`/`executed` is rejected without executing again.
3. Add `cancel({ userId, conversationId, pendingActionId })` HTTP behavior using the [TASK-067](TASK-067-assistant-pending-actions-lifecycle.md) lifecycle: owner-only, terminal rejection, expired transition to `expired`, appending a `cancellation` event linked to the pending action and reporting the cancellation; cancel never mutates business data and never logs a completed write action.
4. Create `AssistantPendingActionsController` at the module root with `POST /api/v1/assistant/conversations/:conversationId/pending-actions/:pendingActionId/confirm` and `POST /api/v1/assistant/conversations/:conversationId/pending-actions/:pendingActionId/cancel`, protected by session auth and per-request account/role checks, returning JSON per [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md) and documented in OpenAPI.
5. Emit one existing `StructuredLogger` structured entry on every confirmed execution outcome (success `executed` or failure `failed`) containing acting user id, AI assistant source marker, action type/operation, affected entity type and identifier/result identifier when available, outcome, failure reason when failed, and UTC timestamp; never log payload secrets, credentials, tokens, cookies, or full raw payloads. Do not log proposals, cancels, superseded/expired actions, or read-only questions as completed write actions. Do not add any audit table, audit screen, or separate log store.
6. Guard execution with the session role: Viewers are rejected for every write operation with no pending-action execution or data change, even if a pending row exists; also ensure no route or service method exposed to the model can execute/cancel/confirm (only this controller's HTTP endpoints call confirm/cancel).
7. Add deterministic tests under `backend/test/assistant/pending-actions-confirm/` covering: successful confirm for each of the seven action types uses existing services and stores result; double confirm/concurrent confirm executes exactly once; confirm on cancelled/superseded/expired/failed returns a clear error and changes nothing; failed validation/business rule (for example deleting a category in use) leaves business data unchanged, marks the pending action `failed`, appends the failure result, and logs failure; cancel marks `cancelled`, appends `cancellation`, changes no data, and emits no completed write log; owner mismatch returns 403/404 without disclosure; Viewer is rejected; transcript confirmation/result rows link the pending action; structured log entries contain the required fields and no secrets; no business audit table exists.
8. Register the controller and service changes in `assistant.module.ts`, run the new tests plus affected existing asset/category tests, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** a System Admin owner confirms a valid pending action, **When** the confirm endpoint runs, **Then** the operation executes through the existing service inside one transaction, the pending action becomes `executed` with a stored result and `resolved_at`, and the actual record identifier/outcome is returned and appended to the conversation.
- **Given** the same pending action is confirmed twice or two confirm requests race, **When** both run, **Then** exactly one executes and the other is rejected with no second data change.
- **Given** a pending action in `cancelled`, `superseded`, `expired`, `failed`, or `executed`, **When** confirm is attempted, **Then** it is rejected with a clear error and no data changes.
- **Given** a confirmed operation rejected by existing validation or business rules, **When** it fails, **Then** all business data is unchanged, the pending action is `failed` with `failure_reason`, the conversation reports the real failure, and the structured log records the failure outcome.
- **Given** the owner cancels a pending action, **When** cancel succeeds, **Then** it becomes `cancelled`, a `cancellation` event is stored, no data changes, and no completed write-action log entry is written.
- **Given** another user, a Viewer, or an unauthenticated caller, **When** they call confirm or cancel, **Then** the request is rejected by ownership/role/auth checks with no data change and no disclosure.
- **Given** a successful or failed confirmed execution, **When** technical logs are inspected, **Then** the entry contains acting user id, AI assistant source marker, action, entity and identifier (or failure outcome/reason), outcome, and timestamp, contains no secrets, and no business audit table or audit screen exists.
- **Given** the new tests, affected existing tests, backend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q4:** The [FEAT-005](../features/FEAT-005-ai-assistant.md) in-scope item 17 still says "business audit log", while [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [DB-023](../DATABASE.md#db-023), and [ARCH-060](../ARCHITECTURE.md#arch-060) require technical/security logs only with no business audit table. What should be done?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Correct the [FEAT-005](../features/FEAT-005-ai-assistant.md) wording to match [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md) as a wording fix and record it under Spec changes (Recommended) | ✅ | ✅ |
| B | Add an actual business audit log through new PRD/DB/ARCH decisions, conflicting with [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md) and [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md) | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-24 (chat).

## Spec changes

- [FEAT-005](../features/FEAT-005-ai-assistant.md) in-scope item 17 wording corrected from "business audit log" to "the existing technical and security logs with the AI assistant source marker" to match [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [DB-023](../DATABASE.md#db-023), and [ARCH-060](../ARCHITECTURE.md#arch-060).
