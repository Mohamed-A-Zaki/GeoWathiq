# TASK-100: Distinguish SSE names from UI literals in the event test

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Fix
- **Depends on:** [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md)
- **Blocked by:** None
- **Sources:** [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md), [ARCH-054](../ARCHITECTURE.md#arch-054), [ARCH-063](../ARCHITECTURE.md#arch-063)
- **Touches:** frontend/src/features/assistant/api/assistant.event-names.test.ts
- **Thread:** None
- **Issue:** [#207](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/207)

## What

Distinguish SSE names from UI literals in the event test.

**Out of scope:** Changes to public APIs, schema, design tokens or unrelated behavior.

## Why

The [TASK-075](TASK-075-assistant-api-client-and-streaming-hooks.md) event test flags sixteen UI literals including dialog severity and stored message kinds. These do not identify SSE events.

## How

1. Check event dispatch and parsing sites against the existing constants. Include positive and negative fixtures to verify that raw SSE comparisons fail while unrelated UI kinds pass.

## Acceptance criteria

- **Given** the existing assistant contract, **When** the normal path runs, **Then** constant-based dispatch passes.
- **Given** the existing assistant contract, **When** boundary and rejection cases run, **Then** a literal event comparison fails the guard while an unrelated UI error label passes.
- **Given** the existing assistant contract, **When** verification runs, **Then** the assistant Vitest suite passes without changing runtime code.

## Blockers

None

## Open questions

None

## Planning decisions

Project owner, written project chat, 2026-12-27, answered "A" to confirm the full review and refactoring plan including separate Fix tasks. Derived from the listed sources and review evidence.

## Spec changes

None

## Implementation record

- Started and finished: 2026-12-27, written project chat, option A. Result: Done.
- Files: frontend/src/features/assistant/api/assistant.event-names.test.ts (modified). Use the TypeScript parser to inspect transport literals and event comparisons or registrations outside the API. Keep UI kinds, variants and comments distinct.
- Verification: 16 UI matches before. Regression fixtures reject inline dispatch and eventName comparisons and accept constants, comments, variants and stored kinds. All 158 assistant tests across 17 files passed. Frontend typecheck and lint passed. Full frontend: 838 passed, 6 failed (previously 836 passed, 7 failed). Remaining failures in environment, map and user tests also failed before this change.
- Deviations: executed this independent test fix while the backend refactor was blocked. No production changes.
- Follow-ups: resolve unrelated baseline failures separately. The guard checks syntax and does not track arbitrary aliases.
