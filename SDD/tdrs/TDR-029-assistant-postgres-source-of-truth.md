# TDR-029: Assistant conversations are stored in Postgres as the source of truth

- **Status:** Approved
- **Date:** 2026-12-24
- **Related:** [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [TDR-008](TDR-008-postgres-postgis.md), [TDR-013](TDR-013-typeorm-migrations.md), [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-028](TDR-028-assistant-server-side-pending-action-confirmation.md)
- **Sources:** Written choice answer recorded in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (Q7 option A)

## Context
[PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md) requires per-user private conversation lists, message history, rename, and permanent delete; [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md) requires per-user memory that can be viewed and cleared; [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md) requires pending actions tied to the conversation. The OpenCode SDK has its own session/message storage on the local machine, which GeoWathiq cannot query with its ownership rules or clean up transactionally. The owner chose Postgres in the application database as the source of truth.

## Options offered and your choice
**Question (2026-12-24, Q7):** Where is the source of truth for conversations and messages?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Postgres/TypeORM in the application database; each conversation linked to an OpenCode session that is rebuilt from stored history if lost | ✅ | ✅ |
| B | OpenCode session storage only | | |
| C | Stateless prompt per turn with full history from Postgres, no stored OpenCode sessions | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

## Decision
GeoWathiq's PostgreSQL database, accessed through TypeORM ([TDR-008](TDR-008-postgres-postgis.md), [TDR-013](TDR-013-typeorm-migrations.md)), is the source of truth for assistant conversations, messages, pending actions, and memory.

- **Application tables:** conversations (id, owner user id, title, OpenCode session id reference, timestamps), conversation messages/events (id, conversation id, role/type such as user message, assistant reply, proposal, confirmation, result, error; text/content, ordering/timestamps), pending actions ([TDR-028](TDR-028-assistant-server-side-pending-action-confirmation.md)), and per-user assistant memory ([TDR-030](TDR-030-assistant-shared-memory-summary.md)). Exact fields, types, constraints, and indexes are defined in the database design step.
- **Ownership in queries:** every conversation query is scoped by the authenticated user's id from the session, never from a request parameter; deleting a conversation hard-deletes its messages (permanent deletion per [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md)) in one transaction.
- **OpenCode session mapping:** each GeoWathiq conversation maps to one OpenCode session id (stored on the conversation). The OpenCode session is an execution detail; if it is missing or host state was reset, the backend recreates it from the stored conversation history/memory before processing the next message.
- **Message persistence on failure:** the user's message is persisted before the model call so it remains visible when the model fails ([PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md)); assistant side effects (reply, error event, proposal, result) are persisted as they complete.
- **OpenCode local storage:** not used as the source of truth and not exposed to users; deleting a conversation attempts cleanup of the mapped OpenCode session but GeoWathiq's own tables remain authoritative.
- **No new datastore:** no SQLite/file/vector store is added for assistant data; no embeddings are introduced.

## Options considered
### Option A: Postgres source of truth with mapped OpenCode session (chosen)
- Pros: Owner-scoped queries, permanent delete, rename, memory view/clear, audit, and pending-action transactions all live in one transactional store with the rest of the app; existing TypeORM migrations and backups cover assistant data; lost OpenCode sessions can be rebuilt from history.
- Cons: Duplicates message content between Postgres and the OpenCode session store; requires rebuilding logic when the session is lost; messages must be mapped between app records and model context.

### Option B: OpenCode session storage only
- Pros: No new tables or mapping code for messages.
- Cons: Ownership, privacy, permanent deletion, memory view/clear, and cross-chat memory cannot be enforced transactionally with app data; local OpenCode storage is not covered by app DB backup/migrations; data would not be portable to a future hosted deployment.

### Option C: Stateless prompt per turn
- Pros: No OpenCode session state to keep in sync; full history always from Postgres.
- Cons: Sending the full history every turn increases token usage on the free model and makes long conversations impractical; loses OpenCode session/tool-loop state.
- Why not: The owner chose persistent mapped sessions with Postgres as the source of truth.

## Consequences
- Positive: One source of truth with full ownership and lifecycle control; assistant data is covered by existing DB backup and migration practice; rebuild path when the embedded host loses state.
- Negative / trade-offs we accept: Two copies of conversation content (app DB and OpenCode local session) must be kept consistent; deletion cleanup of OpenCode sessions is best-effort; storage grows with chat history (permanent delete is user-driven).
- Follow-ups: Database design for the new entities and FKs to accounts; migration; repository/service ownership checks; message-type contract shared with frontend.

## Verification
- Creating a conversation, sending messages, renaming, and deleting persist correctly in Postgres and are visible only to the owner.
- Deleting a conversation removes it and its messages from Postgres and it cannot be opened afterwards.
- With the OpenCode session cleared (simulating host state loss), the next message in an existing conversation still works by rebuilding the session from stored history, without losing prior messages.
- A failed model turn still leaves the user's message persisted and visible in the conversation.

## Revisit when
Conversation volume makes storing full message text in Postgres costly, or a hosted multi-instance deployment requires sharing OpenCode host state across instances.
