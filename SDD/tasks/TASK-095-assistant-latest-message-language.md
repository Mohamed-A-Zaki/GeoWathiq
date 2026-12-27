# TASK-095: Keep replies in the latest user message language

- **Status:** Done
- **Date:** 2026-12-26
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Fix
- **Depends on:** [TASK-094](TASK-094-assistant-forget-matching.md)
- **Blocked by:** None
- **Sources:** [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md), [TDR-042](../tdrs/TDR-042-assistant-backend-owned-locked-down-agent-groq.md), [ARCH-073](../ARCHITECTURE.md#arch-073)
- **Touches:** backend/src/modules/assistant/groq/groq-client.ts, backend/src/modules/assistant/groq/groq-host.adapter.ts, backend/src/modules/assistant/agent/assistant-agent.instructions.ts, backend/test/assistant/groq/, backend/test/assistant/agent/
- **Thread:** None
- **Issue:** [#202](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/202)

## What

Keep replies in the latest user message language. Reuse the approved direct Groq runtime. No schema, API or new provider changes.

## Why

An English Viewer question about out-of-service assets produced a correct Arabic count instead of an English reply. See the 2026-12-26 live verification in [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md).

## How

Derive a language hint solely from the latest raw message and apply it to every model request including tool continuations. Keep the approved dominant-language rule, static agent policy and streaming contract. Add deterministic regression coverage and run the affected assistant suites, TypeScript, lint and build. Verify live behavior under [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md).

## Acceptance criteria

- **Given** the reported defect, **When** the regression runs, **Then** English and Arabic turns keep the intended language across tool calls and a language switch. History, memory and tool output cannot override it. Existing streaming and agent tests pass.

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
| backend/src/modules/assistant/groq/groq-client.ts | Adjust | Derive an enum-like reply-language hint from the latest raw user message and apply it to every model request, including tool continuations. |
| backend/src/modules/assistant/groq/groq-host.adapter.ts | Adjust | Pass the raw user message separately from server-composed prompt context for language selection and transcript history. |
| backend/src/modules/assistant/agent/assistant-agent.instructions.ts | Adjust | Keep the dominant-language rule and state that tool results, server context, memory and previous turns do not change the reply language. |
| backend/test/assistant/groq/groq-host.adapter.spec.ts | Adjust | Add deterministic Arabic/English language and language-switch regression coverage across tool calls. |

### Verification

| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the reported defect, When the regression runs, Then English and Arabic turns keep the intended language across tool calls and a language switch and history, memory and tool output cannot override it. Existing streaming and agent tests pass. | `groq-host.adapter.spec.ts` language regression, plus backend Jest suites `agent`, `turn-orchestration`, `sse`, `tool-bridge`, `groq`, `tools-read`, `tools-write-proposal`, `tools-memory` and `src/config/env.validation.spec` | Pass. 176 tests in 16 suites passed. |

From `backend`, ran `node --experimental-vm-modules node_modules/jest/bin/jest.js --config test/assistant/groq/jest.config.json --rootDir . --setupFiles ./test/assistant/groq/env.setup.ts --runInBand --testPathPatterns='(test/assistant/(agent|turn-orchestration|sse|tool-bridge|groq|tools-read|tools-write-proposal|tools-memory)/|src/config/env.validation.spec)'`. Also ran `node node_modules/typescript/bin/tsc --noEmit`, ESLint and Prettier on the changed TypeScript files, and `node node_modules/@nestjs/cli/bin/nest.js build` successfully.

### Deviations

None.

### Follow-ups

Confirm live reply-language behavior and the remaining live checks under [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md). Deterministic tests do not establish live model behavior.
