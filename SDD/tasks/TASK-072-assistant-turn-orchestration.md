# TASK-072: Implement assistant turn orchestration with persistence, memory injection, and in-flight locking

- **Status:** Ready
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
