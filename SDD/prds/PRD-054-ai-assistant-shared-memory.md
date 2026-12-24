# PRD-054: AI assistant shared memory across a user's chats

- **Status:** Approved
- **Date:** 2026-12-24
- **Baseline:** v2 (new addition)
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Related:** [PRD-050](PRD-050-ai-assistant-access-and-permissions.md), [PRD-053](PRD-053-ai-assistant-per-user-chats-page.md), [PRD-046](PRD-046-security-requirements-baseline.md)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-24-ai-assistant.md](../open-questions/ANSWERS-2026-12-24-ai-assistant.md) (Q5 option B, Q11 option A)

## Context
The owner asked for memory. The assistant keeps each conversation's message history, and the owner chose shared memory across all of a user's conversations so the assistant recalls relevant information from earlier chats in any new chat. Because that memory persists across chats, the owner also chose that the user can view a summary of what is remembered and clear it.

## Options offered and your choice
**Question (2026-12-24, Q5):** How does the agent's memory work?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Each chat keeps its own context; a new chat starts without knowledge of another chat | ✅ | |
| B | Shared memory across all chats of the same user; the agent recalls information from earlier chats in any new chat | | ✅ |
| C | Independent chats plus selected items stored at user level and used in all chats | | |
| D | Not decided yet | | |

**Outcome:** Approved: option B chosen on 2026-12-24.

**Question (2026-12-24, Q11):** Since memory is shared across a user's chats, can the user view and clear what the agent remembers?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | The chats page has a control to clear the shared memory, and the user can view a summary of what the agent remembers | ✅ | ✅ |
| B | The user can clear the memory only, without viewing its content | | |
| C | Memory is automatic with no user control | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

## Decision
The assistant keeps a shared memory per user that persists across all of that user's conversations.

- In any conversation, the assistant can use relevant information remembered from the user's earlier conversations (such as preferences the user stated or context the user asked it to remember) in addition to the current conversation's messages.
- Memory is strictly per user: it is never read from, written to, or shared with another user's conversations, and it does not cross roles.
- Memory only holds information the user provided or confirmed in their conversations within GeoWathiq's scope; the assistant does not store passwords, credentials, or secrets in memory even if a user mentions them, and a user cannot make the assistant reveal another user's data through memory.
- On the chats page, the user can view a readable summary of what the assistant currently remembers for them.
- On the chats page, the user can clear their shared memory. After clearing, the assistant no longer uses the cleared information in new or continued conversations; already stored conversation messages are kept, and the user's ability to read old chats is unchanged (see [PRD-053](PRD-053-ai-assistant-per-user-chats-page.md)).
- The memory view and clear controls act only on the signed-in user's own memory; no user, including the System Admin, can view or clear another user's memory.
- Memory operations require an authenticated session and follow [PRD-007](PRD-007-unauthorized-access-handling.md).

## Consequences
- The assistant needs a per-user memory store separate from the conversation message history, with a way to produce a human-readable summary.
- Clearing memory affects future assistant behavior but does not delete the chats themselves.
- The memory content must respect the same data visibility and privacy rules as the rest of the assistant ([PRD-050](PRD-050-ai-assistant-access-and-permissions.md)).
- Memory storage technology and extraction rules are implementation choices decided in TDRs.

## Acceptance criteria
- **Given** a user told the assistant a preference in one conversation, **When** they start a new conversation and ask something relevant, **Then** the assistant uses that remembered preference.
- **Given** user A's memory, **When** user B uses the assistant, **Then** user B's replies never use or reveal anything from user A's memory.
- **Given** a signed-in user, **When** they open the chats page, **Then** they can view a readable summary of what the assistant remembers for them.
- **Given** a user clears their shared memory, **When** the clear completes, **Then** a new conversation no longer reflects the cleared information while previously saved conversations and their messages remain readable and openable.
- **Given** a user mentions a password or similar secret, **When** the assistant stores memory, **Then** the secret is not stored in memory or shown back in the memory summary.
- **Given** any request to view or clear another user's memory, **When** it is made, **Then** it is refused without disclosing content.
