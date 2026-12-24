# TASK-073: Add the SSE conversation create and message endpoints

- **Status:** In progress
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-066](TASK-066-assistant-conversations-service-and-api.md), [TASK-072](TASK-072-assistant-turn-orchestration.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md), [ARCH-053](../ARCHITECTURE.md#arch-053), [ARCH-054](../ARCHITECTURE.md#arch-054), [ARCH-055](../ARCHITECTURE.md#arch-055), [ARCH-063](../ARCHITECTURE.md#arch-063)
- **Touches:** backend/src/modules/assistant/controllers/assistant-sse.controller.ts, backend/src/modules/assistant/dto/assistant-sse.dto.ts, backend/src/modules/assistant/sse/assistant-sse-writer.ts, backend/src/modules/assistant/assistant.module.ts, backend/test/assistant/sse/
- **Thread:** main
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

## Implementation record

- **Started:** 2026-12-24
- **Finished:** 2026-12-25
- **Result:** In progress (Awaiting verification: the DB-backed `backend/test/assistant/conversations/assistant-conversations.e2e-spec.ts` suite could not be run because `TEST_DATABASE_URL` is unset in this environment; run it with a test PostgreSQL database before marking Done)

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assistant/sse/assistant-sse-writer.ts | Created | Named SSE event constants (`delta`, `proposal`, `result`, `error`, `done`), JSON `data` serialization, SSE headers, flushes each event, idempotent single terminal `done` (How step 1) |
| backend/src/modules/assistant/dto/assistant-sse.dto.ts | Created | `SendAssistantMessageDto` validation plus OpenAPI DTOs, examples, `x-sse-events` extension, and decorators for both routes and all five events (How step 5) |
| backend/src/modules/assistant/controllers/assistant-sse.controller.ts | Created | `AssistantSseController` with both POST SSE routes, pre-stream JSON error envelopes, abort-to-turn wiring, and post-stream `error` then `done` handling (How steps 2-4) |
| backend/src/modules/assistant/assistant.module.ts | Modified | Registered `AssistantSseController` (How step 7) |
| backend/test/assistant/sse/jest.config.json | Created | Jest config for the deterministic SSE suite |
| backend/test/assistant/sse/assistant-sse.controller.spec.ts | Created | 12 deterministic Supertest tests using a fake turn/host adapter, store, and DataSource covering all acceptance criteria and OpenAPI documentation (How step 6) |
| backend/test/assistant/conversations/assistant-conversations.e2e-spec.ts | Modified | Updated the two stale OpenAPI assertions that expected no `post` on the two assistant paths, per the user's written choice on 2026-12-25 (outside original Touches; see Deviations) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Valid first message creates exactly one conversation and first user message atomically and streams named JSON events ending in one `done` | `assistant-sse.controller.spec.ts > POST /api/v1/assistant/conversations creates the conversation and first message atomically and streams the first turn` | Pass |
| 2 | Owned conversation later message persists the user message before the model call and uses the same event contract and turn rules | `assistant-sse.controller.spec.ts > POST /api/v1/assistant/conversations/:conversationId/messages streams a later turn and persists the user message before the host call` | Pass |
| 3 | Invalid body, unauthenticated/disabled user, unconfigured assistant, missing/foreign conversation, or in-flight turn returns the JSON envelope with the right status, starts no SSE stream, and creates nothing on rejected create | `assistant-sse.controller.spec.ts > rejects invalid ...`, `rejects disabled accounts and roles without assistant access`, `returns 503 without streaming when the assistant is not configured`, `returns 404 for a missing or foreign conversation without starting a stream`, `returns 409 without streaming when a turn is already in flight` | Pass |
| 4 | Failure after streaming started emits an `error` event with the standard envelope then exactly one `done` | `assistant-sse.controller.spec.ts > emits an error envelope event followed by a single done when a turn fails after streaming starts`, `streams an assistant unavailable error event when the host adapter throws AssistantUnavailableError` | Pass |
| 5 | Event names are exactly `delta`, `proposal`, `result`, `error`, and `done`; every `data` line is valid JSON; shapes match OpenAPI | `assistant-sse.controller.spec.ts` stream-contract tests asserting SSE headers and parsed JSON payloads for each event, including proposal shape | Pass |
| 6 | Client disconnect mid-turn aborts cleanly, releases the in-flight lock, leaves persisted rows consistent, and allows a subsequent message | `assistant-sse.controller.spec.ts > aborting the client connection mid-turn releases the in-flight lock for the next message` | Pass |
| 7 | Both SSE routes and all five events are documented and tests, type check, lint, and format pass | `assistant-sse.controller.spec.ts > documents both SSE routes, the request DTO, the error envelope, and all five named events in OpenAPI` (asserts generated `/api/docs-json` paths, `text/event-stream`, `x-sse-events`, payload schemas and examples); typecheck, ESLint, Prettier | Pass |

Commands run:
- `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config test/assistant/sse/jest.config.json --runInBand` (backend/) : 1 suite passed, 12 tests passed
- `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config test/assistant/turn-orchestration/jest.config.json --runInBand` (backend/) : 1 suite passed, 14 tests passed (dependency regression check)
- `npm run typecheck` (backend/) : passed
- `.\node_modules\.bin\eslint.cmd ...` on all changed files : passed with no output
- `.\node_modules\.bin\prettier.cmd --check ...` on all changed files : all matched files use Prettier code style
- DB-backed `backend/test/assistant/conversations/assistant-conversations.e2e-spec.ts` : Not run — `TEST_DATABASE_URL` is unset in this environment

### Deviations
- **Message length limit:** How step 2 says to validate non-empty text "with the existing message limit", but no numeric assistant-message length limit exists in the approved specs; the controller/DTO uses the same trimmed non-empty validation as the existing assistant conversation service and invents no limit. Recorded as a follow-up.
- **Out-of-Touches test update:** `backend/test/assistant/conversations/assistant-conversations.e2e-spec.ts` asserted that both assistant paths had no `post` operation, which contradicts the new SSE POST routes. The user answered "Update stale assertions (Recommended)" on 2026-12-25, and only those assertions (plus the test title) were updated to expect the SSE POST routes and `text/event-stream` content.
- **Unavailable handling:** `ApiExceptionFilter` rewrites bodies for status >= 500 exceptions, so the controller catches `AssistantUnavailableError` before streaming and writes the 503 standard envelope directly instead of relying on the filter.
- **Abort edge case:** The abort signal is wired to both response `close` (when not already ended) and request `aborted`; on abort the controller stops iterating and calls the turn iterator's `return()` if not completed so the in-flight lock is released.

### Follow-ups
- Confirm and record whether the assistant message request needs a numeric maximum length in the owning spec; if added, update DTO validation and tests.
- Run `backend/test/assistant/conversations/assistant-conversations.e2e-spec.ts` against a test PostgreSQL database (`TEST_DATABASE_URL`) to verify the updated OpenAPI assertions and the full DB-backed conversation suite.
- Record the Touches update for `backend/test/assistant/conversations/assistant-conversations.e2e-spec.ts` in the task record or tracker if required.
- Pre-existing unrelated failure observed outside this task: `backend/test/assistant/opencode/assistant-boundaries.spec.ts`; not investigated or changed here.

