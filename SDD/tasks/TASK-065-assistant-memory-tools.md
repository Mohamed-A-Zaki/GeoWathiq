# TASK-065: Implement the assistant memory tools

- **Status:** Ready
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
