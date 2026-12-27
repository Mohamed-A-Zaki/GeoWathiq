# TASK-106: Make shared-memory updates atomic per user

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [TDR-030](../tdrs/TDR-030-assistant-shared-memory-summary.md), [DB-022](../DATABASE.md#db-022), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-053](../ARCHITECTURE.md#arch-053), [ARCH-059](../ARCHITECTURE.md#arch-059), [ARCH-061](../ARCHITECTURE.md#arch-061)
- **Touches:** backend/src/modules/assistant/services/assistant-memory.service.ts, backend/src/modules/assistant/tools/assistant-memory.tools.ts, backend/test/assistant/tools-memory/, backend/test/assistant/memory/
- **Thread:** None
- **Issue:** [#213](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/213)

## What

Serialize each user's shared-memory read-modify-write in Postgres so concurrent `remember` and `forget` calls from different chats cannot lose an update or resurrect a forgotten item.

**Out of scope:** Public API shapes, response messages, schema changes, and pending-action or conversation behavior ([TASK-107](TASK-107-assistant-pending-action-card-current-state.md)).

## Why

[FEAT-005](../features/FEAT-005-ai-assistant.md) code review finding 1 (2026-12-27): the [TASK-065](TASK-065-assistant-memory-tools.md) handlers read the summary, compute the next summary in process, then call `setSummary`/`clear` with no lock, so two concurrent turns for one user overwrite each other and one fact is lost. [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md) requires every user's shared memory to keep all explicitly remembered facts across chats, and the single per-user row in [DB-022](../DATABASE.md#db-022) means each mutation must be atomic per user under [TDR-030](../tdrs/TDR-030-assistant-shared-memory-summary.md).

## How

1. Add an owner-scoped transactional read-modify-write method to `AssistantMemoryService` that opens one `dataSource.transaction`, takes a per-user transaction advisory lock (for example `SELECT pg_advisory_xact_lock(hashtextextended($1, 0))` on the caller's `userId`), re-reads the sanitized current summary inside the lock, applies a pure transform supplied by the caller, and persists the result inside the same transaction.
2. In that locked method, validate and sanitize the transformed summary to at most 2000 code points and upsert the row; an empty transformed summary deletes the user's row (the existing clear semantics). Keep `getSummary`, `getMemory`, `setSummary`, `clear`, and `getPromptContext` behavior and signatures unchanged for existing callers.
3. Move the in-process summary computation out of `assistant-memory.tools.ts` into pure transforms passed to the locked mutation method: `remember` keeps its duplicate check (normalized case-insensitive line comparison), append, and 2000-code-point limit; `forget` keeps the matching rules from [TASK-094](TASK-094-assistant-forget-matching.md) and removes all matched lines, deleting the row when none remain. Keep the tool result shapes, argument handling, error codes, and error messages identical to [TASK-065](TASK-065-assistant-memory-tools.md) and [TASK-094](TASK-094-assistant-forget-matching.md).
4. Update `AssistantMemoryToolService` to the locked mutation surface the handlers now use.
5. Update the in-memory `DataSource` mock in `backend/test/assistant/tools-memory/assistant-memory.tools.spec.ts` to support transactions and the manager/repository calls the locked method uses; keep all existing handler tests passing with their current expectations.
6. Add DB-backed integration tests under `backend/test/assistant/memory/` and `backend/test/assistant/tools-memory/` for concurrent same-user operations: two different `remember` calls both persist, a concurrent `forget` and `remember` neither lose the new fact nor resurrect the removed one, and a concurrent `clear` and `remember` end in one valid serialized state; add a per-user isolation check (another user's memory is unaffected).
7. Run the backend unit suite, the memory integration suite against an isolated disposable PostgreSQL/PostGIS database, backend typecheck, lint on changed files, and Prettier check; run `sdd_check.py linkify`, `check`, and `index` after editing records.

## Acceptance criteria

- **Given** one user's shared memory and two chats whose tool calls run at the same time, **When** two `remember` calls for different facts execute concurrently, **Then** both return `status: 'remembered'` and both facts are present in the stored summary and in `getMemory` (regression: before the fix one update is lost).
- **Given** a user's memory containing an item, **When** a `forget` of that item and a `remember` of another fact run concurrently, **Then** after both finish the forgotten item is absent and the newly remembered fact is present, with no lost update and no resurrected item.
- **Given** a user's memory and concurrent `clear` and `remember` calls, **When** both finish, **Then** the stored summary matches one serialized order (either empty, or containing only the newly remembered fact), never a partial or mixed state.
- **Given** the existing [TASK-065](TASK-065-assistant-memory-tools.md) and [TASK-094](TASK-094-assistant-forget-matching.md) tool behavior, **When** duplicate detection, matching, 500/2000 code-point limits, secret sanitization, per-user isolation, and error paths run, **Then** tool results and error codes/messages are unchanged and their tests still pass.
- **Given** the changes, **When** verification runs, **Then** the backend unit suite, memory DB integration tests, backend typecheck, lint on changed files, and Prettier check pass.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved specs, the [FEAT-005](../features/FEAT-005-ai-assistant.md) code review finding listed in Sources, and the original [TASK-064](TASK-064-assistant-memory-service-and-api.md), [TASK-065](TASK-065-assistant-memory-tools.md), and [TASK-094](TASK-094-assistant-forget-matching.md); no options were offered. The project owner confirmed this Fix plan in writing in the project chat on 2026-12-27 ("Confirm and start TASK-106").

## Spec changes

None

## Implementation record

- **Started:** 2026-12-27
- **Finished:** 2026-12-27
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assistant/services/assistant-memory.service.ts | Modified | Added `AssistantMemoryReadError`, `AssistantMemoryMutation<T>`, per-user transactional `withUserMemoryLock` using `pg_advisory_xact_lock(hashtextextended($1, 0))`, and `mutateSummary` that re-reads inside the lock and validates/sanitizes/upserts or deletes inside the same transaction; wrapped `setSummary` and `clear` in the same lock while keeping their signatures and existing behavior. |
| backend/src/modules/assistant/tools/assistant-memory.tools.ts | Modified | `remember` and `forget` now validate arguments then call only `mutateSummary` with pure transforms preserving [TASK-065](TASK-065-assistant-memory-tools.md) and [TASK-094](TASK-094-assistant-forget-matching.md) matching/dedupe behavior, 500/2000 code-point limits, secret sanitization, result shapes, messages, and read/write error mapping; `AssistantMemoryToolService` now picks `mutateSummary`. |
| backend/test/assistant/memory/assistant-memory.e2e-spec.ts | Modified | Added four DB-backed concurrent mutation tests: remember/remember, forget/remember, clear/remember, and per-user isolation; the read barrier makes the pre-fix lost-update/resurrection failures deterministic. |
| backend/test/assistant/tools-memory/assistant-memory.tools.spec.ts | Modified | In-memory `DataSource` mock now supports `transaction` and the per-user lock query; failure fakes now reject `mutateSummary` (`AssistantMemoryReadError` for read failures), preserving all existing handler expectations. |
| backend/test/assistant/tool-bridge/assistant-tool-bridge.spec.ts | Modified | Updated the bridge test's memory service mock and call assertion from `getSummary`/`setSummary`/`clear` to `mutateSummary` after the `AssistantMemoryToolService` surface change. |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given one user's shared memory and two chats whose tool calls run at the same time, When two remember calls for different facts execute concurrently, Then both return status remembered and both facts are present in stored summary and getMemory (regression: before the fix one update is lost). | Pre-fix `assistant-memory.e2e-spec.ts > atomic per-user memory mutations > keeps both facts when two chats remember concurrently` failed: stored summary length was 2 (`Prefers concise replies.`, `Fact A`), with `Fact B` lost. After the fix the same test passed with all three lines and `getMemory` matching. | Pass |
| 2 | Given a user's memory containing an item, When a forget of that item and a remember of another fact run concurrently, Then after both finish the forgotten item is absent and the newly remembered fact is present, with no lost update and no resurrected item. | Pre-fix `... > keeps a concurrent forget and remember without losing the new fact or resurrecting the removed one` failed with `Old coffee preference` resurrected; after the fix it passed with exactly `Likes maps` and `Works in Riyadh` in storage and `getMemory`. | Pass |
| 3 | Given a user's memory and concurrent clear and remember calls, When both finish, Then the stored summary matches one serialized order (either empty, or containing only the newly remembered fact), never a partial or mixed state. | Pre-fix `... > leaves one serialized state when clear and remember run concurrently` failed with mixed `Existing fact\nNew fact`; after the fix it passed with only `''` or `'New fact'`. | Pass |
| 4 | Given the existing [TASK-065](TASK-065-assistant-memory-tools.md) and [TASK-094](TASK-094-assistant-forget-matching.md) tool behavior, When duplicate detection, matching, 500/2000 code-point limits, secret sanitization, per-user isolation, and error paths run, Then tool results and error codes/messages are unchanged and their tests still pass. | `tools-memory` config: 2 suites / 11 tests passed (existing [TASK-065](TASK-065-assistant-memory-tools.md)/[TASK-094](TASK-094-assistant-forget-matching.md) handler behavior and boundaries); `tool-bridge` config: 2 suites / 16 tests passed; full memory integration config: 1 suite / 16 tests passed including the new per-user isolation test and existing memory API tests. | Pass |
| 5 | Given the changes, When verification runs, Then the backend unit suite, memory DB integration tests, backend typecheck, lint on changed files, and Prettier check pass. | Backend unit run (`jest --runInBand`): 8 suites / 145 tests passed; memory integration: 1 suite / 16 tests passed; `tsc --noEmit`: exit 0; `eslint` on the five changed files: 0 problems; `prettier --check` on the five changed files: all matched files use Prettier code style. | Pass |

Commands run: pre-fix with `TEST_DATABASE_URL=postgres://postgres@localhost:55432/geowathiq_test`, `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assistant/memory/jest.config.json --runInBand -t "atomic per-user"` : 4 new tests failed and 12 were skipped, confirming the lost-update/resurrection/mixed-state defects; post-fix same scoped command: 4 passed / 12 skipped; `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assistant/memory/jest.config.json --runInBand` : 1 suite / 16 tests passed; `... --config ./test/assistant/tools-memory/jest.config.json --runInBand` : 2 suites / 11 tests passed; `... --config ./test/assistant/tool-bridge/jest.config.json --runInBand` : 2 suites / 16 tests passed; `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --runInBand` : 8 suites / 145 tests passed; `node ./node_modules/typescript/bin/tsc --noEmit` : exit 0; `node ./node_modules/eslint/bin/eslint.js` on the five changed files : exit 0; `node ./node_modules/prettier/bin/prettier.cjs --check` on the five changed files : exit 0. Memory integration ran against a disposable isolated PostgreSQL 19 + PostGIS 3.7 cluster on port 55432; the cluster was stopped and removed afterward and the project database was untouched.

### Deviations
- `backend/test/assistant/tool-bridge/assistant-tool-bridge.spec.ts` was not in the task's Touches list, but it consumes `AssistantMemoryToolService` through `createAssistantToolBridgeForServices`; updating its mock and call assertion to `mutateSummary` was required by How step 4 so the existing tool-bridge suite and backend typecheck keep passing. No product, spec, schema, or public response behavior changed.

### Follow-ups
None.
