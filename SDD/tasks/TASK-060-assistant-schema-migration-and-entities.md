# TASK-060: Add the assistant schema migration and TypeORM entities

- **Status:** Done
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-030](../tdrs/TDR-030-assistant-shared-memory-summary.md), [DB-019](../DATABASE.md#db-019), [DB-020](../DATABASE.md#db-020), [DB-021](../DATABASE.md#db-021), [DB-022](../DATABASE.md#db-022), [DB-023](../DATABASE.md#db-023), [ARCH-012](../ARCHITECTURE.md#arch-012), [ARCH-014](../ARCHITECTURE.md#arch-014), [ARCH-045](../ARCHITECTURE.md#arch-045), [ARCH-051](../ARCHITECTURE.md#arch-051), [ARCH-061](../ARCHITECTURE.md#arch-061)
- **Touches:** backend/src/database/migrations/, backend/src/modules/assistant/entities/, backend/test/assistant/schema/
- **Thread:** None
- **Issue:** [#168](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/168)

## What

Create one TypeORM migration and the four assistant TypeORM entities that implement the assistant tables, enums, constraints, and indexes defined in [DB-019](../DATABASE.md#db-019) to [DB-022](../DATABASE.md#db-022).

**Out of scope:** Services, controllers, DTOs, tools, and the Nest module wiring ([TASK-061](TASK-061-assistant-config-and-env.md) to [TASK-073](TASK-073-assistant-sse-messages-endpoint.md)); seed data (none is allowed for assistant tables per [ARCH-015](../ARCHITECTURE.md#arch-015)); any business audit table ([DB-023](../DATABASE.md#db-023)).

## Why

Every assistant service, tool, and SSE turn depends on the four tables and their constraints being present in PostgreSQL. [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md) makes PostgreSQL the source of truth for conversations, messages, pending actions, and memory, and [ARCH-014](../ARCHITECTURE.md#arch-014) requires schema changes through versioned migrations rather than synchronization.

## How

1. Inspect the latest existing migration in `backend/src/database/migrations/` and follow its naming, timestamp, `up`/`down`, and enum-creation conventions; add a new migration that creates `assistant_conversations`, `assistant_messages`, `assistant_pending_actions`, and `assistant_memories` exactly as [DB-019](../DATABASE.md#db-019) to [DB-022](../DATABASE.md#db-022) define them, including the `assistant_message_kind`, `assistant_action_type`, and `assistant_pending_action_status` enums and every listed index, partial unique index, check constraint, foreign key, and delete action.
2. Create `backend/src/modules/assistant/entities/` with entities for the four tables (for example `assistant-conversation.entity.ts`, `assistant-message.entity.ts`, `assistant-pending-action.entity.ts`, `assistant-memory.entity.ts`) using the project's existing TypeORM entity conventions, app-generated UUID v7 ids, enum mappings, JSONB columns, UTC timestamps, and relation definitions; do not restate schema rules in separate documentation.
3. Register the entities where the project's TypeORM configuration discovers entities (data-source and database module patterns used by the existing entities), without registering the assistant module yet.
4. Make the migration safe to run in the existing migration flow and reversible in `down` by dropping the assistant indexes, tables, and enums in dependency order; confirm the migration does not alter any existing table, seed, or enum.
5. Add deterministic database tests under `backend/test/assistant/schema/` (following the existing `backend/test/` setup) that apply the migration and assert the four tables, the enum values, the `assistant_conversations` title check, owner foreign keys, cascading message/pending-action deletion, the `assistant_messages.pending_action_id` `ON DELETE SET NULL` action, the one-pending-per-conversation partial unique index, and the `assistant_conversations.opencode_session_id` partial unique index.
6. Run the assistant schema tests, the existing migration and database checks, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** a database at the previous migration, **When** the new migration runs, **Then** `assistant_conversations`, `assistant_messages`, `assistant_pending_actions`, and `assistant_memories` exist with the columns, nullability, defaults, checks, foreign keys, and delete actions in [DB-019](../DATABASE.md#db-019) to [DB-022](../DATABASE.md#db-022).
- **Given** the migrated database, **When** the enum types are inspected, **Then** `assistant_message_kind` has the 7 values, `assistant_action_type` has the 7 values, and `assistant_pending_action_status` has the 6 values listed in [DATABASE.md](../DATABASE.md).
- **Given** the migrated database, **When** indexes are inspected, **Then** the one-pending-per-conversation partial unique index, the non-null `opencode_session_id` partial unique index, and all btree indexes listed in [DB-019](../DATABASE.md#db-019) to [DB-022](../DATABASE.md#db-022) exist.
- **Given** a blank or whitespace-only conversation title or a title longer than 100 characters, **When** a row is inserted, **Then** the database rejects it; **Given** a 1-character or 100-character trimmed title, **Then** it is accepted.
- **Given** a conversation with messages and a pending action, **When** the conversation is deleted, **Then** its messages and pending actions are deleted by `ON DELETE CASCADE`; **Given** a pending action referenced by a message, **When** the pending action is deleted, **Then** the message remains with a null `pending_action_id`.
- **Given** two `pending` pending actions in one conversation, **When** the second is inserted, **Then** the partial unique index rejects it; **Given** the first is moved to a terminal state, **Then** a new `pending` row is accepted.
- **Given** the migration `down` method, **When** it runs on the migrated database, **Then** all assistant objects are removed and existing tables and data are unchanged.
- **Given** the new tests, backend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should [FEAT-005](../features/FEAT-005-ai-assistant.md) be broken into tasks?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Layer/module slices: foundation, services and tools, SSE, frontend components, and tests, with 23 small tasks (Recommended) | ✅ | ✅ |
| B | Vertical slices per capability, fewer and larger backend-plus-frontend tasks | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-24 (chat).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-24
- **Finished:** 2026-12-24
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/database/migrations/1798135233217-AssistantSchema.ts | Created | Versioned migration creating the three assistant enums, four assistant tables, title check, primary keys, foreign keys with delete actions, named btree indexes, partial unique indexes, and reversible `down` that drops only assistant objects (How steps 1 and 4) |
| backend/src/modules/assistant/entities/assistant-conversation.entity.ts | Created | `AssistantConversation` entity for `assistant_conversations` ([DB-019](../DATABASE.md#db-019)) with UUID v7 ids, enum-free columns, `timestamptz` timestamps, and index metadata (How step 2) |
| backend/src/modules/assistant/entities/assistant-message.entity.ts | Created | `AssistantMessage` entity and `AssistantMessageKind` enum for append-only `assistant_messages` ([DB-020](../DATABASE.md#db-020)), including identity `seq`, JSONB metadata, and pending-action link (How step 2) |
| backend/src/modules/assistant/entities/assistant-pending-action.entity.ts | Created | `AssistantPendingAction` entity plus `AssistantActionType` and `AssistantPendingActionStatus` enums for `assistant_pending_actions` ([DB-021](../DATABASE.md#db-021)), including JSONB payload/result and 30-minute expiry default (How step 2) |
| backend/src/modules/assistant/entities/assistant-memory.entity.ts | Created | `AssistantMemory` entity keyed by `user_id` for `assistant_memories` ([DB-022](../DATABASE.md#db-022)) (How step 2) |
| backend/test/assistant/schema/assistant-schema.e2e-spec.ts | Created | Deterministic PostgreSQL integration tests for up/down migration, tables/columns/defaults, enums, constraints/foreign keys, partial unique indexes, title check, cascades, set-null behavior, UUID v7 ids, JSONB, and existing-data preservation (How step 5) |
| backend/test/assistant/schema/env.setup.ts | Created | Test environment setup for the assistant schema suite |
| backend/test/assistant/schema/jest-e2e.json | Created | Jest configuration for the assistant schema suite |
| backend/test/database/migrations/initial-schema.e2e-spec.ts | Modified | Made cleanup, duplicate-migration assertion, and revert test migration-count agnostic so the existing database suite passes with the new migration (user-approved deviation) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a database at the previous migration, When the new migration runs, Then the four assistant tables exist with columns, nullability, defaults, checks, foreign keys, and delete actions in [DB-019](../DATABASE.md#db-019)..[DB-022](../DATABASE.md#db-022) | `assistant-schema.e2e-spec.ts > up migration > creates the four assistant tables with the columns, types, nullability, defaults, and identity column from DB-019..DB-022`; `creates the title check, primary keys, unique constraint, and foreign keys with the specified delete actions` | Pass |
| 2 | Given the migrated database, When enum types are inspected, Then all three assistant enums have the exact values from DATABASE.md | `assistant-schema.e2e-spec.ts > up migration > creates the three assistant enums with the exact labels from DATABASE.md` | Pass |
| 3 | Given the migrated database, When indexes are inspected, Then the one-pending-per-conversation partial unique index, non-null `opencode_session_id` partial unique index, and all listed btree indexes exist | `assistant-schema.e2e-spec.ts > up migration > creates every listed btree index, the partial unique indexes, and the descending chats-list ordering` | Pass |
| 4 | Given blank/whitespace-only or >100-character titles, When inserted, Then rejected; Given 1-character or 100-character trimmed titles, Then accepted | `assistant-schema.e2e-spec.ts > up migration > applies the title check for blank, whitespace-only, too-long, and trimmed 1..100 characters` | Pass |
| 5 | Given a conversation with messages and pending actions, When deleted, Then messages/pending actions cascade; Given a linked pending action, When deleted, Then the message remains with a null `pending_action_id` | `assistant-schema.e2e-spec.ts > up migration > enforces owner foreign keys with RESTRICT and cascades conversation deletion to messages and pending actions`; `keeps a message with a null pending_action_id when its linked pending action is deleted` | Pass |
| 6 | Given two pending pending actions in one conversation, When the second is inserted, Then the partial unique index rejects it; after a terminal state a new pending row is accepted | `assistant-schema.e2e-spec.ts > up migration > creates one pending action per conversation and allows a new pending row after a terminal state` | Pass |
| 7 | Given the migration `down` method, When it runs on the migrated database, Then all assistant objects are removed and existing tables and data are unchanged | `assistant-schema.e2e-spec.ts > down migration > removes every assistant object while leaving existing tables, enums, and data unchanged` | Pass |
| 8 | Given the new tests, backend type check, lint on changed files, and format check, When they run, Then all pass | Assistant schema Jest suite: 1 suite / 11 tests passed; `yarn test:database`: 5 suites / 26 tests passed; `yarn typecheck`: passed; `yarn build`: passed; `yarn eslint` on all changed TypeScript files: passed; `yarn format:check`: passed | Pass |

Commands run: `yarn typecheck` : passed; `yarn build` : passed; `yarn prettier --write <changed files>` and `yarn format:check` : passed; `yarn eslint <changed files>` : passed; `node --env-file-if-exists=.env --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assistant/schema/jest-e2e.json --runInBand` with disposable `TEST_DATABASE_URL` : 1 suite / 11 tests passed (run twice); `yarn test:database` with disposable `TEST_DATABASE_URL` : 5 suites / 26 tests passed (run twice, including after the assistant suite left both migrations applied). Verification used a disposable local PostgreSQL 19 cluster with PostGIS/pg_trgm; the cluster was stopped and its temporary data directory removed, and the development database was not modified.

### Deviations
- Modified `backend/test/database/migrations/initial-schema.e2e-spec.ts` outside the task's Touches to make its cleanup and assertions migration-count agnostic after it failed with the second migration (it expected exactly one applied migration and that one `migration:revert` removed the initial schema). User written choice on 2026-12-24 (chat, option A "Update existing test minimally (Recommended)"): cleanup reverts all applied migrations; the duplicate-migration check asserts one `InitialSchema1797498845268` row and no duplicate names; the revert test reverts every applied migration in reverse order and verifies each removal.
- Entities define plain FK columns (`user_id`, `conversation_id`, `pending_action_id`) instead of TypeORM relation decorators, matching the existing `Asset`/`User`/`AssetCategory` entities and the no-cross-module-entity-import rule ([ARCH-006](../ARCHITECTURE.md#arch-006)); the migration creates all relation-backed foreign keys and delete actions.

### Follow-ups
- No `package.json` script was added for the new assistant schema Jest configuration (`backend/test/assistant/schema/jest-e2e.json`) because `package.json` is outside the task's Touches; the suite is run directly with that Jest config. A dedicated script can be added in a later task if desired.
