# TASK-065: Implement the assistant memory tools

- **Status:** Done
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-063](TASK-063-assistant-locked-down-agent-definition.md), [TASK-064](TASK-064-assistant-memory-service-and-api.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), [TDR-030](../tdrs/TDR-030-assistant-shared-memory-summary.md), [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md), [ARCH-049](../ARCHITECTURE.md#arch-049), [ARCH-050](../ARCHITECTURE.md#arch-050)
- **Touches:** backend/src/modules/assistant/tools/assistant-memory.tools.ts, backend/test/assistant/tools-memory/
- **Thread:** None
- **Issue:** [#173](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/173)

## What

Implement the model-callable memory tools (`remember` and `forget`) that read and update only the current turn user's shared memory through `AssistantMemoryService`.

**Out of scope:** Injecting memory into prompts or automatic summary rewriting after turns ([TASK-072](TASK-072-assistant-turn-orchestration.md)); registering tools on the OpenCode host or supplying user context ([TASK-071](TASK-071-assistant-tool-bridge.md)); exposing raw memory or a user id parameter to the model; any admin memory access.

## Why

[TDR-030](../tdrs/TDR-030-assistant-shared-memory-summary.md) requires explicit remember/forget tool(s) so users can ask the assistant to keep or drop durable facts, with server-side safeguarding against secrets. [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md) requires in-process handlers calling existing services with server-injected user context, and [ARCH-050](../ARCHITECTURE.md#arch-050) requires ownership and secret checks to be enforced server-side rather than only in instructions.

## How

1. Create `backend/src/modules/assistant/tools/assistant-memory.tools.ts` exporting tool definitions and handlers for the exact memory tool names in the agent allowlist from [TASK-063](TASK-063-assistant-locked-down-agent-definition.md); each handler receives the server-injected `userId` from the per-turn tool context, never a user id from model arguments.
2. `remember` validates a short durable fact/preference (bounded length per the existing validation limits), runs the secret guard via `AssistantMemoryService.setSummary`, merges or appends the fact into the compact summary without losing existing items, and returns a small confirmation to the model; `forget` removes the matching remembered item (or clears the relevant item text) through the same service and reports whether anything was removed. Neither tool returns another user's data or raw internal rows.
3. Keep handlers as thin adapters over `AssistantMemoryService`: no direct repository access, no business data mutation, no confirmation card, and no logging of memory content or secrets in technical logs.
4. Add deterministic unit tests under `backend/test/assistant/tools-memory/` using a mocked memory service or test database: remember adds to the current user's memory; forget removes only the matching item; user A's tool calls never read or write user B; secret-like input is stripped/rejected and never stored; a model-supplied `userId` argument is ignored; missing/invalid arguments return a clear tool error without data changes.
5. Run the new tests, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** a turn for user A, **When** the model calls `remember` with a durable preference, **Then** the fact is added to user A's memory summary and user B's memory is unchanged.
- **Given** a remembered item, **When** the model calls `forget` for that item, **Then** only that item is removed from the current user's summary and the rest of the summary is preserved.
- **Given** tool arguments that include a different `userId`, **When** a memory tool runs, **Then** the supplied id is ignored and only the server-injected turn user's memory is accessed.
- **Given** a password, API key, token, or credential-like string, **When** passed to `remember`, **Then** it is rejected or stripped by the server-side safeguard and never appears in stored memory or in the tool result.
- **Given** a tool handler, **When** its imports are inspected, **Then** it uses `AssistantMemoryService` and does not import repositories, entities, or other modules' internals.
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
| backend/src/modules/assistant/tools/assistant-memory.tools.ts | Created | `remember` and `forget` tool handlers and definitions bound to `AssistantMemoryService` through the server-injected per-turn `AssistantToolContext`; merges/appends newline-delimited memory items, removes matching items (exact then substring), returns small confirmations or structured safe errors, never accepts a model `userId`, never logs or echoes memory content/secrets (How steps 1, 2, 3) |
| backend/test/assistant/tools-memory/jest.config.json | Created | Dedicated Jest configuration for the deterministic assistant memory tools unit suite (How step 4) |
| backend/test/assistant/tools-memory/assistant-memory.tools.spec.ts | Created | Deterministic unit tests using the real `AssistantMemoryService` over an in-memory fake TypeORM repository covering allowlist names/schemas, remember/append/dedupe, forget exact/substring/last-item/no-match, per-user isolation, ignored model-supplied `userId`/`role`, secret stripping, missing/invalid arguments, memory-full bound, and safe service-error mapping (How step 4) |
| backend/test/assistant/tools-memory/assistant-memory-tools.boundaries.spec.ts | Created | Static boundary tests asserting only allowed module imports, use of `AssistantMemoryService`, no repository/entity/TypeORM/logging imports, and no confirm/cancel/execute/approve or non-memory tool names (How step 4) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a turn for user A, When the model calls `remember` with a durable preference, Then the fact is added to user A's memory summary and user B's memory is unchanged | `assistant-memory.tools.spec.ts > adds a durable preference to the current user memory and leaves another user unchanged` (asserts user A stored fact, append preserving earlier item, duplicate not appended, user B untouched, fact not echoed in result) | Pass |
| 2 | Given a remembered item, When the model calls `forget` for that item, Then only that item is removed from the current user's summary and the rest of the summary is preserved | `assistant-memory.tools.spec.ts > forget removes only the matching item, preserves the rest, and reports no match` (exact removal, remaining lines preserved, no-match reports `removed: false` without change, substring removal, last item clears the row) | Pass |
| 3 | Given tool arguments that include a different `userId`, When a memory tool runs, Then the supplied id is ignored and only the server-injected turn user's memory is accessed | `assistant-memory.tools.spec.ts > ignores a model-supplied userId and only uses the server-injected turn user` (both tools with foreign `userId`/`role`; user A and user B memories remain isolated) | Pass |
| 4 | Given a password, API key, token, or credential-like string, When passed to `remember`, Then it is rejected or stripped by the server-side safeguard and never appears in stored memory or in the tool result | `assistant-memory.tools.spec.ts > strips secret-like values before storage and never returns them to the model` (password assignment, `api_key`/OpenCode key, `Authorization: Bearer`, `password is ...`, JWT token, Arabic password phrase; stored row contains `[REDACTED]` and no secret appears in results or reads) | Pass |
| 5 | Given a tool handler, When its imports are inspected, Then it uses `AssistantMemoryService` and does not import repositories, entities, or other modules' internals | `assistant-memory-tools.boundaries.spec.ts > is a thin adapter over AssistantMemoryService with no repository, entity, TypeORM, or other-module imports`; `exposes no confirm, cancel, execute, approve, or non-memory tool operations` | Pass |
| 6 | Given the new tests, backend type check, lint on changed files, and format check, When they run, Then all pass | New tools-memory suite: 2 suites / 9 tests passed; existing assistant agent suite: 3 suites / 12 tests passed; existing assistant opencode suite: 3 suites / 17 tests passed; `yarn typecheck`: passed; ESLint on changed files: passed; Prettier check on changed files: passed; `yarn build`: passed | Pass |

Commands run (from `backend/` unless noted):
- `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assistant/tools-memory/jest.config.json --runInBand` : 2 suites / 9 tests passed.
- `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assistant/agent/jest.config.json --runInBand` : 3 suites / 12 tests passed.
- `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config ./test/assistant/opencode/jest.config.json --runInBand` : 3 suites / 17 tests passed.
- `yarn typecheck` : passed.
- `.\node_modules\.bin\eslint.cmd "src/modules/assistant/tools/assistant-memory.tools.ts" "test/assistant/tools-memory/*.ts"` : passed.
- `.\node_modules\.bin\prettier.cmd --check "src/modules/assistant/tools/assistant-memory.tools.ts" "test/assistant/tools-memory/*.ts" "test/assistant/tools-memory/*.json"` : passed.
- `yarn build` : passed.
- From project root: `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` then `check` : run after recording; see result in README/task check.

### Deviations
- None from the How. Implementation details left open by the approved specs: memory items are stored as newline-delimited plain-text entries (existing summary text is preserved on append and remaining lines on removal); one item is bounded at `ASSISTANT_MEMORY_ITEM_MAX_LENGTH = 500` code points and the combined summary stays under the service's existing `ASSISTANT_MEMORY_SUMMARY_MAX_LENGTH = 2_000` cap; a duplicate `remember` returns `already_remembered` without writing; removing the last item calls `clear(userId)`; secret stripping relies on the existing `AssistantMemoryService.setSummary` sanitizer (tested through the real service over an in-memory repository) and tool results never echo arguments or memory content. Tool definitions use the existing `AssistantToolDefinition`/`AssistantToolContext` contract from `../opencode/assistant-host.adapter` because `tools/tool-context.ts` is planned in [TASK-071](TASK-071-assistant-tool-bridge.md) and does not exist yet.

### Follow-ups
- `remember`/`forget` perform a read-modify-write through `AssistantMemoryService` without a per-user lock or transaction; two simultaneous turns for different conversations of the same user could overwrite each other's memory update. The per-conversation in-flight lock in [TASK-072](TASK-072-assistant-turn-orchestration.md) does not cover cross-conversation concurrency. Consider an atomic append/update or per-user serialization if concurrent chats for one user are supported.
- Like the existing `backend/test/assistant/agent/` and `backend/test/assistant/opencode/` suites, this suite runs through its own Jest config; `package.json` has no assistant test script yet and was outside this task's `Touches`.
