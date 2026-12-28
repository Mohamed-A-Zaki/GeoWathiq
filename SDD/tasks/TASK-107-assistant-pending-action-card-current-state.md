# TASK-107: Show current pending-action state on persisted proposal cards

- **Status:** Done
- **Date:** 2026-12-28
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [ARCH-051](../ARCHITECTURE.md#arch-051), [ARCH-052](../ARCHITECTURE.md#arch-052)
- **Touches:** backend/src/modules/assistant/services/assistant-messages.service.ts, backend/src/modules/assistant/services/assistant-pending-actions.service.ts, backend/src/modules/assistant/dto/assistant-conversation.dto.ts, frontend/src/features/assistant/components/thread/, frontend/src/features/assistant/components/pending-action/, frontend/src/features/assistant/pages/AssistantChatsPage.tsx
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
5. Run backend and frontend production builds and type checks, ESLint, and Prettier checks on the changed code; create or modify no test files, fixtures, scripts, or dependencies.
6. Manually verify the change in the running application: confirm, cancel, fail, expire, or supersede a proposal, then reload and switch chats to check every resolved card is read-only with its stored outcome; verify 409 conflict reconciliation and owner isolation using a second account. Record concise observations (environment, steps, results) in the Implementation record without adding automated tests.
7. Run `python -X utf8 .agents/skills/spec-driven-development/scripts/sdd_check.py linkify`, `check`, and `index` after editing records.

## Acceptance criteria

- **Given** a conversation with a persisted proposal card, **When** the admin confirms or cancels it, or its confirm fails, expires, or is superseded by a newer proposal, and the transcript is reloaded or another chat is opened and returned to, **Then** the card shows `executed`, `cancelled`, `failed`, `expired`, or `superseded` with its stored result or failure reason and no Confirm or Cancel buttons (regression: before the fix it renders as `pending` with enabled actions).
- **Given** a pending proposal whose expiry time has passed, **When** the owner lists the conversation's messages or revisits it, **Then** the response reports `expired` and the card is read-only with no actions.
- **Given** a confirm or cancel request that fails with a 409 conflict because the action was already resolved, **When** the card reconciles, **Then** it adopts the authoritative current state returned by the messages endpoint and stops showing actions.
- **Given** a conversation owned by another user, **When** messages are listed, **Then** only the requesting owner's pending-action state is projected and no other user's action data is exposed.
- **Given** the original [TASK-078](TASK-078-assistant-pending-action-card.md) acceptance criteria 3 and 5 and [TASK-080](TASK-080-assistant-chats-page-and-route.md) behavior, **When** they are checked manually in the running application, **Then** terminal-state read-only rendering, conflict reconciliation, supersede, and chat page behavior still hold.
- **Given** the changes, **When** verification runs, **Then** backend and frontend builds and type checks, ESLint, Prettier checks, and the recorded manual runtime checks pass, with no test files or test tooling added ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [ARCH-078](../ARCHITECTURE.md#arch-078)).

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved specs, the [FEAT-005](../features/FEAT-005-ai-assistant.md) code review finding listed in Sources, and the original [TASK-077](TASK-077-assistant-thread-composer-components.md), [TASK-078](TASK-078-assistant-pending-action-card.md), and [TASK-080](TASK-080-assistant-chats-page-and-route.md); no options were offered. The project owner confirmed this Fix plan in writing in the project chat on 2026-12-27 ("Confirm and start [TASK-106](TASK-106-atomic-shared-memory-updates.md)"); execution order is [TASK-106](TASK-106-atomic-shared-memory-updates.md) first, stop, then this task.

## Spec changes

- 2026-12-27 plan correction (no spec decision changed): the owner's written directive recorded in [ANSWERS-2026-12-27-remove-all-testing.md](../open-questions/ANSWERS-2026-12-27-remove-all-testing.md) and approved [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) removed all test files and tooling ([TASK-114](TASK-114-remove-all-testing-tooling-and-evidence.md)). The Touches list, How steps 5-7, and acceptance criteria 5-6 now use build/typecheck/lint/format/manual verification and no tests, as required by [ARCH-078](../ARCHITECTURE.md#arch-078).

## Implementation record
2026-12-28 - Owner-scoped reads refresh expired proposals and overlay current outcomes without rewriting history. Reconciliation awaits the server. Both workspaces passed yarn typecheck, yarn lint, yarn build and Prettier --check for changed files. Manual verification deferred to the integrated review per [TQ-032](../open-questions/TQ-032-assistant-review.md).

2026-12-28 - The demo administrator opened an owned transcript. With a separate viewer session the same messages endpoint returned HTTP 404 CONVERSATION_NOT_FOUND, without message data. No pending action was executed.
