# TASK-075: Add the assistant REST/SSE API client, query keys, and TanStack Query hooks

- **Status:** Ready
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-064](TASK-064-assistant-memory-service-and-api.md), [TASK-066](TASK-066-assistant-conversations-service-and-api.md), [TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md), [TASK-073](TASK-073-assistant-sse-messages-endpoint.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-001](../tdrs/TDR-001-typescript.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-030](../tdrs/TDR-030-assistant-shared-memory-summary.md), [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-054](../ARCHITECTURE.md#arch-054), [ARCH-058](../ARCHITECTURE.md#arch-058), [ARCH-063](../ARCHITECTURE.md#arch-063)
- **Touches:** frontend/src/features/assistant/api/, frontend/src/features/assistant/types/
- **Thread:** None
- **Issue:** [#183](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/183)

## What

Create the frontend assistant API layer: typed REST calls for conversations, messages, pending-action confirm/cancel, and memory; an SSE streaming client for the two POST turn endpoints using the duplicated named-event constants; TanStack Query keys and hooks with cache invalidation; and exported TypeScript types matching the backend contract.

**Out of scope:** UI components and pages ([TASK-076](TASK-076-assistant-conversation-list-components.md) to [TASK-080](TASK-080-assistant-chats-page-and-route.md)); backend endpoints; browser-native EventSource (the endpoints are authenticated POST streams, so a fetch/ReadableStream parser is used); generated OpenAPI clients.

## Why

[ARCH-030](../ARCHITECTURE.md#arch-030), [TDR-006](../tdrs/TDR-006-tanstack-query.md), and [ARCH-058](../ARCHITECTURE.md#arch-058) require Axios in `shared/lib/api` with per-feature query keys and TanStack Query hooks and cache invalidation in `features/assistant/api/`. [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-054](../ARCHITECTURE.md#arch-054), and [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md) require the named SSE event constants duplicated in the frontend and strict parsing with the terminal `done` event and standard error envelope.

## How

1. Create `frontend/src/features/assistant/types/assistant.types.ts` with the API types duplicated from the OpenAPI contract ([ARCH-019](../ARCHITECTURE.md#arch-019)): conversation summary/detail, message kinds and metadata, pending action and its six statuses, action types, memory `{ summary, updatedAt }`, standard error envelope, and the five SSE event payload shapes. Include the SSE event-name constants object (`DELTA`, `PROPOSAL`, `RESULT`, `ERROR`, `DONE` with values `delta`, `proposal`, `result`, `error`, `done`) as the single frontend source for the string literals.
2. Create `frontend/src/features/assistant/api/assistant.keys.ts` with per-feature TanStack Query keys (conversations list, conversation detail, messages, memory) and `frontend/src/features/assistant/api/assistant.api.ts` using the shared Axios client for the REST calls `GET /assistant/conversations`, `GET/PATCH/DELETE /assistant/conversations/:id`, `GET /assistant/conversations/:id/messages`, `POST /assistant/conversations/:id/pending-actions/:pendingActionId/confirm`, `POST /assistant/conversations/:id/pending-actions/:pendingActionId/cancel`, `GET/DELETE /assistant/memory`; the SSE stream calls for `POST /assistant/conversations` and `POST /assistant/conversations/:id/messages` live in the dedicated streaming helper below.
3. Implement the SSE parsing helper (`assistant.sse.ts`): use `fetch` with credentials and `Accept: text/event-stream`, read the response body via `ReadableStream` with a UTF-8 decoder that buffers partial lines/chunks, parse `event:` and `data:` fields (including multi-line `data:` and multiple events per chunk), dispatch typed callbacks for `delta`, `proposal`, `result`, `error`, and `done`, ignore SSE comments/unknown events safely, treat a non-OK response as the standard JSON error envelope, treat an `error` event `data` as the standard envelope, and support `AbortSignal` so leaving the page or starting a new turn cancels the stream. The terminal `done` event ends parsing exactly once; a stream that ends without `done` is reported as an error to the caller (no auto-retry).
4. Create TanStack Query hooks (for example `useConversationsQuery`, `useConversationQuery`, `useConversationMessagesQuery`, `useRenameConversationMutation`, `useDeleteConversationMutation`, `useConfirmPendingActionMutation`, `useCancelPendingActionMutation`, `useMemoryQuery`, `useClearMemoryMutation`, and a `useAssistantTurn`/streaming controller hook that drives optimistic user/assistant streaming state with the first-turn create flow returning the new conversation id so the URL can be updated). Invalidate the appropriate conversation list/detail/messages keys on rename, delete, confirm, cancel, and turn completion, and memory key on clear. Surface typed errors with the backend error code/message without retrying failed turns automatically.
5. Add Vitest/RTL-level unit tests colocated in `frontend/src/features/assistant/api/` covering: SSE parser handles split chunks, multiple events per chunk, multi-line data, comments, all five event names, non-OK JSON envelope, `error` event envelope followed by `done`, stream ending without `done`, and abort; hooks call the right endpoints and invalidate the right keys; first-turn create streams and returns the new conversation id; failed mutations/turns do not auto-retry; no event-name string literals for the five events are used outside the constants module in the assistant feature.
6. Run the new tests and existing frontend tests affected, frontend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** the assistant API types and constants, **When** imported, **Then** conversation, message, pending-action, memory, error-envelope, and SSE payload types match the backend OpenAPI contract, and the five SSE event names are defined once in the frontend constants with the exact lowercase values.
- **Given** a chunked or multi-event SSE response, **When** parsed, **Then** each named event is delivered in order with its parsed JSON payload and exactly one terminal `done` ends the stream.
- **Given** a non-OK response before streaming or an `error` event after streaming starts, **When** the client handles it, **Then** it surfaces the standard `{ error: { code, message, details? } }` envelope to the caller with no fabricated reply and no automatic retry.
- **Given** a caller aborts the request or component unmounts mid-stream, **When** the abort fires, **Then** the fetch is cancelled and no further state updates occur.
- **Given** the mutation hooks, **When** rename, delete, confirm, cancel, clear-memory, or a completed turn succeeds, **Then** the corresponding conversation list/detail/messages/memory query caches are invalidated.
- **Given** the backend REST routes in [TASK-064](TASK-064-assistant-memory-service-and-api.md), [TASK-066](TASK-066-assistant-conversations-service-and-api.md), [TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md), and [TASK-073](TASK-073-assistant-sse-messages-endpoint.md), **When** the client calls them, **Then** paths, methods, and request bodies match.
- **Given** the new API-layer tests, frontend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes

None
