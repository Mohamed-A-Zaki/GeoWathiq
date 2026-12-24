# TASK-067: Implement the pending-action proposal, supersede, cancel, and expiry lifecycle

- **Status:** Ready
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-061](TASK-061-assistant-config-and-env.md), [TASK-066](TASK-066-assistant-conversations-service-and-api.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [DB-021](../DATABASE.md#db-021), [ARCH-051](../ARCHITECTURE.md#arch-051), [ARCH-052](../ARCHITECTURE.md#arch-052)
- **Touches:** backend/src/modules/assistant/services/assistant-pending-actions.service.ts, backend/src/modules/assistant/dto/assistant-pending-action.dto.ts, backend/src/modules/assistant/assistant.module.ts, backend/test/assistant/pending-actions-lifecycle/
- **Thread:** None
- **Issue:** [#175](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/175)

## What

Implement the pending-action state machine's non-executing transitions: create a pending proposal for a conversation, supersede older pending proposals in the same conversation, cancel an owned pending proposal, and mark attempts on expired proposals as expired.

**Out of scope:** Executing the proposed business operation and the confirm/cancel HTTP endpoints ([TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md)); write-proposal tool validation and summary text ([TASK-070](TASK-070-assistant-write-proposal-tools.md)); conversation messages for decision/result events ([TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md)); any model-accessible confirm/cancel/execute method.

## Why

[PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md) requires that a write is prepared as a summary with no data change and that confirmation is bound to the exact proposed operation, while [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) requires failed turns and unrelated messages never to confirm a pending action. [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [DB-021](../DATABASE.md#db-021), and [ARCH-052](../ARCHITECTURE.md#arch-052) require atomic single-use transitions from `pending` to exactly one terminal state, one pending row per conversation, superseding, cancellation, and expiry using the configured TTL.

## How

1. Create `AssistantPendingActionsService` in `backend/src/modules/assistant/services/assistant-pending-actions.service.ts` using the pending-actions repository, the assistant conversations service, and the `ASSISTANT_PENDING_ACTION_TTL_MINUTES` setting from configuration; all lookups take `userId` from the server session context and never trust a model/request user id.
2. Implement `createProposal({ userId, conversationId, operation, targetId, payload, summary })`: verify conversation ownership, validate operation against the `assistant_action_type` enum values and summary non-empty, then inside one transaction lock/check the conversation, transition any existing `pending` row to `superseded` with `resolved_at`, insert the new `pending` row with `expires_at = now() + TTL` and `created_at`/`updated_at`, and return the created pending action; enforce the one-pending-per-conversation partial unique index as the final guard against races.
3. Implement `cancel({ userId, conversationId, pendingActionId })`: atomically update only a row owned by `userId` in the conversation whose status is `pending` and not expired to `cancelled` with `resolved_at`; on an expired pending row, mark it `expired` and reject confirm/cancel with a clear error; on terminal or foreign rows reject without disclosing another user's data and never change state.
4. Implement `markExpiredIfNeeded(row, now)` and `findPendingForConversation(userId, conversationId)` helpers that treat `expires_at <= now` as expired by transitioning `pending` to `expired` atomically, so confirm/cancel/read paths cannot act on an expired proposal; expose only intended service methods to the module and keep raw terminal-state updates impossible except through the lifecycle methods.
5. Add deterministic tests under `backend/test/assistant/pending-actions-lifecycle/` covering: create inserts `pending` with correct `expires_at`; creating a new proposal in the same conversation marks the old pending row `superseded` and leaves only one pending; cancel transitions `pending` to `cancelled` and records `resolved_at`; second cancel or any transition from a terminal state is rejected and leaves the row unchanged; an expired pending row is transitioned to `expired` and cannot be cancelled/confirmed; user B cannot create, cancel, or read user A's pending action; unknown operation or invalid payload shape is rejected; the configured TTL value changes the lifetime; no business asset/category table is touched by any lifecycle method.
6. Register the service in `assistant.module.ts` and add shared DTO/type definitions in `dto/assistant-pending-action.dto.ts`. Do not add a controller in this task.
7. Run the new tests, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** a conversation with no pending action, **When** a valid proposal is created, **Then** one row exists with status `pending`, the configured `expires_at` (default 30 minutes), and no asset or category data changes.
- **Given** a conversation with a `pending` proposal, **When** another proposal is created in the same conversation, **Then** the first becomes `superseded` with `resolved_at` and only the new proposal is `pending`.
- **Given** a pending proposal owned by the user, **When** it is cancelled, **Then** its status becomes `cancelled` with `resolved_at`; **When** cancel is attempted again or after any terminal state, **Then** it is rejected and the row is unchanged.
- **Given** a pending proposal past `expires_at`, **When** cancel, confirm, or expiry resolution is attempted, **Then** the row is atomically transitioned to `expired`, the request is rejected with a clear expired error, and no business data changes.
- **Given** a pending action belonging to another user or conversation, **When** it is accessed or cancelled by a different signed-in user, **Then** the request is rejected without disclosing its existence or content and no state changes.
- **Given** the TTL setting is changed to another positive value, **When** a proposal is created, **Then** `expires_at` reflects that value without a code change.
- **Given** the new tests, backend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes

None
