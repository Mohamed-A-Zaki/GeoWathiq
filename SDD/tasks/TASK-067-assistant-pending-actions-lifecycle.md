# TASK-067: Implement the pending-action proposal, supersede, cancel, and expiry lifecycle

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-24
- **Finished:** 2026-12-24
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assistant/services/assistant-pending-actions.service.ts | Created | Owner-scoped `AssistantPendingActionsService` over the pending-actions repository, `AssistantConversationsService`, and the configured `ASSISTANT_PENDING_ACTION_TTL_MINUTES`: validated `createProposal` with transactional supersede + DB-clock expiry, atomic conditional `cancel`, `markExpiredIfNeeded`, and `findPendingForConversation`; no confirm/execute method and no model-facing entry point (How steps 1-4) |
| backend/src/modules/assistant/dto/assistant-pending-action.dto.ts | Created | Shared `AssistantPendingActionResponseDto` documenting the stored pending-action fields, operation/status enums, payload/result, expiry, and resolved timestamps for later controller use (How step 6) |
| backend/src/modules/assistant/assistant.module.ts | Modified | Registers and exports `AssistantPendingActionsService` additively while preserving existing assistant services, controllers, and host adapter providers; no controller added (How step 6) |
| backend/test/assistant/pending-actions-lifecycle/jest.config.json | Created | Dedicated Jest config for the pending-action lifecycle suite (How step 5) |
| backend/test/assistant/pending-actions-lifecycle/env.setup.ts | Created | Test environment defaults with the TTL env var unset so the default 30-minute lifetime is exercised (How step 5) |
| backend/test/assistant/pending-actions-lifecycle/helpers/pending-actions-test-database.ts | Created | Fresh migration reset helper for the disposable PostgreSQL test database (How step 5) |
| backend/test/assistant/pending-actions-lifecycle/assistant-pending-actions.e2e-spec.ts | Created | Service-over-real-PostgreSQL suite covering default/custom TTL, pending creation, supersede, cancel/single-use/terminal rejection, expiry transitions via cancel/find/helper, non-disclosing ownership isolation, validation rejects, unchanged asset/category snapshots, and module registration (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a conversation with no pending action, When a valid proposal is created, Then one row exists with status `pending`, the configured `expires_at` (default 30 minutes), and no asset or category data changes | `assistant-pending-actions.e2e-spec.ts > creates one pending proposal with the 30-minute default expiry and changes no business data` (row shape, `expires_at - created_at = 1800000 ms`, one pending row, full asset/category snapshot equal before/after) | Pass |
| 2 | Given a conversation with a `pending` proposal, When another proposal is created in the same conversation, Then the first becomes `superseded` with `resolved_at` and only the new proposal is `pending` | `assistant-pending-actions.e2e-spec.ts > supersedes an older pending proposal in the same conversation and leaves one pending row` (old row `superseded` + `resolved_at`, one pending/one superseded, old cancel rejected unchanged, business snapshot unchanged) | Pass |
| 3 | Given a pending proposal owned by the user, When it is cancelled, Then its status becomes `cancelled` with `resolved_at`; When cancel is attempted again or after any terminal state, Then it is rejected and the row is unchanged | `assistant-pending-actions.e2e-spec.ts > cancels an owned pending proposal once and rejects a second cancel without changing the row`; `rejects cancel from every terminal state and leaves each row unchanged` (all five terminal statuses, `PENDING_ACTION_NOT_PENDING`/`PENDING_ACTION_EXPIRED`, row equality, no business change) | Pass |
| 4 | Given a pending proposal past `expires_at`, When cancel, confirm, or expiry resolution is attempted, Then the row is atomically transitioned to `expired`, the request is rejected with a clear expired error, and no business data changes | `assistant-pending-actions.e2e-spec.ts > transitions an expired pending proposal to expired on cancel and findPending, and rejects it clearly`; `markExpiredIfNeeded atomically expires only due pending rows with a deterministic now`; `findPendingForConversation returns the owned pending proposal and never acts on expired rows` (persisted `expired` + `resolved_at`, 409 `PENDING_ACTION_EXPIRED`, no business change; confirm endpoint itself is [TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md)) | Pass |
| 5 | Given a pending action belonging to another user or conversation, When it is accessed or cancelled by a different signed-in user, Then the request is rejected without disclosing its existence or content and no state changes | `assistant-pending-actions.e2e-spec.ts > non-disclosing ownership checks reject user B create, cancel, and read of user A pending actions`; `rejects cancel of a pending action outside the conversation and of malformed/missing ids without disclosure` (same `CONVERSATION_NOT_FOUND`/`PENDING_ACTION_NOT_FOUND` envelopes, no summary/payload/target in body, row and business snapshots unchanged) | Pass |
| 6 | Given the TTL setting is changed to another positive value, When a proposal is created, Then `expires_at` reflects that value without a code change | `assistant-pending-actions.e2e-spec.ts > uses the configured ASSISTANT_PENDING_ACTION_TTL_MINUTES lifetime without code changes` (7-minute lifetime in service and DB, default 30 restored afterwards) | Pass |
| 7 | Given the new tests, backend type check, lint on changed files, and format check, When they run, Then all pass | New Jest suite: 1 suite / 12 tests passed; `yarn typecheck`: passed; ESLint on changed files: passed; Prettier check on changed files: passed | Pass |

Commands run (from `backend/` unless noted):
- Disposable PostgreSQL 19 cluster with PostGIS and pg_trgm on `127.0.0.1:55467`, `TEST_DATABASE_URL=postgres://postgres@127.0.0.1:55467/geowathiq_pa_test`; `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assistant/pending-actions-lifecycle/jest.config.json --runInBand` : 1 suite / 12 tests passed (cluster stopped and data directory removed afterwards; development database untouched).
- `yarn typecheck` : passed.
- `yarn eslint src/modules/assistant/services/assistant-pending-actions.service.ts src/modules/assistant/dto/assistant-pending-action.dto.ts src/modules/assistant/assistant.module.ts test/assistant/pending-actions-lifecycle/assistant-pending-actions.e2e-spec.ts test/assistant/pending-actions-lifecycle/env.setup.ts test/assistant/pending-actions-lifecycle/helpers/pending-actions-test-database.ts` : passed.
- `yarn prettier --check src/modules/assistant/services/assistant-pending-actions.service.ts src/modules/assistant/dto/assistant-pending-action.dto.ts src/modules/assistant/assistant.module.ts "test/assistant/pending-actions-lifecycle/**/*.ts" "test/assistant/pending-actions-lifecycle/**/*.json"` : passed.

### Deviations
- **Error envelopes (not fixed by specs):** missing or foreign pending rows use `404 PENDING_ACTION_NOT_FOUND` / `Pending action not found`; foreign or missing conversations reuse the shared `CONVERSATION_NOT_FOUND`; an expired attempt and any already-`expired` row use `409 PENDING_ACTION_EXPIRED` / `Pending action has expired`; other terminal states use `409 PENDING_ACTION_NOT_PENDING` / `Pending action is no longer pending`; a partial-unique-index race maps to `409 PENDING_ACTION_CONFLICT`; field validation uses `VALIDATION_FAILED` details `OPERATION_INVALID`, `SUMMARY_REQUIRED`, `PAYLOAD_INVALID`, and `TARGET_ID_INVALID`.
- **Expired transition commits before rejection:** `cancel` commits the `pending` → `expired` update with `resolved_at` inside the transaction and throws the expired conflict after the transaction returns, so the persisted expiry is not rolled back.
- **TTL source and expiry clock:** the service reads `ASSISTANT_PENDING_ACTION_TTL_MINUTES` once at construction from the validated `app` config and computes `expires_at` in SQL as `now() + make_interval(mins => ttl)` so creation timestamps and expiry share the database clock.
- **Record/DTO shape:** service records include the owning `userId` plus all [DB-021](../DATABASE.md#db-021) lifecycle fields as ISO timestamps; the shared DTO documents the owner-visible fields without `userId` and is not mounted by a controller until [TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md).
- **Payload/target validation scope:** this task only validates that `operation` is one of the seven enum values, `summary` is non-empty trimmed text, `payload` is a plain JSON-serializable object, and non-null `targetId` is a UUID; operation-specific payload schemas remain [TASK-070](TASK-070-assistant-write-proposal-tools.md).
- **Test harness:** because this task adds no HTTP controller, the suite instantiates the providers through a Nest `TestingModule` with the real PostgreSQL `DataSource` rather than booting the full HTTP app; module registration is asserted from `AssistantModule` metadata.
- **`assistant.module.ts`:** edited additively to preserve existing uncommitted assistant registrations from prior tasks.

### Follow-ups
- **Confirm path:** [TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md) must call the lifecycle service/`markExpiredIfNeeded` so confirm on an expired pending row commits `expired` and rejects without executing; confirm execution is intentionally absent here.
- **Event linking:** conversation proposal/confirmation/cancellation/result events are owned by [TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md) and [TASK-070](TASK-070-assistant-write-proposal-tools.md); this task writes no `assistant_messages` rows.
- **Dedicated test script:** like the other assistant suites, this suite runs through its own Jest config; `backend/package.json` has no assistant test script.
