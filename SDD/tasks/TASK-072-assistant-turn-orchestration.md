# TASK-072: Implement assistant turn orchestration with persistence, memory injection, and in-flight locking

- **Status:** Done
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-064](TASK-064-assistant-memory-service-and-api.md), [TASK-066](TASK-066-assistant-conversations-service-and-api.md), [TASK-067](TASK-067-assistant-pending-actions-lifecycle.md), [TASK-071](TASK-071-assistant-tool-bridge.md)
- **Blocked by:** None
- **Sources:** [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-030](../tdrs/TDR-030-assistant-shared-memory-summary.md), [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md), [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md), [ARCH-055](../ARCHITECTURE.md#arch-055), [ARCH-061](../ARCHITECTURE.md#arch-061)
- **Touches:** backend/src/modules/assistant/services/assistant-turn.service.ts, backend/src/modules/assistant/agent/session-sync.ts, backend/src/modules/assistant/assistant.module.ts, backend/test/assistant/turn-orchestration/
- **Thread:** None
- **Issue:** [#180](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/180)

## What

Implement the turn orchestration service that runs one assistant turn end to end: persist the user message before the model call, rebuild a lost OpenCode session from stored transcript, inject the user's memory summary and locked-down agent configuration, stream deltas and proposals through an event callback, persist the terminal assistant result or error before signaling completion, and allow only one in-flight turn per conversation.

**Out of scope:** HTTP SSE framing and routes ([TASK-073](TASK-073-assistant-sse-messages-endpoint.md)); creating pending actions through tools ([TASK-070](TASK-070-assistant-write-proposal-tools.md)); the pending-action lifecycle and confirm/cancel endpoints ([TASK-067](TASK-067-assistant-pending-actions-lifecycle.md), [TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md)); memory REST API ([TASK-064](TASK-064-assistant-memory-service-and-api.md)); automatic retry of failed turns; automatic background memory summarization beyond what the tools/turn instructions specify.

## Why

[TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md), and [ARCH-055](../ARCHITECTURE.md#arch-055) require PostgreSQL to remain the source of truth with the user message persisted before the model call, terminal events persisted before the stream completes, one in-flight turn per conversation, and no automatic retry. [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), and [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) require memory injection, language following, and clean failure reporting.

## How

1. Create `AssistantTurnService` in `backend/src/modules/assistant/services/assistant-turn.service.ts` with a method that starts a turn for `{ userId, role, conversationId, userMessage }` and returns an async iterable/emitter of turn events (`delta`, `proposal`, `result`, `error`, and a completion signal for the controller to map to `done`), plus a variant used by the first-turn create flow where the conversation and first user message are created atomically per [ARCH-063](../ARCHITECTURE.md#arch-063) before the model call.
2. Persist the user message through `AssistantMessagesService` before calling the model; update conversation `updated_at`. Acquire a per-conversation in-flight lock (for example an in-process map keyed by conversation id plus a database-safe guard) and reject a second concurrent turn on the same conversation with a conflict error before starting model work; always release the lock on success, failure, or client disconnect.
3. Load the conversation's `opencode_session_id`; if present reuse the session through the host adapter, and if it is missing or the adapter reports the session lost, rebuild the host session from the stored transcript (bounded to a documented recent window) and persist the new session id. Keep the session configured with the locked-down assistant agent and the tool bridge for this turn's server context.
4. Build the prompt with the user's message, the sanitized memory summary from `AssistantMemoryService.getPromptContext(userId)` as context, and the server-injected role/permission context; never inject secrets or other users' data. Instruct through the existing agent instructions that replies follow the user's message language; no per-request locale override is created.
5. Consume the host stream: forward text deltas as `delta` events; when a write-proposal tool creates or supersedes a pending action, emit a `proposal` event with the pending action id, summary, action type, target, and expiry; after the model finishes, persist the assistant message and any terminal result through `AssistantMessagesService` (immutable events) and emit `result`/completion; never persist partial deltas as final messages. Pass `proposal` events through `AssistantPendingActionsService`/tool bridge only, never confirming anything.
6. Map model/provider/timeout/configuration failures to the [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) unavailable or turn-failure behavior: persist an `error` event with a safe localized-message key/metadata (no secrets or raw provider payload), emit an `error` event, and finish without automatic retry or a fabricated assistant reply. Errors before any stream output propagate as typed errors the controller can map to the standard envelope.
7. Add deterministic tests under `backend/test/assistant/turn-orchestration/` with fake host adapter/tool bridge verifying: user message is persisted before the model call and survives a model failure; deltas are emitted in order and final assistant message/result is persisted before completion; a proposal tool call emits a proposal event and never confirms; missing/lost session triggers one transcript rebuild and stores the new session id; memory summary is injected only for the current user; second concurrent turn gets a conflict and does not call the model; failed model call emits error, persists error event, and does not retry; lock releases after all outcomes.
8. Register the service in `assistant.module.ts` and run the new tests, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** a valid turn request, **When** the turn starts, **Then** the user message is persisted before the model call, follows existing message validation, and the turn runs with the locked-down assistant agent and turn-scoped tools.
- **Given** a conversation with a stored OpenCode session, **When** the turn runs, **Then** that session is reused; **Given** a missing or lost session, **Then** the session is rebuilt once from the stored transcript and the new session id is saved.
- **Given** the current user has a memory summary, **When** the turn prompt is built, **Then** only that user's sanitized summary is injected; **Given** no memory, **Then** no stale or other-user memory is injected.
- **Given** the model streams text and then finishes, **When** the turn completes, **Then** `delta` events are emitted in order, the final assistant message is stored, and the terminal completion is signaled only after persistence.
- **Given** a write-proposal tool call, **When** the pending action is created or superseded, **Then** a `proposal` event carrying the pending action details is emitted and no business data changes.
- **Given** a second turn request for a conversation with an in-flight turn, **When** it arrives, **Then** it is rejected with a conflict before any model call and the first turn continues unaffected.
- **Given** the model/provider fails or the assistant is unavailable, **When** the turn fails, **Then** an `error` event and safe persisted error row are produced, there is no automatic retry or fabricated reply, the lock is released, and no existing data is corrupted.
- **Given** the new deterministic tests, backend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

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
- **Finished:** 2026-12-25
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assistant/services/assistant-turn.service.ts | Created | Turn orchestration service: validates input/configuration/ownership before writes, acquires a per-conversation in-process in-flight lock, persists the user message before the model call, resolves or rebuilds the host session, composes the server-context/memory/user prompt, streams ordered `delta`/`proposal`/`result`/`error` events, persists proposal rows and the final assistant or safe error row before completion, performs at most one rebuild+re-prompt only for an explicit lost session before output, never retries generic failures, and releases the lock on completion, failure, abort, or iterator abandonment (How steps 1-6) |
| backend/src/modules/assistant/services/session-sync.ts | Created | Session recovery and prompt helpers: `AssistantSessionLostError`/detection, bounded 20-entry recent transcript (4000 code points per entry, excluding the just-persisted current user message, user/assistant text only), stored `opencode_session_id` read/save via `DataSource`, sanitized memory injection, and server role/permission context composition (How steps 3-4) |
| backend/src/modules/assistant/assistant.module.ts | Modified | Registers `ASSISTANT_TOOL_BRIDGE` from the real tool handler maps of assets/categories/dashboard/memory/pending-action services, imports `AssetsModule`, `CategoriesModule`, and `DashboardModule`, and registers/exports `AssistantTurnService` (How step 8) |
| backend/src/modules/assets/assets.module.ts | Modified | Exports `AssetsSearchService` so the assistant read tools can be wired through the exported module service (How step 8) |
| backend/src/modules/dashboard/dashboard.module.ts | Modified | Exports `DashboardService` so the assistant read tools can be wired through the exported module service (How step 8) |
| backend/test/assistant/turn-orchestration/jest.config.json | Created | Dedicated Jest configuration for the deterministic turn-orchestration suite (How step 7) |
| backend/test/assistant/turn-orchestration/assistant-turn.service.spec.ts | Created | Deterministic fake host adapter/tool bridge suite covering persistence ordering, first-turn atomic creation, validation/configuration/ownership preflight, session reuse/missing/lost rebuild, memory isolation/sanitization, ordered deltas and terminal persistence, proposal emission without confirmation, concurrent conflict, safe model failure with no retry, partial-output failure, abort, and iterator abandonment lock release (How step 7) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a valid turn request, When the turn starts, Then the user message is persisted before the model call, follows existing message validation, and the turn runs with the locked-down assistant agent and turn-scoped tools | `assistant-turn.service.spec.ts > persists the user message before the model call and runs with the locked-down agent and turn-scoped tools`; `creates a conversation with its first message atomically and runs the first turn with the new session id`; `rejects invalid input and an unconfigured assistant before persistence or model work`; `rejects a missing or foreign-owned conversation with the shared non-disclosing not-found error` | Pass |
| 2 | Given a conversation with a stored OpenCode session, When the turn runs, Then that session is reused; Given a missing or lost session, Then the session is rebuilt once from the stored transcript and the new session id is saved | `assistant-turn.service.spec.ts > persists the user message before the model call and runs with the locked-down agent and turn-scoped tools` (reuse); `rebuilds a missing session once from a bounded transcript window and persists the new session id`; `rebuilds a lost stored session once and continues the turn without a generic retry` | Pass |
| 3 | Given the current user has a memory summary, When the turn prompt is built, Then only that user's sanitized summary is injected; Given no memory, Then no stale or other-user memory is injected | `assistant-turn.service.spec.ts > injects only the current user sanitized memory summary and omits cleared or stale memory` | Pass |
| 4 | Given the model streams text and then finishes, When the turn completes, Then `delta` events are emitted in order, the final assistant message is stored, and the terminal completion is signaled only after persistence | `assistant-turn.service.spec.ts > emits deltas in order and persists the final assistant message before signaling the result` | Pass |
| 5 | Given a write-proposal tool call, When the pending action is created or superseded, Then a `proposal` event carrying the pending action details is emitted and no business data changes | `assistant-turn.service.spec.ts > emits and persists a proposal from a write-proposal tool result without confirming or changing data` | Pass |
| 6 | Given a second turn request for a conversation with an in-flight turn, When it arrives, Then it is rejected with a conflict before any model call and the first turn continues unaffected | `assistant-turn.service.spec.ts > rejects a second concurrent turn with a conflict before persistence or a model call and releases the lock afterwards` | Pass |
| 7 | Given the model/provider fails or the assistant is unavailable, When the turn fails, Then an `error` event and safe persisted error row are produced, there is no automatic retry or fabricated reply, the lock is released, and no existing data is corrupted | `assistant-turn.service.spec.ts > maps a failed model call to a safe error event and error row with no retry or partial assistant message`; `emits an unavailable error after a partial delta without persisting the partial text or retrying`; `releases the lock on abort without persisting partial output and accepts a later turn`; `releases the lock when the consumer abandons the iterator` | Pass |
| 8 | Given the new deterministic tests, backend type check, lint on changed files, and format check, When they run, Then all pass | `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config test/assistant/turn-orchestration/jest.config.json --runInBand` : 1 suite / 14 tests passed; `npm run typecheck` (`tsc --noEmit`) : passed; `eslint` on all changed source/test files : passed; `prettier --check` on all changed source/test files : passed | Pass |

Commands run from `backend/`: turn-orchestration Jest suite : 1 suite / 14 tests passed; related suites `agent` : 3 suites / 12 tests passed, `tool-bridge` : 1 suite / 10 tests passed, `tools-write-proposal` : 2 suites / 33 tests passed, `opencode` : 2 suites / 16 tests passed with the pre-existing `assistant-boundaries.spec.ts` failure noted in Follow-ups; typecheck, ESLint, and Prettier checks on changed files : passed. Database-backed e2e suites (`conversations`, `pending-actions-lifecycle`) could not run because `TEST_DATABASE_URL` is not set in this environment.

### Deviations
- **Session helper location:** `session-sync.ts` was created under `backend/src/modules/assistant/agent/` per the task's Touches, but `backend/test/assistant/agent/assistant-agent.code-owned.spec.ts` asserts that `modules/assistant/agent/` contains exactly the three static agent source files (`allowlist`, `definition`, `instructions`). The helper was moved to `backend/src/modules/assistant/services/session-sync.ts` (and its imports updated) instead of weakening that existing code-owned agent test; no runtime behavior changed from the plan.
- **Module export extensions (out of Touches):** `backend/src/modules/assets/assets.module.ts` now also exports `AssetsSearchService` and `backend/src/modules/dashboard/dashboard.module.ts` exports `DashboardService`; both already existed as exported-service dependencies of the read tools and were needed to register the real tool bridge in `assistant.module.ts` via Nest DI. This follows the existing `assistant` module dependency rule in [ARCH-045](../ARCHITECTURE.md#arch-045)/[ARCH-049](../ARCHITECTURE.md#arch-049).
- **Proposal transcript row:** the write-proposal tool reports a created pending action in its result; because `AssistantPendingActionsService.createProposal` does not append a transcript row, the turn service extracts the owner-visible pending-action details (`pendingActionId`, `summary`, `operation`, `targetId`, `expiresAt`, `status`) from successful `requiresConfirmation: true` tool results, appends a `proposal` message row (`kind=proposal`, metadata with those fields, `pendingActionId`) and emits the `proposal` event. It never calls `confirm`/`cancel` and never exposes payload/user data.
- **Error contract choices (not fixed by specs):** pre-stream validation uses `VALIDATION_FAILED` details on `message`/`conversationId`/`userId`/`role` matching existing conversation validation; missing/foreign conversations reuse `404 CONVERSATION_NOT_FOUND`; an unconfigured host propagates `AssistantUnavailableError` (`ASSISTANT_UNAVAILABLE`, reason `not_configured`); concurrent turns use `409 ASSISTANT_TURN_IN_PROGRESS`; runtime failures emit the standard `{ error: { code, message } }` envelope with `ASSISTANT_UNAVAILABLE` (for unavailable/lost-after-output/stream failures) or `ASSISTANT_TURN_FAILED`, and persist a safe `error` row with `messageKey` metadata only.
- **Prompt composition:** internal constants in the new service (`ASSISTANT_TURN_FAILED_MESSAGE`, `ASSISTANT_TURN_IN_PROGRESS_MESSAGE`, `ASSISTANT_ERROR_MESSAGE_KEYS`) are exported for [TASK-073](TASK-073-assistant-sse-messages-endpoint.md) mapping; the prompt includes only user message, sanitized memory, signed-in role permission context, and existing agent instructions (language-following), with no locale override or secrets.

### Follow-ups
- **Pre-existing boundary test failure (outside TASK-072 Touches):** `backend/test/assistant/opencode/assistant-boundaries.spec.ts` fails at its relative-import rule (`^(modules/assistant/|config/|common/)`) because the assistant module now legitimately imports exported services from `modules/assets`, `modules/categories`, and `modules/dashboard` (already present in `assistant.module.ts` since [TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md), plus read/write-proposal tool type imports from [TASK-069](TASK-069-assistant-read-tools.md)/[TASK-070](TASK-070-assistant-write-proposal-tools.md) and this task's module wiring). [ARCH-045](../ARCHITECTURE.md#arch-045)/[ARCH-049](../ARCHITECTURE.md#arch-049)/[ARCH-061](../ARCHITECTURE.md#arch-061) explicitly allow the assistant module to import those exported services, so the boundary test needs to be aligned with the approved architecture by a task that owns it rather than weakened here.
- **SSE controller mapping:** [TASK-073](TASK-073-assistant-sse-messages-endpoint.md) should consume `AssistantTurnService.startTurn` / `startNewConversationTurn`, map the natural completion of `events` to exactly one terminal `done` SSE event, and map pre-stream typed errors (`BadRequestException`, `NotFoundException`, `ConflictException`, `AssistantUnavailableError`) to the standard JSON envelope before headers are sent.
- **Proposal persistence ownership:** the service appends a `proposal` row itself because `createProposal` does not; if a later task moves transcript-row appending into `AssistantPendingActionsService.createProposal` (including supersede events), update the turn service hook to avoid duplicate `proposal` rows and cover supersede metadata.
- **Database-backed suites:** `backend/test/assistant/conversations` and `backend/test/assistant/pending-actions-lifecycle` were not run here because `TEST_DATABASE_URL` is unset; run them in CI/with the disposable test database before closing the feature.
- **Package test script:** the new `backend/test/assistant/turn-orchestration/` suite runs through its dedicated Jest config like other assistant suites; `backend/package.json` still has no assistant test script.

