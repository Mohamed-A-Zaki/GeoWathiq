# TASK-107: Show current pending-action state on persisted proposal cards

- **Status:** Ready
- **Date:** 2026-12-27
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [ARCH-051](../ARCHITECTURE.md#arch-051), [ARCH-052](../ARCHITECTURE.md#arch-052)
- **Touches:** backend/src/modules/assistant/services/assistant-messages.service.ts, backend/src/modules/assistant/services/assistant-pending-actions.service.ts, backend/src/modules/assistant/dto/assistant-conversation.dto.ts, backend/test/assistant/conversations/, backend/test/assistant/pending-actions-lifecycle/, frontend/src/features/assistant/components/thread/, frontend/src/features/assistant/components/pending-action/, frontend/src/features/assistant/pages/AssistantChatsPage.tsx, frontend/src/features/assistant/pages/AssistantChatsPage.test.tsx, e2e/assistant.spec.ts
- **Thread:** None
- **Issue:** [#214](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/214)

## What

Return each persisted proposal message with its conversation's current pending-action state so reloaded and revisited transcripts render the resolved, failed, cancelled, expired, or superseded card as read-only with its outcome.

**Out of scope:** Stored message rows and schema (messages stay append-only), new endpoints, SSE event contract changes, and shared-memory concurrency ([TASK-106](TASK-106-atomic-shared-memory-updates.md)).

## Why

[FEAT-005](../features/FEAT-005-ai-assistant.md) code review finding 2 (2026-12-27): a proposal's persisted `proposal` event metadata records `status: 'pending'` once when the turn runs ([TASK-077](TASK-077-assistant-thread-composer-components.md)), and the messages endpoint returns stored rows unchanged, so after confirm, cancel, failure, expiry, or supersede a reload or chat switch still shows an enabled `pending` card whose actions the server then rejects. [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md) and [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md) require the UI to reflect the authoritative server state and outcome, and [TASK-078](TASK-078-assistant-pending-action-card.md) requires resolved proposals to be read-only. The existing messages response metadata is the contract ([TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md)), so no spec change is needed.

## How

1. Add an owner-scoped read in `AssistantPendingActionsService` that loads the current pending-action rows for a user's conversation (or a set of pending-action ids), transitions any `pending` row whose `expires_at` is at or before now to `expired` through the existing expiry path, and returns each action's `status`, `result`, `failureReason`, and `expiresAt`.
2. In `AssistantMessagesService.listOwned`, after loading the owned conversation's messages, overlay each `proposal` event's metadata with the current pending-action state matched by `pendingActionId`; leave non-proposal messages unchanged, leave stored message rows immutable, and keep the existing response envelope. Update the `AssistantMessageResponseDto` metadata documentation to state that proposal metadata carries the current pending-action state on read.
3. Extend the frontend proposal metadata mapping (`extractProposal` in `thread.utils.ts`, `ThreadProposal` in `thread.types.ts`, and `toCardViewModel` in `AssistantChatsPage.tsx`) to carry `status`, `result`, and `failureReason` from the messages response into the card view model.
4. Change `onReconcile` in `AssistantChatsPage.tsx` to await the authoritative messages refetch (returning its promise) so the [TASK-078](TASK-078-assistant-pending-action-card.md) card's reconcile path settles on fresh server state after confirm, cancel, a 409 conflict, or expiry; ensure terminal, superseded, and expired cards render read-only with their result or failure reason.
5. Update the exact proposal metadata expectation in `backend/test/assistant/conversations/assistant-conversations.e2e-spec.ts` and add integration tests in `backend/test/assistant/conversations/` and `backend/test/assistant/pending-actions-lifecycle/` for projected state after confirm, cancel, failure, expiry, and supersede, plus owner isolation.
6. Update the Playwright mock backend in `e2e/assistant.spec.ts` to project each proposal message's current pending-action state when serving the messages list, and add reload/chat-switch coverage for confirmed, cancelled, superseded, and expired cards; update `AssistantChatsPage.test.tsx` and any thread/card tests for the new fields and awaited reconcile.
7. Run backend unit and integration tests for the assistant suites, frontend tests, assistant Playwright e2e, backend and frontend typecheck, lint on changed files, and Prettier check; run `sdd_check.py linkify`, `check`, and `index` after editing records.

## Acceptance criteria

- **Given** a conversation with a persisted proposal card, **When** the admin confirms or cancels it, or its confirm fails, expires, or is superseded by a newer proposal, and the transcript is reloaded or another chat is opened and returned to, **Then** the card shows `executed`, `cancelled`, `failed`, `expired`, or `superseded` with its stored result or failure reason and no Confirm or Cancel buttons (regression: before the fix it renders as `pending` with enabled actions).
- **Given** a pending proposal whose expiry time has passed, **When** the owner lists the conversation's messages or revisits it, **Then** the response reports `expired` and the card is read-only with no actions.
- **Given** a confirm or cancel request that fails with a 409 conflict because the action was already resolved, **When** the card reconciles, **Then** it adopts the authoritative current state returned by the messages endpoint and stops showing actions.
- **Given** a conversation owned by another user, **When** messages are listed, **Then** only the requesting owner's pending-action state is projected and no other user's action data is exposed.
- **Given** the original [TASK-078](TASK-078-assistant-pending-action-card.md) acceptance criteria 3 and 5 and [TASK-080](TASK-080-assistant-chats-page-and-route.md) behavior, **When** their tests run, **Then** terminal-state read-only rendering, conflict reconciliation, supersede, and chat page behavior still pass.
- **Given** the changes, **When** verification runs, **Then** backend integration tests, frontend tests, assistant Playwright e2e, backend and frontend typecheck, lint on changed files, and Prettier check pass.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved specs, the [FEAT-005](../features/FEAT-005-ai-assistant.md) code review finding listed in Sources, and the original [TASK-077](TASK-077-assistant-thread-composer-components.md), [TASK-078](TASK-078-assistant-pending-action-card.md), and [TASK-080](TASK-080-assistant-chats-page-and-route.md); no options were offered. The project owner confirmed this Fix plan in writing in the project chat on 2026-12-27 ("Confirm and start [TASK-106](TASK-106-atomic-shared-memory-updates.md)"); execution order is [TASK-106](TASK-106-atomic-shared-memory-updates.md) first, stop, then this task.

## Spec changes

None
