# TASK-064: Implement owner-scoped assistant memory storage and API

- **Status:** Ready
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-060](TASK-060-assistant-schema-migration-and-entities.md), [TASK-062](TASK-062-assistant-opencode-host-adapter.md)
- **Blocked by:** None
- **Sources:** [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-030](../tdrs/TDR-030-assistant-shared-memory-summary.md), [DB-022](../DATABASE.md#db-022), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-053](../ARCHITECTURE.md#arch-053), [ARCH-059](../ARCHITECTURE.md#arch-059), [ARCH-061](../ARCHITECTURE.md#arch-061)
- **Touches:** backend/src/modules/assistant/services/assistant-memory.service.ts, backend/src/modules/assistant/controllers/assistant-memory.controller.ts, backend/src/modules/assistant/dto/assistant-memory.dto.ts, backend/src/modules/assistant/assistant.module.ts, backend/test/assistant/memory/
- **Thread:** None
- **Issue:** [#172](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/172)

## What

Implement the per-user assistant memory service and the owner-scoped `GET /api/v1/assistant/memory` and `DELETE /api/v1/assistant/memory` endpoints, including secret stripping and the unconfigured-assistant behavior.

**Out of scope:** Agent memory tools and automatic summary updates ([TASK-065](TASK-065-assistant-memory-tools.md) and [TASK-072](TASK-072-assistant-turn-orchestration.md)); injecting memory into prompts ([TASK-072](TASK-072-assistant-turn-orchestration.md)); clearing conversations or messages; any admin access to another user's memory.

## Why

[PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md) requires a readable per-user memory summary that the owner can view and clear without affecting chats, with strict per-user isolation and no secrets. [TDR-030](../tdrs/TDR-030-assistant-shared-memory-summary.md) and [DB-022](../DATABASE.md#db-022) define one lazy per-user row, injection of the full compact summary, and owner-scoped querying; [ARCH-061](../ARCHITECTURE.md#arch-061) requires every query and mutation to be scoped by the session user id.

## How

1. Create `AssistantMemoryService` in `backend/src/modules/assistant/services/assistant-memory.service.ts` using the injected `assistant_memories` repository: `getSummary(userId)` returns the row summary or `''` when no row exists; `setSummary(userId, summary)` validates a bounded length per the existing validation conventions, strips/rejects secret-like content (passwords, credentials, API keys, tokens, session secrets, authorization headers) before saving, and upserts the single row; `clear(userId)` deletes the row without touching `assistant_conversations` or `assistant_messages`; `getPromptContext(userId)` returns the sanitized summary for turn injection or an empty context.
2. Enforce owner scoping exclusively from the authenticated session user id injected by the existing auth guard/request user decorator; no endpoint accepts a user id parameter. Side-by-side System Admin accounts and Viewers only reach their own row.
3. Create `AssistantMemoryController` at the root of `modules/assistant/` with `GET /api/v1/assistant/memory` returning `{ summary, updatedAt }` (or the documented empty shape with `summary: ''` and `updatedAt: null`) and `DELETE /api/v1/assistant/memory` returning the empty state; protect both with the existing session auth and per-request account/role checks used by other modules. When the assistant is not configured, return the [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) unavailable error envelope without touching data; a missing memory row still returns the empty state when configured.
4. Add DTOs/OpenAPI annotations in `dto/assistant-memory.dto.ts` and register the service and controller in `assistant.module.ts`; export only what later assistant services need.
5. Add deterministic Supertest tests under `backend/test/assistant/memory/` covering: empty memory for a new user; set and read back; clearing deletes the row and leaves conversations and messages untouched; user A cannot read or clear user B's memory (both receive only their own); an unauthenticated request returns 401; inactive account or changed role follows existing per-request checks; secret-like inputs (for example `password=...`, `oc_sk_...`, `Bearer ...`) are stripped or rejected so they never appear in storage or response; unavailable configuration returns the standard error envelope.
6. Run the new tests, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** a signed-in user with no memory row, **When** they call `GET /api/v1/assistant/memory`, **Then** the response is the empty readable state (`summary: ''`) and no row is created as a side effect.
- **Given** a stored sanitized summary, **When** the owner calls `GET /api/v1/assistant/memory`, **Then** they receive their readable summary; **Given** another signed-in user calls it, **Then** they receive only their own empty or stored summary and never the first user's content.
- **Given** the owner calls `DELETE /api/v1/assistant/memory`, **When** it succeeds, **Then** the user's `assistant_memories` row is deleted, a later `GET` returns the empty state, and the user's conversations and messages still exist.
- **Given** a secret-like value in memory input, **When** it is saved, **Then** the secret is rejected or removed and never appears in the stored row, logs, or `GET` response.
- **Given** an unauthenticated request or a disabled account, **When** it calls either memory endpoint, **Then** it is rejected by the existing auth/account checks with no data access.
- **Given** the assistant is not configured, **When** either memory endpoint is called, **Then** the standard `{ error: { code, message, details? } }` unavailable envelope is returned.
- **Given** the new tests, backend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes

None
