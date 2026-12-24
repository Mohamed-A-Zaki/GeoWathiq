# TASK-073: Add the SSE conversation create and message endpoints

- **Status:** Ready
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-066](TASK-066-assistant-conversations-service-and-api.md), [TASK-072](TASK-072-assistant-turn-orchestration.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md), [ARCH-053](../ARCHITECTURE.md#arch-053), [ARCH-054](../ARCHITECTURE.md#arch-054), [ARCH-055](../ARCHITECTURE.md#arch-055), [ARCH-063](../ARCHITECTURE.md#arch-063)
- **Touches:** backend/src/modules/assistant/controllers/assistant-sse.controller.ts, backend/src/modules/assistant/dto/assistant-sse.dto.ts, backend/src/modules/assistant/sse/assistant-sse-writer.ts, backend/src/modules/assistant/assistant.module.ts, backend/test/assistant/sse/
- **Thread:** None
- **Issue:** [#181](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/181)

## What

Add the two SSE endpoints `POST /api/v1/assistant/conversations` (first user message creates the conversation and streams the first turn) and `POST /api/v1/assistant/conversations/:conversationId/messages` (later messages), emitting named JSON `delta`, `proposal`, `result`, `error`, and terminal `done` events with the standard error envelope before streaming.

**Out of scope:** JSON conversation CRUD and message listing ([TASK-066](TASK-066-assistant-conversations-service-and-api.md)); turn logic internals ([TASK-072](TASK-072-assistant-turn-orchestration.md)); pending-action confirm/cancel endpoints ([TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md)); WebSocket or a new streaming library; frontend streaming client ([TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md)); live-model tests ([TASK-081](TASK-081-assistant-live-model-tests.md)).

## Why

[TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md) and [ARCH-053](../ARCHITECTURE.md#arch-053)/[ARCH-054](../ARCHITECTURE.md#arch-054) define the SSE event contract and standard error envelope, and planning Q2/Q4 recorded [ARCH-063](../ARCHITECTURE.md#arch-063) (create with first message on the SSE route) and the shared event constant and error payload rules. [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) requires clear unavailable/error behavior without auto-retry.

## How

1. Create `backend/src/modules/assistant/sse/assistant-sse-writer.ts` implementing `text/event-stream` output with named events `delta`, `proposal`, `result`, `error`, and terminal `done`, each with JSON `data`; set the SSE headers used by the existing stack (content type, no caching, keep-alive/comments as needed), flush each event, and always write exactly one terminal `done` event whether the turn succeeded or errored after streaming started. Define the event-name constants in this file for the backend and document them for duplication in the frontend per [ARCH-019](../ARCHITECTURE.md#arch-019) and [ARCH-054](../ARCHITECTURE.md#arch-054).
2. Create `AssistantSseController` at the root of `modules/assistant/` with session auth and per-request account/role checks: `POST /api/v1/assistant/conversations` accepts `{ message }` (validated non-empty text with the existing message limit), creates the conversation and first user message atomically via the [TASK-066](TASK-066-assistant-conversations-service-and-api.md) helper per [ARCH-063](../ARCHITECTURE.md#arch-063), then runs the first turn through `AssistantTurnService`, streaming SSE; `POST /api/v1/assistant/conversations/:conversationId/messages` accepts `{ message }`, verifies ownership (foreign or missing conversation returns the non-disclosing not-found envelope before streaming), persists and runs the turn, streaming SSE.
3. Validate everything that can fail before streaming first: invalid body, unauthenticated/disabled account, unconfigured assistant/unavailable model at start, foreign/missing conversation, or an already in-flight turn returns the standard `{ error: { code, message, details? } }` JSON envelope with the appropriate 400/401/403/404/409/503 status and does not create or persist anything when creation is rejected; once headers are sent, failures are delivered as an `error` event with the same envelope shape as `data`, followed by `done`.
4. Ensure client disconnect aborts the turn cleanly (releases the in-flight lock; persisted user message and any error/result remain consistent per [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md)) without crashing the process; no automatic retry is performed.
5. Add OpenAPI annotations/DTOs in `dto/assistant-sse.dto.ts` describing both routes, the request body, and all five named SSE events with their JSON payload shapes and the standard error envelope; confirm the generated OpenAPI document at `/api/docs` lists the SSE endpoints and events consistently with the rest of the API.
6. Add deterministic Supertest tests under `backend/test/assistant/sse/` with fake turn/host adapter verifying: create endpoint persists exactly one conversation and one first user message in one transaction and streams events ending with a single `done`; invalid body/unconfigured assistant/conflict before streaming returns the JSON error envelope and creates nothing; later-message endpoint rejects foreign conversation without disclosure; SSE headers and named JSON events (`delta`, `proposal`, `result`, `error`, terminal `done`) are emitted in the correct shape; a failure after streaming begins yields `error` envelope event then `done`; client abort releases the lock and allows a following turn.
7. Register the controller in `assistant.module.ts`; run the new tests, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** a signed-in user sends a valid first message to `POST /api/v1/assistant/conversations`, **When** the request succeeds, **Then** exactly one conversation (title per [DB-019](../DATABASE.md#db-019)) and its first `user_message` are created atomically and the response is `text/event-stream` with named JSON events ending in one terminal `done`.
- **Given** an existing owned conversation, **When** the user posts a message to `POST /api/v1/assistant/conversations/:conversationId/messages`, **Then** the user message is persisted before the model call and the stream uses the same event contract and turn rules as the create endpoint.
- **Given** an invalid body, unauthenticated or disabled user, unconfigured assistant, missing/foreign conversation, or a conversation with an in-flight turn, **When** the request fails before streaming, **Then** the response is the standard `{ error: { code, message, details? } }` JSON envelope with the right status, no SSE stream starts, and (for create) no conversation or message row is created.
- **Given** a failure after streaming has started, **When** the turn errors, **Then** an `error` event whose `data` uses the standard error envelope is emitted, followed by exactly one terminal `done` event.
- **Given** events emitted during a turn with text, a proposal, and a result, **When** the stream is read, **Then** event names are exactly `delta`, `proposal`, `result`, `error`, and `done`, each `data` line is valid JSON, and the frontend-visible shapes match the OpenAPI documentation.
- **Given** the client disconnects mid-turn, **When** the connection closes, **Then** the turn is aborted cleanly, the in-flight lock is released, persisted rows remain consistent, and a subsequent message on that conversation is accepted.
- **Given** the OpenAPI documentation and the new tests, **When** reviewed and run, **Then** both SSE routes and all five events are documented and the tests, backend type check, lint on changed files, and format check all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q2:** How should a new conversation be created from its first message while matching [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md)/[DB-019](../DATABASE.md#db-019) and [ARCH-053](../ARCHITECTURE.md#arch-053)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `POST /api/v1/assistant/conversations` accepts the first user message, creates the conversation and first user message atomically (title derived per [DB-019](../DATABASE.md#db-019)), and returns SSE for the first turn; later messages use `POST /conversations/:id/messages` (Recommended) | ✅ | ✅ |
| B | `POST /conversations` creates an empty conversation with a temporary title and the first message updates it | | |
| C | Client-generated UUID with create-on-first-send; remove `POST` create from [ARCH-053](../ARCHITECTURE.md#arch-053) | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-24 (chat).

**Q4:** What SSE event types and error payload shape should the streaming API use?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Named events `delta`, `proposal`, `result`, `error`, and terminal `done` with JSON data; constants duplicated in both apps plus OpenAPI docs; SSE `error` data uses the standard `{ error: { code, message, details? } }` envelope (Recommended) | ✅ | ✅ |
| B | Single `message` event distinguishing types in the JSON payload | | |
| C | Named events but a bespoke error payload shape | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-24 (chat).

## Spec changes

- [ARCHITECTURE.md](../ARCHITECTURE.md#arch-063) added as [ARCH-063](../ARCHITECTURE.md#arch-063): `POST /api/v1/assistant/conversations` accepts the first user message, atomically creates the conversation and first user message (title per [DB-019](../DATABASE.md#db-019)), and streams the first turn as SSE with the same events and turn rules as later messages; later messages use `POST /api/v1/assistant/conversations/:conversationId/messages`.
