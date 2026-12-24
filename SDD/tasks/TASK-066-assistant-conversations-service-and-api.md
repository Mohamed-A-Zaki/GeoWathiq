# TASK-066: Implement owner-scoped assistant conversation and message persistence APIs

- **Status:** Done
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-060](TASK-060-assistant-schema-migration-and-entities.md), [TASK-062](TASK-062-assistant-opencode-host-adapter.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md), [DB-019](../DATABASE.md#db-019), [DB-020](../DATABASE.md#db-020), [ARCH-053](../ARCHITECTURE.md#arch-053), [ARCH-056](../ARCHITECTURE.md#arch-056), [ARCH-061](../ARCHITECTURE.md#arch-061), [ARCH-063](../ARCHITECTURE.md#arch-063)
- **Touches:** backend/src/modules/assistant/services/assistant-conversations.service.ts, backend/src/modules/assistant/services/assistant-messages.service.ts, backend/src/modules/assistant/controllers/assistant-conversations.controller.ts, backend/src/modules/assistant/dto/assistant-conversation.dto.ts, backend/src/modules/assistant/assistant.module.ts, backend/test/assistant/conversations/
- **Thread:** None
- **Issue:** [#174](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/174)

## What

Implement the owner-scoped conversations and messages persistence services and the JSON REST endpoints to list, read, rename, and delete a user's conversations and list a conversation's messages, plus the atomic helper that creates a conversation from its first user message.

**Out of scope:** The SSE `POST /api/v1/assistant/conversations` and `POST /api/v1/assistant/conversations/:conversationId/messages` endpoints and model turns ([TASK-072](TASK-072-assistant-turn-orchestration.md) and [TASK-073](TASK-073-assistant-sse-messages-endpoint.md)); pending-action lifecycle ([TASK-067](TASK-067-assistant-pending-actions-lifecycle.md) and [TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md)); memory ([TASK-064](TASK-064-assistant-memory-service-and-api.md)); generating assistant titles beyond the [DB-019](../DATABASE.md#db-019) derived default.

## Why

[PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md) requires each user's private chats list with newest-first ordering, rename, permanent delete, and readable history, with no access to another user's chats. [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [DB-019](../DATABASE.md#db-019), [DB-020](../DATABASE.md#db-020), and [ARCH-061](../ARCHITECTURE.md#arch-061) make PostgreSQL the source of truth with hard deletion of messages in one transaction, and planning Q2 fixed how a new conversation is created from the first user message.

## How

1. Create `AssistantConversationsService` over the `assistant_conversations` repository: `list(userId)` returns the user's conversations ordered by `updated_at DESC` with id, title, timestamps, and any last-message preview/meta the UI contract defines; `getOwned(userId, conversationId)` throws the existing not-found behavior without disclosing existence for a missing or foreign conversation; `rename(userId, conversationId, title)` validates a non-empty trimmed title of at most 100 characters and updates title and `updated_at`; `delete(userId, conversationId)` hard-deletes the conversation and its messages/pending actions inside one `DataSource.transaction` in the existing FK cascade order.
2. Add the atomic `createWithFirstMessage(userId, text)` helper for [ARCH-063](../ARCHITECTURE.md#arch-063): in one transaction insert the conversation with a title derived per [DB-019](../DATABASE.md#db-019) (trimmed first user message truncated to 100 characters, with a safe non-empty fallback if trimming yields empty after normalization only if the request validation permits it; invalid/empty user message text is rejected before creation) and insert the first `user_message` event; return the conversation and message identifiers. It must not call the model or write assistant output.
3. Create `AssistantMessagesService` over the `assistant_messages` repository: `listOwned(userId, conversationId)` loads messages in `seq` order after verifying conversation ownership, and helper methods to append immutable events (user_message, assistant_message, proposal, confirmation, cancellation, result, error) with optional `pendingActionId` and sanitized `metadata` and to update conversation `updated_at`; never update or delete an existing message row except through conversation deletion.
4. Create `AssistantConversationsController` at the module root with owner-scoped session auth and OpenAPI annotations: `GET /api/v1/assistant/conversations`, `GET /api/v1/assistant/conversations/:conversationId`, `PATCH /api/v1/assistant/conversations/:conversationId` (rename), `DELETE /api/v1/assistant/conversations/:conversationId`, and `GET /api/v1/assistant/conversations/:conversationId/messages`. Do not add a JSON `POST /conversations` here; the SSE create endpoint belongs to [TASK-073](TASK-073-assistant-sse-messages-endpoint.md). Validate route UUID params with the existing validation pipe conventions and return the standard error envelope for 400/401/403/404/409 as applicable.
5. Add DTOs/OpenAPI annotations in `dto/assistant-conversation.dto.ts`, register the services/controller in `assistant.module.ts`; when the assistant is not configured, the conversation creation/send paths that require the model return the unavailable envelope, while owner-scoped read/rename/delete/list endpoints follow the documented behavior for existing data without calling the model.
6. Add deterministic Supertest tests under `backend/test/assistant/conversations/` covering: list only the owner's conversations newest first; rename validation (empty, whitespace-only, 101 characters rejected; 1 and 100 characters accepted); delete removes conversation, messages, and pending actions and returns 404/not-found on later access; another user's conversation id returns not-found without content disclosure for get/rename/delete/messages; unauthenticated requests return 401; `createWithFirstMessage` inserts conversation and first message atomically with the derived title (trimmed/truncated to 100 characters) and rolls back both on a forced message insert failure; messages list returns `seq` order and includes proposal/result/error kinds with `pendingActionId`.
7. Run the new tests, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** two users each with conversations, **When** user A calls `GET /api/v1/assistant/conversations`, **Then** only A's conversations are returned newest first and B's conversation ids are absent.
- **Given** user A renames their conversation with `PATCH /api/v1/assistant/conversations/:conversationId`, **When** the trimmed title has 1 to 100 characters, **Then** it is saved; **When** it is empty, whitespace-only, or 101 characters, **Then** it is rejected with the validation error envelope.
- **Given** user A deletes their conversation, **When** `DELETE /api/v1/assistant/conversations/:conversationId` succeeds, **Then** the conversation, its messages, and its pending actions are permanently removed in one transaction.
- **Given** a conversation id owned by user B or a missing id, **When** user A calls get, rename, delete, or list messages, **Then** the response does not disclose whether the conversation exists and no data is changed.
- **Given** a valid first message, **When** `createWithFirstMessage` runs, **Then** exactly one conversation row with a non-empty title of at most 100 characters derived from the first message and one `user_message` row exist after the transaction, and zero rows exist if the transaction fails.
- **Given** an existing conversation with transcript events, **When** the owner calls `GET /api/v1/assistant/conversations/:conversationId/messages`, **Then** messages are returned in ascending `seq` order with their kind, content, metadata, pending-action link, and created time.
- **Given** the new tests, backend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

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

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-24 (chat); recorded as [ARCH-063](../ARCHITECTURE.md#arch-063).

## Spec changes

None (the endpoint behavior is recorded in [ARCH-063](../ARCHITECTURE.md#arch-063), triggered by [TASK-073](TASK-073-assistant-sse-messages-endpoint.md)).

## Implementation record

- **Started:** 2026-12-24
- **Finished:** 2026-12-24
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assistant/services/assistant-conversations.service.ts | Created | Owner-scoped `AssistantConversationsService` on the injected TypeORM `DataSource`: `list` newest first, `getOwned`, `rename` (trimmed 1-100 code-point validation + `updated_at`), transactional child-before-parent `delete`, and atomic `createWithFirstMessage` with [DB-019](../DATABASE.md#db-019) derived title and first `user_message` (How steps 1 and 2) |
| backend/src/modules/assistant/services/assistant-messages.service.ts | Created | Owner-scoped `AssistantMessagesService`: `listOwned` after ownership verification in ascending `seq`, `appendEvent` for all seven immutable kinds with recursive metadata sanitization and `pendingActionId`, plus `touchConversation`; no existing message row is updated or deleted except through conversation deletion (How step 3) |
| backend/src/modules/assistant/controllers/assistant-conversations.controller.ts | Created | Session-scoped `GET`, `GET /:conversationId`, `PATCH /:conversationId`, `DELETE /:conversationId`, and `GET /:conversationId/messages` JSON routes with UUID pipe validation, non-disclosing not-found behavior, OpenAPI annotations, and no JSON `POST` route (How step 4) |
| backend/src/modules/assistant/dto/assistant-conversation.dto.ts | Created | OpenAPI response/list DTOs for conversations and messages, `RenameAssistantConversationDto`, and shared title validation helper (`TITLE_REQUIRED`/`TITLE_LENGTH`) (How step 5) |
| backend/src/modules/assistant/assistant.module.ts | Modified | Registers and exports `AssistantConversationsService` and `AssistantMessagesService` and registers `AssistantConversationsController` while preserving the existing memory controller/service and host adapter providers (How step 5) |
| backend/test/assistant/conversations/jest.config.json | Created | Dedicated Jest config for the assistant conversations e2e suite (How step 6) |
| backend/test/assistant/conversations/env.setup.ts | Created | Test environment defaults with an unconfigured assistant by default (How step 6) |
| backend/test/assistant/conversations/helpers/conversations-test-database.ts | Created | Fresh migration reset helper for the disposable test database (How step 6) |
| backend/test/assistant/conversations/assistant-conversations.e2e-spec.ts | Created | Supertest/DB suite covering owner-only newest-first list, rename boundaries and envelopes, transactional cascade delete, foreign/missing non-disclosure, 401/400 checks, atomic create and forced-failure rollback, ordered transcript kinds/metadata/pending links, unconfigured behavior, and OpenAPI presence (How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given two users each with conversations, When user A calls `GET /api/v1/assistant/conversations`, Then only A's conversations are returned newest first and B's conversation ids are absent | `assistant-conversations.e2e-spec.ts > lists only the caller's conversations newest first for both roles` (admin and viewer lists, newest-first order, shape, foreign id/title absent) | Pass |
| 2 | Given user A renames their conversation with `PATCH /api/v1/assistant/conversations/:conversationId`, When the trimmed title has 1 to 100 characters, Then it is saved; When it is empty, whitespace-only, or 101 characters, Then it is rejected with the validation error envelope | `assistant-conversations.e2e-spec.ts > rejects empty, whitespace-only, and 101-character titles and accepts 1-100 characters` (also missing title, trimming, unchanged row after rejection, updated `updated_at`) | Pass |
| 3 | Given user A deletes their conversation, When `DELETE /api/v1/assistant/conversations/:conversationId` succeeds, Then the conversation, its messages, and its pending actions are permanently removed in one transaction | `assistant-conversations.e2e-spec.ts > permanently deletes the owned conversation tree and returns not-found afterwards` (204, zero rows in all three tables, later get/messages/rename/delete return 404) | Pass |
| 4 | Given a conversation id owned by user B or a missing id, When user A calls get, rename, delete, or list messages, Then the response does not disclose whether the conversation exists and no data is changed | `assistant-conversations.e2e-spec.ts > returns the same not-found envelope for a foreign conversation id and changes nothing`; `returns the same not-found envelope for a missing conversation id on every operation` (identical `CONVERSATION_NOT_FOUND` body, no content in body, row counts and updated_at unchanged) | Pass |
| 5 | Given a valid first message, When `createWithFirstMessage` runs, Then exactly one conversation row with a non-empty title of at most 100 characters derived from the first message and one `user_message` row exist after the transaction, and zero rows exist if the transaction fails | `assistant-conversations.e2e-spec.ts > inserts one conversation with a trimmed derived title and one user_message without calling the model`; `truncates the derived title to 100 code points and stores trimmed user text`; `rejects empty or whitespace-only first message text before creating any row`; `rolls back both the conversation and the message when the message insert fails` (forced message trigger failure; zero rows) | Pass |
| 6 | Given an existing conversation with transcript events, When the owner calls `GET /api/v1/assistant/conversations/:conversationId/messages`, Then messages are returned in ascending `seq` order with their kind, content, metadata, pending-action link, and created time | `assistant-conversations.e2e-spec.ts > returns the transcript in ascending seq order with all kinds, metadata, and pending-action links` (all seven kinds, ascending numeric `seq`, proposal/result pending links, metadata and secret redaction, `updated_at` touched); `rejects appending to a foreign conversation without creating a message` | Pass |
| 7 | Given the new tests, backend type check, lint on changed files, and format check, When they run, Then all pass | New Jest suite: 1 suite / 15 tests passed; `yarn typecheck`: passed; `yarn build`: passed; ESLint on changed files: passed; Prettier check on changed files: passed; `yarn format:check` remains red only on two unrelated in-progress [TASK-069](TASK-069-assistant-read-tools.md) files outside this task's Touches | Pass |

Commands run (from `backend/` unless noted):
- Disposable PostgreSQL 19 cluster with PostGIS and pg_trgm on `127.0.0.1:55466`, `TEST_DATABASE_URL=postgres://postgres@127.0.0.1:55466/geowathiq_conversations_test`; `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assistant/conversations/jest.config.json --runInBand` : 1 suite / 15 tests passed (cluster stopped and data directory removed afterwards; development database untouched).
- `yarn typecheck` : passed.
- `yarn build` : passed.
- `yarn eslint src/modules/assistant/services/assistant-conversations.service.ts src/modules/assistant/services/assistant-messages.service.ts src/modules/assistant/controllers/assistant-conversations.controller.ts src/modules/assistant/dto/assistant-conversation.dto.ts src/modules/assistant/assistant.module.ts test/assistant/conversations/assistant-conversations.e2e-spec.ts test/assistant/conversations/env.setup.ts test/assistant/conversations/helpers/conversations-test-database.ts` : passed.
- `yarn prettier --check src/modules/assistant/services/assistant-conversations.service.ts src/modules/assistant/services/assistant-messages.service.ts src/modules/assistant/controllers/assistant-conversations.controller.ts src/modules/assistant/dto/assistant-conversation.dto.ts src/modules/assistant/assistant.module.ts "test/assistant/conversations/**/*.ts"` : passed.
- `yarn format:check` (whole `src` + `test`) : failed only on unrelated in-progress [TASK-069](TASK-069-assistant-read-tools.md) files `src/modules/assistant/tools/assistant-read.tools.ts` and `test/assistant/tools-read/assistant-read-tools.boundaries.spec.ts`, which are outside this task's Touches and were left untouched.

### Deviations
- **Controller path:** placed at `backend/src/modules/assistant/controllers/assistant-conversations.controller.ts` to match the task's `Touches` list and the [TASK-064](TASK-064-assistant-memory-service-and-api.md) controller precedent, instead of How step 4's "at the module root" wording.
- **Response contract choices (no exact JSON field contract in specs):** conversation responses are `{ id, title, createdAt, updatedAt }` with no last-message preview ([DS-047](../design-system/README.md#ds-047) says "where the API provides it" and defines no preview field); unpaginated lists use `{ items: [...] }` matching existing list endpoints; messages are `{ id, seq, kind, content, metadata, pendingActionId, createdAt }` with numeric `seq`; `DELETE` returns `204 No Content` matching the existing category delete convention.
- **Error codes:** both missing and foreign conversations use the same `404` `CONVERSATION_NOT_FOUND` / `Conversation not found` envelope; validation uses `VALIDATION_FAILED` with `TITLE_REQUIRED`/`TITLE_LENGTH`, `CONVERSATION_ID_INVALID`, and `MESSAGE_REQUIRED`/`MESSAGE_INVALID` details.
- **Message normalization and sanitization:** `createWithFirstMessage` trims and validates first-message text before the transaction and derives the title by truncating trimmed text to 100 Unicode code points; `appendEvent` sanitizes metadata strings recursively with the existing `sanitizeMemorySummary` sanitizer, checks ownership in the same transaction, and updates `updated_at` there.
- **Unconfigured assistant:** the JSON conversation endpoints and services do not inject or call the host adapter or gate on model configuration, so owner-scoped list/read/rename/delete/messages and atomic creation work for existing data without model configuration; verified with an unconfigured app whose host adapter records zero calls.
- **`assistant.module.ts`:** edited additively to preserve the existing uncommitted memory controller/service registration and host adapter providers from [TASK-064](TASK-064-assistant-memory-service-and-api.md).

### Follow-ups
- **Assistant message length limit:** no numeric user-message limit exists in the approved specs or shared limits; [TASK-073](TASK-073-assistant-sse-messages-endpoint.md) refers to an "existing message limit", so that task or its owning decision should define/reuse one rather than silently inventing a limit here.
- **Dedicated test script:** like the existing assistant suites, this suite runs through its own Jest config; `backend/package.json` has no assistant test script yet and was outside this task's Touches.
- **Repo-wide format check:** two uncommitted [TASK-069](TASK-069-assistant-read-tools.md) files currently fail `yarn format:check`; format or fix them in that task/thread. Task-scoped Prettier check passed.
- **Frontend contract:** [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md) should mirror the `{ items }` list wrappers, conversation/message field names, and `CONVERSATION_NOT_FOUND` behavior documented above.
