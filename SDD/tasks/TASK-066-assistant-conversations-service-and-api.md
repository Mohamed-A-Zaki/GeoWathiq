# TASK-066: Implement owner-scoped assistant conversation and message persistence APIs

- **Status:** Ready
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
