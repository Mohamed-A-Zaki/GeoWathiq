# PRD-053: AI assistant per-user chats page and conversation history

- **Status:** Approved
- **Date:** 2026-12-24
- **Baseline:** v2 (new addition)
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-006](PRD-006-username-and-authentication.md), [PRD-046](PRD-046-security-requirements-baseline.md), [PRD-054](PRD-054-ai-assistant-shared-memory.md)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-24-ai-assistant.md](../open-questions/ANSWERS-2026-12-24-ai-assistant.md) (Q7 option A)

## Context
The owner asked for a page per user that lists all the chats that user has had. Users need to return to previous conversations, keep their history private, and manage their own list. The owner chose that a user can rename or permanently delete any of their own chats and cannot reach another user's chats.

## Options offered and your choice
**Question (2026-12-24, Q7):** What control does a user have over their chats on the chats page?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | The user can rename or permanently delete any of their own chats from the chats list; no access to another user's chats | ✅ | ✅ |
| B | Delete only; no rename | | |
| C | No user control; chats are recorded automatically | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

## Decision
Each signed-in user has a private chats page that lists all of their own assistant conversations, newest first, and lets them open any conversation to continue it or read its messages.

- Every conversation belongs to exactly one user and is visible only to that user. No user, including the System Admin, can list, open, rename, delete, or continue another user's conversation; such a request is refused as unauthorized.
- Opening a conversation shows its messages in order (user messages, assistant replies, and write-action proposal/confirmation messages) and lets the user send a new message in the same conversation.
- Each user can rename any of their own conversations to a non-empty title and permanently delete any of their own conversations. Renaming or deleting another user's conversation is refused.
- Deleting a conversation removes it and its messages permanently from the user's list; it is no longer shown or openable, and it cannot be recovered by the user.
- A user can start a new conversation from the chats page; a new conversation is saved to that user's list once it has content (the first user message).
- The chats page and every conversation require an authenticated session and follow [PRD-007](PRD-007-unauthorized-access-handling.md).

## Consequences
- Conversations and messages are stored per user and per conversation.
- The chats page needs list, create, open, rename, and delete operations for the owner only.
- Deleting a chat is permanent; the interface warns that the deletion cannot be undone.
- Chat privacy is enforced at the backend, not only by hiding entries in the interface.
- Memory shared across the user's conversations is governed separately by [PRD-054](PRD-054-ai-assistant-shared-memory.md).

## Acceptance criteria
- **Given** a signed-in user with conversations, **When** they open the chats page, **Then** all of their own conversations are listed, newest first, and none of another user's conversations appear.
- **Given** a user opens one of their conversations, **When** it loads, **Then** all of its messages are shown in order and the user can send a follow-up message in it.
- **Given** a user renames one of their own conversations to a non-empty title, **When** the rename is saved, **Then** the new title appears in their list; renaming to an empty title is rejected.
- **Given** a user deletes one of their own conversations and confirms, **When** the deletion completes, **Then** the conversation and its messages are permanently removed from the list and can no longer be opened.
- **Given** a user (including a System Admin) tries to list, open, rename, delete, or continue another user's conversation, **When** the request is made, **Then** it is refused and no data is disclosed or changed.
- **Given** a user starts a new conversation and sends a first message, **When** the message is accepted, **Then** the conversation is saved in that user's list.
- **Given** an unauthenticated request to the chats page or a conversation, **When** it is made, **Then** it is rejected per [PRD-007](PRD-007-unauthorized-access-handling.md).
