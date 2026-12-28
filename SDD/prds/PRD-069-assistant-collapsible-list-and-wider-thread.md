# PRD-069: Assistant collapsible conversation list and wider thread

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** [FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md)
- **Related:** [PRD-053](PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](PRD-054-ai-assistant-shared-memory.md), [PRD-056](PRD-056-ai-assistant-error-and-unavailable-model.md)
- **Sources:** [Business owner answer Q9](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md)

## Context
The AI assistant chats workspace fills the remaining height and places a 280px conversation list beside a thread whose content is capped at 820px. On wide screens this leaves horizontal space unused and the list cannot be folded away while reading or writing.

## Options offered and your choice
**Question (Q9):** How should the AI assistant workspace use the screen?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | The conversation list can collapse and expand with the state remembered, and the thread uses a wider width than the current 820px cap while still filling the screen height | ✅ | ✅ |
| B | Keep the current width and only improve the reply formatting | | |
| C | Keep the conversation list as a drawer even on desktop and let the thread take the full screen | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-27.

## Decision
On desktop widths above 980px, the conversation list can be collapsed and expanded from a visible control in the workspace. The user's collapsed or expanded choice is remembered on later visits in the same browser, and when collapsed a control remains visible to reopen the list. The thread takes the freed horizontal space, and its content maximum width is wider than the previous 820px cap while remaining bounded by readable workspace padding; the exact value is set in the design system.

The workspace continues to fill the remaining height of the main content below the page header with the existing 480px minimum height, so the thread and conversation list scroll independently and the composer stays pinned at the bottom of the thread while at least 480px is available. At widths of 980px and below, the conversation list remains a temporary sheet that starts closed and the thread fills the workspace.

Starting a new chat, selecting, renaming, and deleting conversations, viewing or clearing memory, streaming, error and retry behavior, pending-action cards, and the privacy rules of [PRD-053](PRD-053-ai-assistant-per-user-chats-page.md) and [PRD-054](PRD-054-ai-assistant-shared-memory.md) remain unchanged. Collapsing or expanding the list does not change the active conversation, unsent composer text, or the open state of memory or confirmation dialogs.

## Consequences
- The assistant workspace uses more of a wide screen for reading while keeping the conversation list one click away.
- The compact-width sheet behavior is unchanged and is not controlled by the desktop remembered preference.
- The wider thread value is a design-system token decision; it is not hard-coded in the PRD.
- No new conversation capability, stop-generation control, or reply-format change is introduced here; structured reply rendering is [PRD-070](PRD-070-assistant-safe-markdown-replies-and-copy.md).

## Acceptance criteria
- **Given** a desktop viewport above 980px and a conversation open, **When** the user collapses the conversation list, **Then** the list hides, the thread expands into the freed width, and a control to reopen the list remains visible.
- **Given** the desktop list collapsed, **When** the user reloads or returns in the same browser, **Then** the list starts collapsed; expanding and returning likewise restores the expanded state.
- **Given** an open conversation on desktop, **When** the thread renders, **Then** its content maximum width is greater than 820px and remains within the workspace.
- **Given** a desktop viewport with at least 480px remaining below the page header, **When** the chats page is open, **Then** the workspace fills the remaining height, the thread scrolls independently, and the composer stays visible at the bottom.
- **Given** a viewport of 980px or narrower, **When** the chats page opens, **Then** the conversation list is not shown inline and opens as a temporary sheet from its trigger.
- **Given** an active conversation, **When** the user collapses and expands the list, **Then** the active conversation, message history, and unsent composer text are preserved.
- **Given** collapsed state on desktop and a reload at a compact width, **When** the chats page opens, **Then** the sheet starts closed regardless of the desktop preference.
