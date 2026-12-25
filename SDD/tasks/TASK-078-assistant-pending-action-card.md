# TASK-078: Build the assistant pending-action confirmation card

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-25
- **Finished:** 2026-12-25
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/assistant/lib/pending-action-status.ts | Created | `PendingActionViewModel`, action-type/status i18n key maps, badge/icon/surface presentation per status, expiry resolution, result formatting, and pending-action view-model mapper (How steps 1, 5) |
| frontend/src/features/assistant/lib/pending-action-status.test.ts | Created | Unit tests for maps, expiry resolution, result formatting, and view-model mapping |
| frontend/src/features/assistant/components/pending-action/PendingActionCard.tsx | Created | Inline durable confirmation card with six status states, exact server summary/target/expiry, Confirm/Cancel wired to [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md) mutations, per-card busy guard, expiry timer, local failure/result display, reconciliation, accessibility, and RTL/mobile layout (How steps 2-5) |
| frontend/src/features/assistant/components/pending-action/index.ts | Created | Local component barrel export |
| frontend/src/features/assistant/components/pending-action/PendingActionCard.test.tsx | Created | Colocated Vitest/RTL tests covering the six statuses, confirm/cancel wiring and double-click guard, failure/conflict/expired/network reconciliation, supersede, expiry timer, escaping, keyboard/focus, and Arabic/RTL labels (How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a pending proposal in the thread, When the card renders, Then it shows the exact server summary, action type, target, expiry, and Confirm/Cancel actions on approved warning/maintenance tokens, with no data change and no automatic confirmation. | `PendingActionCard.test.tsx > renders a pending proposal exactly with maintenance styling and enabled Confirm/Cancel, with no automatic request` and `> renders Arabic labels, RTL layout, and the Arabic result name` | Pass |
| 2 | Given the user clicks Confirm, When the request is in flight, Then both actions are disabled and a second click does not send another request; When the backend responds `executed`, Then the card shows the actual result and becomes read-only. | `PendingActionCard.test.tsx > confirms once for the exact pending action, disables both buttons during flight, and shows the returned execution result` | Pass |
| 3 | Given the backend reports failure, cancellation, superseding, expiry, or a conflict/expired error on confirm/cancel, When the card updates, Then it shows the matching terminal state with localized explanation and no enabled Confirm/Cancel, and no local data is presented as successfully changed. | `PendingActionCard.test.tsx > renders the read-only executed/failed/cancelled/superseded/expired state...` (5 parameterized cases), `> shows the server-reported failed terminal state...`, `> reconciles an expired confirm conflict...`, `> locks actions on a not-pending conflict...`, `> adopts an authoritative action returned by onReconcile after a conflict`, `> shows a localized error and re-enables actions after a network error...`, `> expires on its timer without auto-confirming or cancelling` | Pass |
| 4 | Given the user clicks Cancel, When it succeeds, Then the card becomes `cancelled`, no data is changed, and the cancel mutation was used; Given the user changes the request in the composer instead of clicking Confirm, Then no confirm request is sent. | `PendingActionCard.test.tsx > sends a single cancel request and never calls confirm, then shows the cancelled state` and `> does not confirm or cancel when rerendered for a newer proposal` | Pass |
| 5 | Given a newer proposal supersedes an older pending card, When the update arrives, Then the older card becomes `superseded` and read-only while the newer card is actionable. | `PendingActionCard.test.tsx > locks actions on a not-pending conflict, reconciles the transcript, and adopts the superseded prop without a user action` and `> does not confirm or cancel when rerendered for a newer proposal` | Pass |
| 6 | Given a pending card with a failed response or failure reason, When text is rendered, Then it is escaped and shown through localized labels/i18n keys with accessible buttons and keyboard operation in Arabic and English. | `PendingActionCard.test.tsx > renders hostile result, failure, and summary text as escaped text`, `> supports keyboard focus and Enter activation on the action buttons`, `> renders Arabic labels, RTL layout, and the Arabic result name` | Pass |
| 7 | Given the colocated Vitest/RTL tests, frontend type check, lint on changed files, and format check, When they run, Then all pass. | Commands run below | Pass |

Commands run: `yarn test src/features/assistant/components/pending-action src/features/assistant/lib` (2 files, 29 tests passed); `yarn typecheck` (passed); `yarn eslint <5 changed/created files>` (passed); `yarn prettier --check <5 changed/created files>` (passed). Also covered the helper layer with `pending-action-status.test.ts` (10 tests).

### Deviations
- None. Because the lifecycle API has no GET-by-id pending-action endpoint, conflict/expiry/network errors reconcile by invalidating `assistantKeys.messages(conversationId)` and optionally invoking the card's `onReconcile` callback; until fresh authoritative props arrive, a not-pending conflict keeps the actions disabled with the localized error and an expired error switches the card to the read-only expired state.

### Follow-ups
- None in scope. [TASK-080](TASK-080-assistant-chats-page-and-route.md) should map transcript proposal/confirmation/result events to `PendingActionViewModel` (for example with `toPendingActionViewModel`) and pass `onReconcile` so refreshed transcript data updates cards in place.
