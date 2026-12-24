# TDR-030: Shared assistant memory is a model-maintained per-user summary in Postgres

- **Status:** Approved
- **Date:** 2026-12-24
- **Related:** [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [TDR-008](TDR-008-postgres-postgis.md), [TDR-026](TDR-026-assistant-model-provider-configuration.md), [TDR-029](TDR-029-assistant-postgres-source-of-truth.md)
- **Sources:** Written choice answer recorded in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (Q5 option A)

## Context
[PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md) requires memory shared across all of a user's conversations, viewable as a readable summary, and clearable by the user, while never crossing users and never storing secrets. The default free model is a chat model without embedding models on the free tier, so a vector-search memory would add an unapproved dependency. The owner chose a compact per-user memory summary maintained by the model.

## Options offered and your choice
**Question (2026-12-24, Q5):** How is shared memory stored and used?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Compact per-user memory summary in Postgres updated by the model after relevant turns, plus an explicit remember/forget tool, injected into the system prompt; viewable and clearable | ✅ | ✅ |
| B | Explicit remember-only key-value memory | | |
| C | Keyword lookup across earlier chat messages | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

## Decision
Shared memory is a single compact, human-readable summary (plus optional structured entries) stored per user in Postgres, maintained by the assistant and injected into the assistant's context.

- **Storage:** one memory record per user in the application database (owned by that user id), holding the human-readable memory text and timestamps. It is created lazily on first write and never shared between users.
- **Updating:** the assistant can update the user's memory through internal tool(s) — an explicit remember/forget capability for durable preferences or facts the user asks to keep, and a bounded update after relevant turns by rewriting the compact summary. Updates only concern information the user provided or confirmed within GeoWathiq's scope; model-generated business data (assets, counts) is not stored in memory.
- **Secrets:** instructions and a server-side safeguard prevent storing credentials, passwords, or secrets in memory; the memory summary exposed to the user must not contain them.
- **Using it:** the current user's memory summary is included in the assistant's context when a conversation turn is processed (e.g., in the system/agent instructions), so relevant information carries across that user's conversations. Another user's memory is never loaded.
- **Viewing and clearing:** the chats page reads the memory summary through an owner-scoped endpoint; clearing deletes/empties the memory record in Postgres without touching conversations or messages ([PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md)); conversations already in an OpenCode session are not retroactively rewritten, but new turns use the cleared memory (the backend must also drop injected memory from the active session context, e.g., rebuild/update the session instructions, so cleared information is no longer used in a continued conversation).
- **No vector search/embeddings:** retrieval is by injecting the full compact summary into context, keeping the free chat model sufficient and behavior deterministic.

## Options considered
### Option A: Model-maintained compact summary + explicit remember/forget tool (chosen)
- Pros: Works with a free chat-only model and no extra infrastructure; memory is human-readable so the "view what the agent remembers" screen shows real content; a compact summary keeps prompt size bounded; users can correct or clear it.
- Cons: Summary quality depends on the model; updating costs extra model calls/tokens on the free quota; needs safeguards against secrets and irrelevant content; clearing must also affect continued conversations, not just new chats.

### Option B: Explicit remember-only key-value memory
- Pros: Fully predictable; no extra model call; user controls exactly what is stored.
- Cons: Assistant does not automatically remember preferences or context the user mentioned; feels less like the "memory" the owner asked for.

### Option C: Keyword lookup across earlier chat messages
- Pros: No summarization step or extra storage beyond messages.
- Cons: Requires searching all messages, injects large raw snippets, and cannot produce a clean "what the agent remembers" summary to view and clear independently.

## Consequences
- Positive: Simple, transparent, inspectable memory; no embeddings or vector database; strict per-user isolation at the query level.
- Negative / trade-offs we accept: Extra model usage to update memory; quality/consistency depends on the free model; clearing memory requires updating session context.
- Follow-ups: Database design for the user memory table; memory endpoints; agent tools/instructions; UI memory panel in the design-system step; tests for isolation and clearing.

## Verification
- A preference stated in conversation A is reflected in the memory summary endpoint and is used in a new conversation B of the same user.
- User B's turns never receive user A's memory summary, and the memory endpoints return only the owner's memory.
- Clearing memory empties the stored summary; a new conversation and a continued conversation no longer use the cleared information; old chats and messages remain.
- A summary and memory update containing a password/secret is rejected or stripped so the memory view never shows it.

## Revisit when
Memory summaries grow too large for the free model's context, semantic retrieval over past chats becomes necessary (requires an embedding provider), or users need multiple named memory records.
