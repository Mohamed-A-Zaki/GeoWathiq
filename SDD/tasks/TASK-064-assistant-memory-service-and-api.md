# TASK-064: Implement owner-scoped assistant memory storage and API

- **Status:** Done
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

## Implementation record

- **Started:** 2026-12-24
- **Finished:** 2026-12-24
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assistant/services/assistant-memory.service.ts | Created | Owner-scoped `AssistantMemoryService` on the injected TypeORM `DataSource`/`assistant_memories` repository: `getSummary`, `getMemory`, `setSummary` (length validation + secret stripping + upsert), `clear` (row-only delete), and `getPromptContext` (How step 1) |
| backend/src/modules/assistant/controllers/assistant-memory.controller.ts | Created | Session-scoped `GET` and `DELETE /api/v1/assistant/memory` endpoints using the request user id only, returning `{ summary, updatedAt }` or the empty state, and the `ASSISTANT_UNAVAILABLE` 503 envelope when unconfigured (How steps 2 and 3) |
| backend/src/modules/assistant/dto/assistant-memory.dto.ts | Created | `AssistantMemoryResponseDto` with OpenAPI metadata for `summary` and nullable date-time `updatedAt` (How step 4) |
| backend/src/modules/assistant/assistant.module.ts | Modified | Registers `AssistantMemoryController` and `AssistantMemoryService`, keeps the host adapter provider, and exports only `AssistantMemoryService` plus the host adapter token for later assistant tasks (How step 4) |
| backend/test/assistant/memory/jest.config.json | Created | Dedicated Jest config for the assistant memory e2e suite (How step 5) |
| backend/test/assistant/memory/env.setup.ts | Created | Test environment defaults with an unconfigured assistant by default (How step 5) |
| backend/test/assistant/memory/helpers/memory-test-database.ts | Created | Fresh migration reset helper for the disposable test database (How step 5) |
| backend/test/assistant/memory/assistant-memory.e2e-spec.ts | Created | Supertest/DB suite covering empty state, set/read/clear, owner isolation, secret stripping and leaks, validation, auth/account/role checks, OpenAPI, and unconfigured 503 envelope (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a signed-in user with no memory row, When they call `GET /api/v1/assistant/memory`, Then the response is the empty readable state (`summary: ''`) and no row is created as a side effect | `assistant-memory.e2e-spec.ts > returns the empty state for a new user without creating a row` (also checks `getPromptContext` returns `''` and row count stays 0) | Pass |
| 2 | Given a stored sanitized summary, When the owner calls `GET /api/v1/assistant/memory`, Then they receive their readable summary; Given another signed-in user calls it, Then they receive only their own empty or stored summary and never the first user's content | `assistant-memory.e2e-spec.ts > stores and returns the readable summary to all of its owner roles`; `keeps side-by-side System Admin and Viewer memories strictly isolated` (both roles, distinct users, foreign `userId` query ignored) | Pass |
| 3 | Given the owner calls `DELETE /api/v1/assistant/memory`, When it succeeds, Then the user's `assistant_memories` row is deleted, a later `GET` returns the empty state, and the user's conversations and messages still exist | `assistant-memory.e2e-spec.ts > clears only the memory row and leaves conversations and messages intact` (also verifies idempotent second clear) | Pass |
| 4 | Given a secret-like value in memory input, When it is saved, Then the secret is rejected or removed and never appears in the stored row, logs, or `GET` response | `assistant-memory.e2e-spec.ts > strips secret-like values before storage and never exposes them in responses, prompt context, or logs` (password/API key/OpenCode key/JWT/Bearer/authorization/English+Arabic credentials, plus legacy-row read sanitization); `rejects an overlong summary with the shared validation envelope and stores nothing` | Pass |
| 5 | Given an unauthenticated request or a disabled account, When it calls either memory endpoint, Then it is rejected by the existing auth/account checks with no data access | `assistant-memory.e2e-spec.ts > returns 401 UNAUTHORIZED for unauthenticated calls to both memory endpoints without touching data`; `rejects a disabled account on its next request and leaves memory untouched`; `applies a changed database role on the next protected request while keeping owner scoping` | Pass |
| 6 | Given the assistant is not configured, When either memory endpoint is called, Then the standard `{ error: { code, message, details? } }` unavailable envelope is returned | `assistant-memory.e2e-spec.ts > returns the standard 503 unavailable envelope for both endpoints without touching data`; `returns the unavailable envelope instead of the empty state for a new user and creates no row` | Pass |
| 7 | Given the new tests, backend type check, lint on changed files, and format check, When they run, Then all pass | New Jest suite: 1 suite / 12 tests passed; existing assistant agent suite: 3 suites / 12 tests passed; existing assistant opencode suite: 3 suites / 17 tests passed; `yarn typecheck`: passed; ESLint on changed files: passed; Prettier check on changed files: passed; `yarn build`: passed | Pass |

Commands run (from `backend/` unless noted):
- Disposable PostgreSQL 19 cluster with PostGIS on `127.0.0.1:55464`, `TEST_DATABASE_URL=postgres://postgres@127.0.0.1:55464/geowathiq_memory_test`; `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assistant/memory/jest.config.json --runInBand` : 1 suite / 12 tests passed (cluster stopped and data directory removed afterwards).
- `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assistant/agent/jest.config.json --runInBand` : 3 suites / 12 tests passed.
- `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assistant/opencode/jest.config.json --runInBand` : 3 suites / 17 tests passed.
- `yarn typecheck` : passed.
- `yarn eslint src/modules/assistant/services/assistant-memory.service.ts src/modules/assistant/controllers/assistant-memory.controller.ts src/modules/assistant/dto/assistant-memory.dto.ts src/modules/assistant/assistant.module.ts test/assistant/memory/assistant-memory.e2e-spec.ts test/assistant/memory/env.setup.ts test/assistant/memory/helpers/memory-test-database.ts` : passed.
- `yarn prettier --check src/modules/assistant/services/assistant-memory.service.ts src/modules/assistant/controllers/assistant-memory.controller.ts src/modules/assistant/dto/assistant-memory.dto.ts src/modules/assistant/assistant.module.ts "test/assistant/memory/**/*.ts" "test/assistant/memory/**/*.json"` : passed.
- `yarn build` : passed.

### Deviations
- **Controller path:** placed at `backend/src/modules/assistant/controllers/assistant-memory.controller.ts` to match the task's `Touches` list and existing module layout, instead of How step 3's "at the root of `modules/assistant/`" wording.
- **Repository injection:** the service injects TypeORM `DataSource` with `@Inject(DataSource)` and gets the `AssistantMemory` repository via `getRepository(AssistantMemory)`, matching `CategoriesService`, `UsersService`, and `AssetsService`, rather than adding a `@InjectRepository` provider to the module.
- **Unconfigured 503 envelope:** the global `ApiExceptionFilter` replaces thrown 5xx exception bodies with the generic `HTTP_503` fallback. Following `HealthController`'s precedent, the controller uses `@Res({ passthrough: true })`, sets `response.status(503)`, and returns the standard `{ error: { code: 'ASSISTANT_UNAVAILABLE', message: 'The assistant is currently unavailable. No action was executed.' } }` envelope directly; no shared filter was changed.
- **Summary bound and sanitization choice:** the specs do not state a numeric summary limit, so the service bounds summaries at `ASSISTANT_MEMORY_SUMMARY_MAX_LENGTH = 2_000` Unicode code points using existing `countCodePoints` validation conventions (`VALIDATION_FAILED` with field `summary`, codes `SUMMARY_INVALID`/`SUMMARY_LENGTH`). Secret-like values are stripped to `[REDACTED]` rather than rejecting the whole summary, with the same sanitizer applied on reads and prompt-context lookups; memory content is never logged.

### Follow-ups
- The global `ApiExceptionFilter` still hides explicit 5xx bodies for exceptions thrown outside controllers that write the response directly; later assistant endpoints (for example turn/stream orchestration in [TASK-072](TASK-072-assistant-turn-orchestration.md)) that need the same `ASSISTANT_UNAVAILABLE` envelope should reuse this pattern or revisit the shared filter in a dedicated task.
- Like the existing `backend/test/assistant/agent/` and `backend/test/assistant/opencode/` suites, this suite runs through its own Jest config; `package.json` has no assistant test script yet and was outside this task's `Touches`.
