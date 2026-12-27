# TASK-077: Build the assistant thread, message bubbles, composer, and streaming/error states

- **Status:** Done
- **Date:** 2026-12-25
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-074](TASK-074-assistant-design-tokens-and-i18n.md), [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [DS-048](../design-system/README.md#ds-048), [DS-052](../design-system/README.md#ds-052), [DS-053](../design-system/README.md#ds-053), [ARCH-026](../ARCHITECTURE.md#arch-026), [ARCH-057](../ARCHITECTURE.md#arch-057)
- **Touches:** frontend/src/features/assistant/components/thread/, frontend/src/features/assistant/components/composer/
- **Thread:** None
- **Issue:** [#185](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/185)

## What

Build the assistant thread view with message bubbles, the pinned auto-growing composer, the new-chat empty state, skeleton and streaming indicators, and inline error/retry presentation.

**Out of scope:** Conversation list and dialogs ([TASK-076](TASK-076-assistant-conversation-list-components.md)); pending-action confirmation card ([TASK-078](TASK-078-assistant-pending-action-card.md)); memory dialog ([TASK-079](TASK-079-assistant-memory-dialog.md)); page shell, routing, and sidebar nav ([TASK-080](TASK-080-assistant-chats-page-and-route.md)); SSE parser and hooks ([TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md)); interpreting or translating model reply language (the model follows the message language).

## Why

[DS-048](../design-system/README.md#ds-048), [DS-052](../design-system/README.md#ds-052), and [DS-053](../design-system/README.md#ds-053) define bubble alignment/styling, the composer textarea/Enter behavior/streaming disabled status, the empty state, skeleton/typing/cursor indicators, and the inline error Alert with manual Retry and no auto-retry. [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), and [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) define transcript rendering, language-independent UI, and failure presentation.

## How

1. Create `frontend/src/features/assistant/components/thread/` with `Thread`, `MessageBubble`, `AssistantAvatar`, and state components: assistant bubbles inline-start on `color.surface.default` with border and `sparkles` avatar, user bubbles inline-end on `color.primary.50` with border, max-width 88% desktop / 92% at ≤640px per [DS-048](../design-system/README.md#ds-048), RTL/LTR-safe logical properties, timestamp/format per existing formatters, and safe rendering of message text (no raw HTML injection; user/model text escaped, links/line breaks handled safely).
2. Render the persisted transcript in `seq` order, including assistant replies, proposal summaries, confirmation/cancellation/result/error events as inline events (with the pending-action card supplied by [TASK-078](TASK-078-assistant-pending-action-card.md) through a render slot), and never display raw internal metadata or secrets. Handle loading skeleton bubbles, the new-chat empty state with `sparkles` and localized scope description, a three-dot pulse typing indicator before first delta, and an inline streaming cursor during deltas.
3. Implement the composer (`components/composer/`): pinned auto-growing textarea (min 44px, max 160px) with `send-horizontal` primary send button, Enter sends and Shift+Enter inserts a newline, IME composition handled so Arabic input is not sent mid-composition, blank/whitespace input disables send with localized validation, disabled with localized "Assistant is replying..." status while streaming, character limit consistent with the backend message limit, auto-focus behavior, and accessible labels/descriptions. Expose `onSend(text)` and `disabled`/`isStreaming` props; the page wires it to the hook.
4. Implement the inline danger Alert event for model/turn failure and unavailable state with the localized message from the error mapping and a manual Retry button that resends explicitly only when the user clicks it; no automatic retry and no fake assistant success reply. Disable or handle retry appropriately when no failed user message exists.
5. Use only `assistant.*` i18n keys and approved tokens/components; keep layout responsive at mobile widths without horizontal overflow; text alignment and reading order follow the UI locale while reply content can be in either language.
6. Add colocated Vitest/RTL tests covering: bubble alignment/classes and max-width via classes/tokens; RTL and English rendering; transcript order and escaping of HTML-like content; empty/loading/typing/streaming-cursor/done states; Enter sends, Shift+Enter adds newline, blank disabled, IME composition does not send, streaming disables composer and announces status; failed turn shows localized inline Alert and Retry calls explicit resend once (no auto retry); manual Retry hidden/disabled when not applicable; Arabic and English strings without missing keys.
7. Run the component tests, frontend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** a thread with user and assistant messages, **When** it renders, **Then** assistant bubbles are inline-start with the avatar/style and user bubbles inline-end with the primary-tinted style, max-width matches desktop/mobile rules, and the transcript is shown in order with safe escaping.
- **Given** the composer, **When** the user presses Enter with non-blank text, **Then** `onSend` is called once with the trimmed message and the input clears; **When** Shift+Enter is pressed, **Then** a newline is inserted; **When** the input is blank/whitespace or a turn is streaming, **Then** send is disabled and the localized status is shown.
- **Given** an Arabic input method is composing, **When** Enter is pressed during composition, **Then** no message is sent until composition ends.
- **Given** no active conversation or no messages, **When** the thread renders, **Then** the approved new-chat empty state appears; **Given** loading history or awaiting first delta, **Then** skeleton bubbles and the three-dot typing indicator appear; **Given** deltas are streaming, **Then** an inline cursor is shown.
- **Given** a failed or unavailable turn, **When** the failure occurs, **Then** an inline danger Alert with localized message appears, no fabricated reply is shown, no automatic retry occurs, and clicking manual Retry explicitly resends the failed turn once.
- **Given** the composer and thread at mobile widths in Arabic and English, **When** rendered, **Then** there is no horizontal overflow and all controls have accessible names and keyboard operation.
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
| frontend/src/features/assistant/components/thread/thread.types.ts | Created | Public `Thread` props, `ThreadLiveTurn`, safe `ThreadProposal` slot view model, and event kind types (How steps 1-4) |
| frontend/src/features/assistant/components/thread/thread.utils.ts | Created | Transcript `seq` sorting, metadata type guards for proposal/status/error code, and error-code to localized `assistant.errors.*` mapping (How steps 2, 4) |
| frontend/src/features/assistant/components/thread/AssistantAvatar.tsx | Created | Decorative 26px `sparkles` assistant avatar on `assistant.avatar` tokens (How step 1) |
| frontend/src/features/assistant/components/thread/MessageText.tsx | Created | Safe message text rendering: escaped React text nodes, preserved line breaks, only http/https URLs linked with `noopener noreferrer nofollow`, optional inline trailing node (How step 1) |
| frontend/src/features/assistant/components/thread/MessageBubble.tsx | Created | Assistant inline-start / user inline-end bubbles, speaker labels, Riyadh-formatted `<time>` timestamps, 88%/92% max-width tokens, logical padding/radius/color tokens, typing/cursor states (How step 1) |
| frontend/src/features/assistant/components/thread/AssistantTypingIndicator.tsx | Created | Decorative three-dot pulse on `assistant.typing.*` tokens with `motion-reduce:animate-none` (How step 2) |
| frontend/src/features/assistant/components/thread/StreamingCursor.tsx | Created | Inline 2px x 1em streaming cursor on `assistant.cursor.*` tokens with reduced-motion support (How step 2) |
| frontend/src/features/assistant/components/thread/ThreadSkeleton.tsx | Created | Loading skeleton bubbles with polite "Loading conversation..." status (How step 2) |
| frontend/src/features/assistant/components/thread/ThreadEmptyState.tsx | Created | New-chat empty state with `sparkles`, localized title/scope description, and Viewer read-only note (How step 2) |
| frontend/src/features/assistant/components/thread/AssistantErrorAlert.tsx | Created | Inline danger `Alert` with localized model/turn/network error message and optional manual Retry button (How step 4) |
| frontend/src/features/assistant/components/thread/ThreadEvent.tsx | Created | Inline proposal/confirmation/cancellation/result events with localized labels and escaped content; error variant reuses the danger alert; raw metadata never rendered (How step 2) |
| frontend/src/features/assistant/components/thread/Thread.tsx | Created | Labelled `role="log"` transcript with `seq` order, persisted and live turns, proposal render slot, load error, empty/loading states, and non-token polite live region (How steps 1, 2, 4-5) |
| frontend/src/features/assistant/components/thread/index.ts | Created | Thread barrel exports (How step 1) |
| frontend/src/features/assistant/components/thread/MessageBubble.test.tsx | Created | Bubble alignment/token, timestamp, escaping/link, typing/cursor tests (How step 6) |
| frontend/src/features/assistant/components/thread/Thread.test.tsx | Created | Transcript order, events/secrets, slot fallback, empty/loading/streaming/error/retry/load-error, Arabic and overflow-guard tests (How step 6) |
| frontend/src/features/assistant/components/composer/Composer.tsx | Created | Pinned auto-growing textarea (44px-160px), Enter/Shift+Enter/IME handling, blank validation, streaming disable and polite status, manual auto-grow, accessible label/hint, RTL-mirrored send icon, no UI max length (How step 3) |
| frontend/src/features/assistant/components/composer/index.ts | Created | Composer barrel exports (How step 3) |
| frontend/src/features/assistant/components/composer/Composer.test.tsx | Created | Enter/click send, Shift+Enter, blank disabled/validation, IME composition, streaming status, disabled, auto-focus, auto-grow clamp, Arabic/RTL tests (How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a thread with user and assistant messages, When it renders, Then assistant bubbles are inline-start with avatar/style, user bubbles inline-end tinted, max-width matches desktop/mobile, transcript is ordered and safely escaped | `MessageBubble.test.tsx > aligns assistant bubbles inline-start...`, `renders the timestamp...`, `escapes HTML-like content...`; `Thread.test.tsx > renders the persisted transcript in ascending seq order`, `escapes HTML-like content in submitted and model messages...` | Pass |
| 2 | Given the composer, When Enter is pressed with non-blank text, Then onSend is called once with trimmed text and input clears; Shift+Enter adds newline; blank/streaming disables send and shows localized status | `Composer.test.tsx > sends the trimmed message once on Enter...`, `inserts a newline on Shift+Enter...`, `disables send and shows localized validation...`, `disables the composer and announces the streaming status...`, `disables the textarea and send button...` | Pass |
| 3 | Given an Arabic input method is composing, When Enter is pressed, Then no message is sent until composition ends | `Composer.test.tsx > does not send Enter during IME composition...` | Pass |
| 4 | Given no active conversation or messages, Then the new-chat empty state appears; loading/awaiting first delta shows skeleton bubbles and three-dot typing; deltas show inline cursor | `Thread.test.tsx > shows the approved empty state and read-only note...`, `shows skeleton bubbles while loading...`, `shows typing dots before the first delta, an inline cursor during deltas, and no token announcements`; `MessageBubble.test.tsx > shows three typing dots...` | Pass |
| 5 | Given a failed or unavailable turn, Then inline danger Alert with localized message appears, no fabricated reply, no auto retry, manual Retry resends once | `Thread.test.tsx > shows a localized danger alert on a failed turn...`, `hides or disables the Retry button when no failed user message exists`, `shows the load error alert with manual Retry only when a handler is provided` | Pass |
| 6 | Given composer/thread at mobile widths in Arabic and English, Then no horizontal overflow and controls have accessible names/keyboard operation | `Composer.test.tsx > renders Arabic labels and mirrors the send icon in RTL`; `Thread.test.tsx > renders Arabic strings in RTL with no missing keys and mobile-safe overflow guards`; accessible-name queries throughout both suites | Pass |
| 7 | Given colocated tests, frontend type check, lint, and format check, When they run, Then all pass | See commands below | Pass |

Commands run (from `frontend/`):
- `.\node_modules\.bin\vitest.cmd run src/features/assistant/components/thread src/features/assistant/components/composer` : 3 files / 24 tests passed.
- `.\node_modules\.bin\tsc.cmd -b --noEmit` : passed (no output after the parallel [TASK-078](TASK-078-assistant-pending-action-card.md) files settled).
- `.\node_modules\.bin\eslint.cmd src/features/assistant/components/thread src/features/assistant/components/composer` : passed.
- `.\node_modules\.bin\prettier.cmd --check "src/features/assistant/components/thread/**/*.{ts,tsx}" "src/features/assistant/components/composer/**/*.{ts,tsx}"` : passed.

### Deviations
- The composer has no numeric character maximum (`maxLength`): the backend message DTO (`assistant-sse.dto.ts`, [TASK-073](TASK-073-assistant-sse-messages-endpoint.md)) accepts any non-empty trimmed string and defines no numeric maximum, so only non-blank validation is enforced (How step 3 "character limit consistent with the backend message limit").
- `Thread` keeps `role="log"` with `aria-live="off"` and a separate visually hidden polite `role="status"` region containing only the latest completed persisted assistant reply, so streamed tokens are not announced one by one ([DS-048](../design-system/README.md#ds-048)/[DS-053](../design-system/README.md#ds-053)).
- Proposal confirmation/cancellation events with a known backend status render localized `pendingAction.statuses.*`/`descriptions.*` text rather than the server's fixed English system content; results keep the server result text escaped, and error events render a localized message from the metadata error code instead of raw server text/metadata.
- The composer's helper hint stays visible at all widths (it wraps) instead of being hidden at <=640px, while remaining the textarea's `aria-describedby` description.

### Follow-ups
- [TASK-080](TASK-080-assistant-chats-page-and-route.md) must wire `Thread` and `Composer` props to `useAssistantTurn` state (`userMessage`, `streamingText`, `isStreaming`, `proposals`, `error`, manual retry), reset `liveTurn` after persisted transcript refresh, and supply the [TASK-078](TASK-078-assistant-pending-action-card.md) card through the `renderPendingActionCard` slot.
- Retry is intentionally hidden when `liveTurn.userMessage` is blank or `onRetry` is not supplied; [TASK-080](TASK-080-assistant-chats-page-and-route.md) should pass `onRetry` only when the failed user message is known so manual resend stays explicit.