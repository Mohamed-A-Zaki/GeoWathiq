# TASK-078: Build the assistant pending-action confirmation card

- **Status:** Ready
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-074](TASK-074-assistant-design-tokens-and-i18n.md), [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [DS-049](../design-system/README.md#ds-049), [DS-053](../design-system/README.md#ds-053), [ARCH-026](../ARCHITECTURE.md#arch-026), [ARCH-057](../ARCHITECTURE.md#arch-057)
- **Touches:** frontend/src/features/assistant/components/pending-action/, frontend/src/features/assistant/lib/pending-action-status.ts
- **Thread:** None
- **Issue:** [#186](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/186)

## What

Build the inline durable pending-action confirmation card used inside the assistant thread, rendering the exact proposed-operation summary, Confirm and Cancel actions, and all six statuses (pending, executed, failed, cancelled, superseded, expired), with confirm/cancel wired to the [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md) mutations and no auto-confirm.

**Out of scope:** Creating proposals or executing operations in the backend ([TASK-067](TASK-067-assistant-pending-actions-lifecycle.md), [TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md), [TASK-070](TASK-070-assistant-write-proposal-tools.md)); thread/composer layout and error alerts ([TASK-077](TASK-077-assistant-thread-composer-components.md)); page integration ([TASK-080](TASK-080-assistant-chats-page-and-route.md)); any auto-confirm, timeout auto-confirm, or confirming on Enter/typing a message.

## Why

[DS-049](../design-system/README.md#ds-049) defines the inline card on warning/maintenance tokens with summary, Confirm (primary) and Cancel (secondary), explicit states, no auto-confirm, and no auto-execution. [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md) requires confirmation only for the exact summarized operation, cancel to change nothing, and result reporting; [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) requires failures and unrelated messages never to confirm a pending action.

## How

1. Create `frontend/src/features/assistant/lib/pending-action-status.ts` mapping the backend pending-action statuses and action types to localized labels/descriptions and deciding which actions are available per status: only `pending` (and not visually expired) shows enabled Confirm/Cancel; `executed`, `failed`, `cancelled`, `superseded`, and `expired` are read-only terminal presentations with their approved styling and explanation (failed shows the safe failure reason when provided).
2. Create `frontend/src/features/assistant/components/pending-action/` with `PendingActionCard`: inline durable card using warning/maintenance tokens per [DS-049](../design-system/README.md#ds-049), showing the action-type label, localized target summary, the exact human-readable summary text supplied by the backend, expiry time from the pending action in the existing Riyadh/date format, and Confirm (primary) / Cancel (secondary) buttons with accessible names. It accepts a pending action view model plus `conversationId` and optional callbacks; wire actions to the [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md) confirm/cancel mutations with per-card busy/disabled state so a double click sends one request.
3. Confirmation behavior: clicking Confirm calls the confirm endpoint for that exact pending-action id; before the request, the UI displays only the server-supplied summary (no locally invented changes); while busy, both actions are disabled; on success show the actual result state returned (executed with resulting entity id/label when available, or failed with the safe reason) and notify the page/query cache; on network/conflict/expired error refresh/reconcile the card with the authoritative status from the backend and show the localized error without changing anything locally. Clicking Cancel calls cancel; on success the card becomes `cancelled`; on error the authoritative status is shown. Never confirm automatically when a proposal arrives, on mount, on timeout, or from typing/sending a message; keep cards tied to their message/pending-action id so an unrelated later turn cannot confirm an earlier proposal.
4. Treat backend terminal states and proposal supersede events (`proposal` SSE event for a newer pending action or refreshed messages) as authoritative: an older pending card updates to `superseded` without a user action. No local optimistic "executed" before the server confirms.
5. Use only `assistant.*` i18n keys, existing primitives (Card/Button/Badge/Alert), and approved tokens; layout stacks cleanly at mobile widths and in RTL/LTR.
6. Add colocated Vitest/RTL tests covering: each of the six statuses renders its approved label/style and only `pending` enables Confirm/Cancel; Confirm calls the confirm mutation once with the correct ids and disables during flight (double-click sends one request); Cancel calls cancel once and never calls confirm; server failure shows localized error and terminal failed state; conflict/expired reconciles to the authoritative status; superseded card loses actions; no auto-confirm on mount/proposal/timer/message send; result and failure reason displayed safely (escaped); Arabic/English labels and keyboard/focus behavior.
7. Run the component tests, frontend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** a pending proposal in the thread, **When** the card renders, **Then** it shows the exact server summary, action type, target, expiry, and Confirm/Cancel actions on the approved warning/maintenance tokens, with no data change and no automatic confirmation.
- **Given** the user clicks Confirm, **When** the request is in flight, **Then** both actions are disabled and a second click does not send another request; **When** the backend responds `executed`, **Then** the card shows the actual result and becomes read-only.
- **Given** the backend reports failure, cancellation, superseding, expiry, or a conflict/expired error on confirm/cancel, **When** the card updates, **Then** it shows the matching terminal state with localized explanation and no enabled Confirm/Cancel, and no local data is presented as successfully changed.
- **Given** the user clicks Cancel, **When** it succeeds, **Then** the card becomes `cancelled`, no data is changed, and the cancel mutation was used; **Given** the user changes the request in the composer instead of clicking Confirm, **Then** no confirm request is sent.
- **Given** a newer proposal supersedes an older pending card, **When** the update arrives, **Then** the older card becomes `superseded` and read-only while the newer card is actionable.
- **Given** a pending card with a failed response or failure reason, **When** text is rendered, **Then** it is escaped and shown through localized labels/i18n keys with accessible buttons and keyboard operation in Arabic and English.
- **Given** the colocated Vitest/RTL tests, frontend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes

None
