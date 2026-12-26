# TASK-094: Remove the requested shared memory item

- **Status:** Done
- **Date:** 2026-12-26
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Fix
- **Depends on:** [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md)
- **Blocked by:** None
- **Sources:** [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [TDR-030](../tdrs/TDR-030-assistant-shared-memory-summary.md), [TDR-041](../tdrs/TDR-041-assistant-in-process-function-calling-tools.md), [TDR-042](../tdrs/TDR-042-assistant-backend-owned-locked-down-agent-groq.md), [ARCH-073](../ARCHITECTURE.md#arch-073)
- **Touches:** backend/src/modules/assistant/agent/assistant-agent.instructions.ts, backend/src/modules/assistant/tools/assistant-tool-catalog.ts, backend/src/modules/assistant/tools/assistant-memory.tools.ts, backend/test/assistant/tools-memory/, backend/test/assistant/agent/
- **Thread:** None
- **Issue:** [#201](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/201)

## What

Remove the requested shared memory item. Reuse the approved direct Groq runtime. No schema, API or new provider changes.

## Why

The live nickname persisted after an explicit request to forget it. Dispatch was not observed. The stored wording included an extra copula. See the 2026-12-26 live verification in [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md).

## How

Adjust agent and tool guidance to pass the exact saved line and require a successful removal. Reuse scoped handlers and allow a unique whole-fact match for the observed English wording difference after existing matching fails. Preserve unrelated facts and ownership. Add deterministic regression coverage and run the affected assistant suites, TypeScript, lint and build. Verify live behavior under [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md).

## Acceptance criteria

- **Given** the reported defect, **When** the regression runs, **Then** The nickname is removed despite the omitted copula. A non-match or ambiguous reformulation deletes nothing. Existing isolation and prompt tests pass.

## Blockers

None

## Open questions

None

## Planning decisions

Technical owner, 2026-12-26, written project chat, translated from Arabic: Yes, start planning and implementing both fixes and continue the tests. Existing approved behavior applies.

## Spec changes

None

## Implementation record

- **Started:** 2026-12-26
- **Finished:** 2026-12-26
- **Result:** Done

### Files

| Path | Change | Purpose |
|---|---|---|
| src/modules/assistant/agent/assistant-agent.instructions.ts, src/modules/assistant/tools/assistant-memory.tools.ts, src/modules/assistant/tools/assistant-tool-catalog.ts, test/assistant/tools-memory/assistant-memory.tools.spec.ts, test/assistant/agent/assistant-agent.definition.spec.ts | Adjust | Guide exact forget calls and handle unique complete facts without the linking verb. |

### Verification

| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Regression and existing assistant contracts | Backend Jest suites tools-memory, agent, tool-bridge, turn-orchestration, groq | 74 passed in 3.95 s |

From backend, ran node --experimental-vm-modules node_modules/jest/bin/jest.js --config test/assistant/groq/jest.config.json --rootDir . --setupFiles ./test/assistant/groq/env.setup.ts --runInBand --testPathPatterns='test/assistant/(tools-memory|agent|tool-bridge|turn-orchestration|groq)/'. Also ran Prettier --write, ESLint on the changed files, tsc --noEmit and nest build successfully.

### Deviations

None.

### Follow-ups

Run live verification under [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md). Deterministic checks do not establish live model behavior.
