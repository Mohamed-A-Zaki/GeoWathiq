# TASK-077: Build the assistant thread, message bubbles, composer, and streaming/error states

- **Status:** Ready
- **Date:** 2026-12-24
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
