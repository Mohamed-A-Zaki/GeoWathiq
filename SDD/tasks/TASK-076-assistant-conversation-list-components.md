# TASK-076: Build the assistant conversation list, rename/delete dialogs, and mobile sheet

- **Status:** Ready
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-074](TASK-074-assistant-design-tokens-and-i18n.md), [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [DS-046](../design-system/README.md#ds-046), [DS-047](../design-system/README.md#ds-047), [DS-050](../design-system/README.md#ds-050), [DS-053](../design-system/README.md#ds-053), [ARCH-026](../ARCHITECTURE.md#arch-026), [ARCH-057](../ARCHITECTURE.md#arch-057)
- **Touches:** frontend/src/features/assistant/components/conversation-list/, frontend/src/features/assistant/components/conversation-dialogs/
- **Thread:** None
- **Issue:** [#184](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/184)

## What

Build the assistant conversation list pane (280px inline-start list with active highlight, overflow actions, loading/empty states) with the rename dialog, permanent-delete confirmation dialog, and the ≤980px Sheet variant used on small screens.

**Out of scope:** The chats page shell, routing, and sidebar navigation ([TASK-080](TASK-080-assistant-chats-page-and-route.md)); thread/message bubbles and composer ([TASK-077](TASK-077-assistant-thread-composer-components.md)); pending-action cards ([TASK-078](TASK-078-assistant-pending-action-card.md)); memory dialog ([TASK-079](TASK-079-assistant-memory-dialog.md)); API hooks ([TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md)).

## Why

[DS-046](../design-system/README.md#ds-046), [DS-047](../design-system/README.md#ds-047), [DS-050](../design-system/README.md#ds-050), and [DS-053](../design-system/README.md#ds-053) define the chats page two-pane workspace, the conversation item with overflow Rename/Delete actions, active-item styling, skeleton list, and the mobile Sheet; [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md) defines newest-first list, rename validation (1–100 non-empty characters), permanent delete with confirmation, and private per-user chats.

## How

1. Create `frontend/src/features/assistant/components/conversation-list/` with `ConversationList`, `ConversationListItem`, and supporting pieces: 280px inline-start pane with header/actions slot, conversation items in server order (newest first) showing derived title, active item on `color.primary.50` background with `color.primary` text/border per [DS-050](../design-system/README.md#ds-050), overflow (`ellipsis-vertical`) menu with Rename and Delete, keyboard accessible menu items, focus-visible states, and RTL/LTR-safe alignment using existing shadcn DropdownMenu patterns.
2. Implement the rename dialog: prefilled title input, 1–100 character counter, client validation blocking empty/whitespace-only/over-100 titles with localized field messages, submit through the [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md) rename mutation, busy state, server error display, success toast/closing and focus return; the list updates the active conversation title after cache invalidation.
3. Implement the delete confirmation dialog: destructive copy stating the chat and its messages are permanently deleted and cannot be undone, Cancel and Delete actions, busy state, error handling, success toast and focus return; selecting the deleted conversation clears the active selection through the callback supplied by the page.
4. Implement the mobile Sheet variant (≤980px breakpoint per [DS-047](../design-system/README.md#ds-047)) reusing the same list/dialogs inside the existing shadcn Sheet with focus trapping and return, and an accessible trigger/close control used by the page header. The component accepts `open`, `onOpenChange`, `activeConversationId`, `onSelect`, and `onDeleted` props; it does not own routing or fetch logic directly beyond the [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md) hooks.
5. Use only `assistant.*` i18n keys and `--assistant-*` / semantic tokens; no raw colors, hardcoded user-visible text, or new primitives outside the existing component library; include skeleton loading items, an empty "no chats yet" state, and an error state with manual retry.
6. Add colocated Vitest/RTL tests covering: newest-first render and active highlight; overflow menu opens Rename/Delete; rename validation edges (1, 100 accepted, empty/whitespace/101 rejected), submission calls the mutation, errors shown, focus returned; delete shows permanent-deletion copy, mutation called only after confirm, cancel changes nothing; keyboard operation (Enter/Space/menu arrows/Escape) and ARIA labels in Arabic and English; mobile Sheet opens/closes and traps focus; no hardcoded strings.
7. Run the component tests, frontend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** the user has conversations, **When** the list renders, **Then** items appear newest first with their titles, the active conversation is highlighted with the approved active style, and the pane is 280px on desktop inside the workspace's inline-start side.
- **Given** a conversation item, **When** the user opens the overflow menu, **Then** Rename and Delete are offered, and the active item menu and actions are keyboard accessible with proper RTL/LTR behavior.
- **Given** the rename dialog, **When** the title is 1–100 non-empty characters, **Then** Save calls the rename mutation and updates the displayed title; **When** it is empty, whitespace-only, or 101 characters, **Then** the error is shown and Save does not call the server.
- **Given** the delete dialog, **When** the user confirms, **Then** the permanent-deletion mutation runs, the list refreshes, `onDeleted` fires for the active conversation, and focus returns; **When** the user cancels or presses Escape, **Then** no request is sent and the dialog closes.
- **Given** a viewport at or below 980px, **When** the user opens the conversation list, **Then** it appears in the Sheet with focus trap, close behavior, and the same actions, and the main thread remains usable.
- **Given** loading, empty, or list-error states, **When** the list is shown, **Then** the localized skeleton, empty state, or error with manual retry appears using `assistant.*` strings and existing tokens/components only.
- **Given** the colocated Vitest/RTL tests, frontend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes

None
