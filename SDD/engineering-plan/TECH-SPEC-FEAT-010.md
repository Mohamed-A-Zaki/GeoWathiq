# FEAT-010 - Assistant

[Engineering review](EPIC-002.md) - 2026-12-27 - Approved with the engineering package.

## Baseline impact and boundaries

Reuse conversation state, composer and streaming transport. Adjust desktop width and remove the fixed thread cap. New Markdown presentation must leave user text, tools, approval cards and stored replies unchanged. Formatting guidance belongs only in the agent instructions.

## Proposed sequence

[TASK-128](../tasks/TASK-128-assistant-list-rail.md) -> [TASK-129](../tasks/TASK-129-safe-reply-rendering.md) -> [TASK-130](../tasks/TASK-130-copy-completed-reply.md)

### [TASK-128](../tasks/TASK-128-assistant-list-rail.md) - Expand the assistant thread with a collapsible conversation list

Adjust the workspace using the independent assistant preference.

[PRD-069](../prds/PRD-069-assistant-collapsible-list-and-wider-thread.md), [TDR-049](../tdrs/TDR-049-store-collapse-preferences-in-browser-localstorage.md), [DS-055](../design-system/README.md#ds-055), [DS-065](../design-system/README.md#ds-065), [DS-066](../design-system/README.md#ds-066), [ARCH-083](../ARCHITECTURE.md#arch-083), [ARCH-084](../ARCHITECTURE.md#arch-084). Scope: frontend/src/features/assistant, frontend/src/styles/theme.css.

- **Given** a desktop draft, **When** folding 280px to 44px, **Then** focus moves to reopen and thread fills freed width without losing history, dialogs or draft.
- **Given** 980px width, **When** opening chats, **Then** sheet starts closed irrespective of desktop state.
- **Given** 480px available height, **When** scrolling history, **Then** composer stays pinned and list scrolls separately.

### [TASK-129](../tasks/TASK-129-safe-reply-rendering.md) - Render structured assistant replies safely during streaming and replay

New MarkdownReply alone imports react-markdown and remark-gfm.

[PRD-070](../prds/PRD-070-assistant-safe-markdown-replies-and-copy.md), [TDR-050](../tdrs/TDR-050-render-assistant-replies-with-react-markdown.md), [DS-067](../design-system/README.md#ds-067), [ARCH-089](../ARCHITECTURE.md#arch-089), [ARCH-090](../ARCHITECTURE.md#arch-090). Scope: frontend/src/features/assistant/components/thread, frontend/package.json, yarn.lock, frontend/src/styles/theme.css, backend/src/modules/assistant/agent/assistant-agent.instructions.ts.

- **Given** a structured reply, **When** streaming then reopening, **Then** lists, bold, tables and code render consistently with headings restricted to h3 through h6.
- **Given** wide tables or code, **When** reading on mobile, **Then** overflow scrolls locally and user messages stay plain text.
- **Given** raw HTML or unsafe links, **When** displaying, **Then** markup stays inert and only HTTP or HTTPS links open with _blank and noopener noreferrer nofollow.

### [TASK-130](../tasks/TASK-130-copy-completed-reply.md) - Copy a completed assistant reply from the keyboard

New CopyReplyButton preserves the stored Markdown without surrounding interface text.

[PRD-070](../prds/PRD-070-assistant-safe-markdown-replies-and-copy.md), [DS-067](../design-system/README.md#ds-067), [TDR-050](../tdrs/TDR-050-render-assistant-replies-with-react-markdown.md), [ARCH-089](../ARCHITECTURE.md#arch-089). Scope: frontend/src/features/assistant/components/thread.

- **Given** a completed reply, **When** activating localized Copy by keyboard, **Then** clipboard contains just stored Markdown and success is visible.
- **Given** a partial reply, **When** streaming, **Then** no completed-reply Copy action is offered.
- **Given** clipboard denied, **When** copying, **Then** failure appears without success.
