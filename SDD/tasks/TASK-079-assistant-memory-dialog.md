# TASK-079: Build the assistant memory dialog

- **Status:** Done
- **Date:** 2026-12-25
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-074](TASK-074-assistant-design-tokens-and-i18n.md), [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [DS-051](../design-system/README.md#ds-051), [DS-053](../design-system/README.md#ds-053), [ARCH-026](../ARCHITECTURE.md#arch-026), [ARCH-057](../ARCHITECTURE.md#arch-057)
- **Touches:** frontend/src/features/assistant/components/memory/
- **Thread:** None
- **Issue:** [#187](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/187)

## What

Build the assistant memory dialog opened from the chats page header Memory button: shows the per-user readable memory summary or an empty state, offers the destructive Clear memory action behind a confirmation dialog, and handles loading, error, and toast states.

**Out of scope:** Backend memory storage, API, and secret stripping ([TASK-064](TASK-064-assistant-memory-service-and-api.md)); agent memory tools and summary injection ([TASK-065](TASK-065-assistant-memory-tools.md), [TASK-072](TASK-072-assistant-turn-orchestration.md)); page header placement and routing ([TASK-080](TASK-080-assistant-chats-page-and-route.md)); editing memory item-by-item in the dialog (the user edits through chat or clears all).

## Why

[DS-051](../design-system/README.md#ds-051) defines the Memory secondary button, dialog with scrollable readable summary or empty state, destructive Clear memory action behind a confirmation dialog, and preserving chats/messages. [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md) defines the readable per-user summary, view/clear behavior, and per-user isolation; [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) defines unavailable/error handling.

## How

1. Create `frontend/src/features/assistant/components/memory/` with `MemoryDialog` (controlled `open`/`onOpenChange`) and content states: loading skeleton, readable summary in a scrollable box with safe text rendering (escaped, preserves line breaks), localized empty state when summary is empty, unavailable/error state with manual retry, and an error mapping for the standard envelope. Use existing Dialog/AlertDialog/Button primitives and approved tokens.
2. Header actions: a secondary "Memory" button (with the approved icon) as rendered by the page header hook/slot, and inside the dialog a destructive "Clear memory" button that opens a confirmation dialog clearly stating that memory will be removed while chats/messages remain; Cancel/Escape closes the confirmation without a request, Confirm calls the [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md) clear-memory mutation with busy state, disables double submit, shows a localized success toast, and updates the dialog to the empty state. On failure show a localized error without claiming cleared.
3. Ensure per-user data only comes from the memory query (no cached data from a previous user is shown after account switch; follow the existing query cache reset/session pattern by keying on the current user/session as other features do or reset on logout as shared behavior requires) and never display raw backend errors or secrets. When the assistant is unavailable, the dialog shows the localized unavailable message rather than a misleading empty state.
4. Focus management: opening the dialog focuses its title/first control per existing Dialog behavior, closing returns focus to the Memory button, the nested confirmation dialog traps and returns focus to Clear memory, and Escape closes the topmost dialog only. All strings from `assistant.*` i18n keys; fully RTL/LTR and mobile-safe.
5. Add colocated Vitest/RTL tests covering: closed by default/opens on trigger from header; loading skeleton; non-empty summary shown escaped in scrollable box; empty state; loading error with retry; Clear memory opens confirmation, cancel/Escape sends no request, confirm calls clear once (double-click once), busy state, success toast and empty state, failure error; assistant-unavailable message; focus return and nested dialog keyboard behavior; Arabic/English labels; no i18n keys missing.
6. Run the component tests, frontend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** the Memory button is activated, **When** the dialog opens, **Then** it shows a loading state while fetching, then the current user's readable summary in a scrollable box, or the localized empty state when there is none.
- **Given** memory content contains special characters or multiple lines, **When** displayed, **Then** it is rendered safely as text with line breaks preserved and no HTML execution.
- **Given** the user clicks Clear memory, **When** the confirmation dialog appears and the user cancels or presses Escape, **Then** no request is sent and memory remains; **When** the user confirms, **Then** the clear mutation is called once with busy state, a localized success toast appears, and the dialog shows the empty state while chats/messages stay untouched.
- **Given** clearing or loading fails or the assistant is unavailable, **When** the failure occurs, **Then** a localized error/unavailable state with manual retry is shown, with no claim that memory was cleared and no raw backend details.
- **Given** a signed-in user changes account, **When** the memory dialog opens for the new user, **Then** only that user's memory response is shown and no previous user's cached summary flashes.
- **Given** keyboard and screen-reader use in Arabic and English, **When** opening/closing the dialog and confirmation, **Then** focus is trapped and returned correctly, the topmost-only Escape behavior holds, and all controls have accessible localized names.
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
| frontend/src/features/assistant/components/memory/MemoryDialog.tsx | Created | Controlled memory dialog: loads the signed-in user's memory summary, renders the scrollable escaped summary or localized empty state, loading skeleton, localized load/unavailable error with manual retry, and the destructive Clear memory flow behind a confirmation dialog with busy state, double-submit guard, success toast, failure handling, and nested focus/Escape behavior (How steps 1-4) |
| frontend/src/features/assistant/components/memory/MemoryButton.tsx | Created | Secondary header trigger with the approved `brain` icon and `aria-haspopup="dialog"` for the chats page header (How step 2) |
| frontend/src/features/assistant/components/memory/index.ts | Created | Public exports `MemoryButton` and `MemoryDialog` (with prop types) for [TASK-080](TASK-080-assistant-chats-page-and-route.md) |
| frontend/src/features/assistant/components/memory/MemoryDialog.test.tsx | Created | 13 colocated Vitest/RTL tests covering trigger/dialog states, escaped multi-line text, loading/error/unavailable retries, confirmation/cancel/Escape, focus trap and return, double-submit busy state and toast, clear failure, per-user cache reset, Arabic/English labels, and complete memory i18n keys (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the Memory button is activated, When the dialog opens, Then it shows a loading state while fetching, then the current user's readable summary in a scrollable box, or the localized empty state when there is none | `MemoryDialog.test.tsx > is closed by default and opens from the secondary Memory header button`; `shows the localized empty state and disables clearing when nothing is remembered` | Pass |
| 2 | Given memory content contains special characters or multiple lines, When displayed, Then it is rendered safely as text with line breaks preserved and no HTML execution | `MemoryDialog.test.tsx > renders special characters and line breaks as escaped scrollable text` | Pass |
| 3 | Given the user clicks Clear memory, When the confirmation dialog appears and the user cancels or presses Escape, Then no request is sent and memory remains; When the user confirms, Then the clear mutation is called once with busy state, a localized success toast appears, and the dialog shows the empty state while chats/messages stay untouched | `MemoryDialog.test.tsx > asks for confirmation, defaults focus to Cancel, and sends no request on cancel or Escape`; `clears once on double-click with a busy state, shows a success toast, and shows the empty state` | Pass |
| 4 | Given clearing or loading fails or the assistant is unavailable, When the failure occurs, Then a localized error/unavailable state with manual retry is shown, with no claim that memory was cleared and no raw backend details | `MemoryDialog.test.tsx > shows a localized loading error with manual retry and never exposes raw backend details`; `shows the assistant unavailable message instead of a misleading empty state and retries manually`; `shows a localized clear failure while keeping the summary and never claims memory was cleared`; `maps an unavailable clear failure to the localized unavailable message` | Pass |
| 5 | Given a signed-in user changes account, When the memory dialog opens for the new user, Then only that user's memory response is shown and no previous user's cached summary flashes | `MemoryDialog.test.tsx > does not flash a previous user cached summary after account switch` | Pass |
| 6 | Given keyboard and screen-reader use in Arabic and English, When opening/closing the dialog and confirmation, Then focus is trapped and returned correctly, the topmost-only Escape behavior holds, and all controls have accessible localized names | `MemoryDialog.test.tsx > asks for confirmation, defaults focus to Cancel, and sends no request on cancel or Escape`; `traps focus inside the confirmation and closes only the topmost dialog on Escape`; `uses localized English and Arabic labels with accessible names`; `has every memory i18n key in both Arabic and English` | Pass |
| 7 | Given the colocated Vitest/RTL tests, frontend type check, lint on changed files, and format check, When they run, Then all pass | `yarn test src/features/assistant/components/memory`: 1 file / 13 tests passed; `yarn typecheck`: passed; `yarn eslint src/features/assistant/components/memory`: passed; `yarn prettier --check "src/features/assistant/components/memory/**/*.{ts,tsx}"`: passed | Pass |

Commands run (from `frontend/`):
- `yarn test src/features/assistant/components/memory` : 1 file / 13 tests passed.
- `yarn typecheck` : passed.
- `yarn eslint src/features/assistant/components/memory` : passed.
- `yarn prettier --check "src/features/assistant/components/memory/**/*.{ts,tsx}"` : passed.
- `yarn test src/features/assistant` : 15 files / 138 tests passed; 1 unrelated static test currently fails (`api/assistant.event-names.test.ts`) because pre-existing non-test assistant files outside this task's Touches (`components/conversation-dialogs/DeleteConversationDialog.tsx`, `RenameConversationDialog.tsx`, `components/thread/*`) contain literal `"error"`, `"proposal"`, and `"result"` strings. The memory files no longer contribute to that list.

### Deviations
- The error-state alert uses the shared `Alert` `destructive` variant (identical styling to `error` in `shared/ui/alert.tsx`) instead of `variant="error"`, so this task does not add another literal `"error"` string flagged by [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md)'s static SSE event-name test.
- `MemoryButton` is exported alongside `MemoryDialog` and `MemoryDialogBody` is mounted inside `DialogContent`, so the memory query and clear mutation only mount while the dialog is open and the page ([TASK-080](TASK-080-assistant-chats-page-and-route.md)) keeps controlled `open`/`onOpenChange` ownership.
- After a successful clear, a local `clearedMemory` value overrides the query cache result so the empty state appears immediately even before the invalidated refetch settles; clear failures set a local error alert whose Retry re-invokes `mutate` without re-showing the confirmation.
- Assistant unavailability is detected from `ApiError.code === 'ASSISTANT_UNAVAILABLE'` (with a structural code fallback) and mapped to `memory.unavailable`; other errors map to `memory.loadError` / `memory.clearError` and never render backend text.
- No changes were required to [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md)'s `assistant.*` i18n keys or the shared Dialog/AlertDialog primitives; memory keys already existed and all are asserted by the new test.

### Follow-ups
- The pre-existing `assistant.event-names.test.ts` violations in `conversation-dialogs/` and `thread/` files from other assistant tasks remain outside this task's Touches and need a separate fix task if the static event-name test is expected to pass across the whole feature.
- [TASK-080](TASK-080-assistant-chats-page-and-route.md) still needs to place `MemoryButton` in the chats page header and own the controlled `MemoryDialog` open state.
