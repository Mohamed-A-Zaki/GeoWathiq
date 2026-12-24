# TASK-071: Bind the GeoWathiq tools to the OpenCode host with per-turn server context

- **Status:** Done
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-062](TASK-062-assistant-opencode-host-adapter.md), [TASK-063](TASK-063-assistant-locked-down-agent-definition.md), [TASK-065](TASK-065-assistant-memory-tools.md), [TASK-069](TASK-069-assistant-read-tools.md), [TASK-070](TASK-070-assistant-write-proposal-tools.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md), [ARCH-047](../ARCHITECTURE.md#arch-047), [ARCH-048](../ARCHITECTURE.md#arch-048), [ARCH-049](../ARCHITECTURE.md#arch-049), [ARCH-050](../ARCHITECTURE.md#arch-050)
- **Touches:** backend/src/modules/assistant/tools/assistant-tool-bridge.ts, backend/src/modules/assistant/tools/tool-context.ts, backend/test/assistant/tool-bridge/
- **Thread:** None
- **Issue:** [#179](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/179)

## What

Create the bridge that binds only the allowlisted GeoWathiq tools (read, write-proposal, and memory) to the embedded OpenCode host adapter, injects per-turn server context into every tool call, and blocks any non-allowlisted or confirm/cancel/execute tool from ever reaching the host.

**Out of scope:** Tool handler implementations ([TASK-065](TASK-065-assistant-memory-tools.md), [TASK-069](TASK-069-assistant-read-tools.md), [TASK-070](TASK-070-assistant-write-proposal-tools.md)); the agent instructions and definition ([TASK-063](TASK-063-assistant-locked-down-agent-definition.md)); turn orchestration, persistence, and SSE ([TASK-072](TASK-072-assistant-turn-orchestration.md), [TASK-073](TASK-073-assistant-sse-messages-endpoint.md)); enabling any OpenCode built-in tool; exposing raw user credentials, session cookies, or secrets to the model.

## Why

[TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md) requires in-process tool handlers with server-supplied user context so authorization is enforced outside the model, and [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md) requires a locked-down agent with built-in tools disabled and only the GeoWathiq allowlist. [ARCH-047](../ARCHITECTURE.md#arch-047) and [ARCH-050](../ARCHITECTURE.md#arch-050) place the bridge under `modules/assistant/tools/` and make the allowlist the enforcement point.

## How

1. Create `backend/src/modules/assistant/tools/tool-context.ts` defining the per-turn context passed to handlers: the server-derived `userId`, `role`, and `conversationId` (and any turn identifier needed later), created only from the authenticated session and turn orchestration, never from model arguments or the OpenCode session metadata.
2. Create `backend/src/modules/assistant/tools/assistant-tool-bridge.ts` that builds the host tool registrations exclusively from the [TASK-063](TASK-063-assistant-locked-down-agent-definition.md) allowlist and the tool handler maps from [TASK-065](TASK-065-assistant-memory-tools.md), [TASK-069](TASK-069-assistant-read-tools.md), and [TASK-070](TASK-070-assistant-write-proposal-tools.md); fail fast at startup if the handler map and allowlist differ in any name, if a handler is missing, or if any definition exposes confirm/cancel/execute/approve or built-in tools.
3. Wrap each handler so the per-turn context is bound by the bridge (closure/AsyncLocalStorage or equivalent) at turn start and is the only source of `userId`, `role`, and `conversationId`; validate each incoming tool call name against the allowlist before dispatch and return a safe error for unknown names. Ensure the context is per request/turn and never shared across concurrent turns or users.
4. Ensure the adapter receives the tool set together with the locked-down agent configuration (built-in tools disabled, approval/confirmation prompts never auto-approved) and that the host/session cannot register extra tools from plugins or user/global config; document in code comments which layer enforces each rule.
5. Add deterministic tests under `backend/test/assistant/tool-bridge/` with a fake host adapter verifying: only allowlisted tools are registered; mismatch/missing handler fails fast; a non-allowlisted name such as `bash`, `read`, `confirm_pending_action`, or `cancel_pending_action` is rejected before reaching a handler or the host; handlers receive the server-injected context from the current turn; two interleaved turns for different users never see each other's context; model arguments cannot override `userId`/`role`/`conversationId`; tool errors are returned in a safe shape without secrets; built-in tools stay disabled after bridge registration.
6. Run the new tests, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** the tool bridge initializes, **When** it registers tools on the host, **Then** exactly the allowlisted GeoWathiq read, write-proposal, and memory tools are registered, every built-in tool remains disabled, and no confirm/cancel/execute/approve tool exists.
- **Given** a handler map that is missing an allowlisted name or contains an extra/non-allowlisted name, **When** the bridge initializes, **Then** it fails fast with a clear error and registers nothing.
- **Given** a model call to a non-allowlisted tool name, **When** the bridge receives it, **Then** it is rejected before any handler or host tool runs.
- **Given** a turn for user A, **When** any tool runs, **Then** it receives user A's server-injected `userId`, `role`, and conversation id, and model-supplied values cannot change them.
- **Given** two concurrent or interleaved turns for different users, **When** their tools run, **Then** each handler sees only its own turn context and no user's context leaks to another turn.
- **Given** a tool handler throws or returns an error, **When** the bridge forwards it to the host, **Then** the error is a safe message with no secrets, stack traces, SQL, or other users' data.
- **Given** the new deterministic tests, backend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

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
| backend/src/modules/assistant/tools/tool-context.ts | Created | Server-derived per-turn tool context: validates and freezes `userId`/`role`/`conversationId`/generated or supplied `turnId`, copies only allowlisted identity fields, rejects malformed sources, and exposes an AsyncLocalStorage scope plus explicit context helpers (How step 1) |
| backend/src/modules/assistant/tools/assistant-tool-bridge.ts | Created | Allowlist-only tool bridge: validates handler maps/definitions against `ASSISTANT_TOOL_ALLOWLIST` and fails fast before registering anything on missing/extra/duplicate/forbidden/built-in tools, wraps each handler with the closed-over per-turn context inside an AsyncLocalStorage scope, strips model identity overrides, validates every call name before dispatch, maps thrown/returned errors to a fixed safe shape, and exposes the locked-down agent/session/prompt inputs (How steps 2–4) |
| backend/test/assistant/tool-bridge/jest.config.json | Created | Dedicated Jest configuration for the deterministic tool-bridge suite (How step 5) |
| backend/test/assistant/tool-bridge/assistant-tool-bridge.spec.ts | Created | Deterministic fake-host tests for exact allowlist registration and disabled built-ins, fail-fast mismatches with nothing registered, rejected forbidden/built-in names, server-injected context immune to model/host overrides, interleaved per-user turn isolation, safe error sanitization, real tool-handler integration, context validation, and static layer-boundary checks (How steps 5–6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the tool bridge initializes, When it registers tools on the host, Then exactly the allowlisted GeoWathiq read, write-proposal, and memory tools are registered, every built-in tool remains disabled, and no confirm/cancel/execute/approve tool exists | `assistant-tool-bridge.spec.ts > registers exactly the allowlisted GeoWathiq tools and keeps built-in tools disabled`; `builds the bridge from the real tool handler maps of TASK-065, TASK-069, and TASK-070` | Pass |
| 2 | Given a handler map that is missing an allowlisted name or contains an extra/non-allowlisted name, When the bridge initializes, Then it fails fast with a clear error and registers nothing | `assistant-tool-bridge.spec.ts > fails fast when a handler is missing or an extra/non-allowlisted handler or definition exists, and registers nothing`; `fails fast when definition metadata or handler functions are incomplete` | Pass |
| 3 | Given a model call to a non-allowlisted tool name, When the bridge receives it, Then it is rejected before any handler or host tool runs | `assistant-tool-bridge.spec.ts > rejects every non-allowlisted tool name before any handler or host tool runs` (`bash`, `read`, `confirm_pending_action`, `cancel_pending_action`, and other forbidden names) | Pass |
| 4 | Given a turn for user A, When any tool runs, Then it receives user A's server-injected `userId`, `role`, and conversation id, and model-supplied values cannot change them | `assistant-tool-bridge.spec.ts > injects the server-derived context for the turn and ignores model/context overrides` | Pass |
| 5 | Given two concurrent or interleaved turns for different users, When their tools run, Then each handler sees only its own turn context and no user's context leaks to another turn | `assistant-tool-bridge.spec.ts > keeps interleaved turns for different users isolated with no context leak` | Pass |
| 6 | Given a tool handler throws or returns an error, When the bridge forwards it to the host, Then the error is a safe message with no secrets, stack traces, SQL, or other users' data | `assistant-tool-bridge.spec.ts > returns thrown and returned tool errors in a safe shape without secrets, SQL, stacks, or other data` | Pass |
| 7 | Given the new deterministic tests, backend type check, lint on changed files, and format check, When they run, Then all pass | Jest tool-bridge suite: 1 suite / 10 tests passed; backend `tsc --noEmit`: passed; ESLint on changed files: passed; Prettier check: passed; `yarn build`: passed | Pass |

Commands run: `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config test/assistant/tool-bridge/jest.config.json --runInBand` : 1 suite / 10 tests passed; related assistant suites (`agent`, `tools-memory`, `tools-read`, `tools-write-proposal`, `opencode`) : all passed except the pre-existing `assistant-boundaries.spec.ts` failure noted in Follow-ups; `yarn typecheck` (`tsc --noEmit`) : passed; `.\node_modules\.bin\eslint.cmd src/modules/assistant/tools/assistant-tool-bridge.ts src/modules/assistant/tools/tool-context.ts test/assistant/tool-bridge/assistant-tool-bridge.spec.ts` : passed; `.\node_modules\.bin\prettier.cmd --write ...` then `yarn format:check` : passed; `yarn build` : passed.

### Deviations
- None.

### Follow-ups
- `backend/test/assistant/opencode/assistant-boundaries.spec.ts` fails on the uncommitted `backend/src/modules/assistant/assistant.module.ts` change importing `AssetsModule`/`CategoriesModule`; this is outside [TASK-071](TASK-071-assistant-tool-bridge.md)'s Touches and predates this task. The boundary test or module needs alignment in a later task.
- The bridge exports `createAssistantToolBridgeForServices` for wiring; registering the bridge as a provider in `assistant.module.ts` (and passing the tool set to the embedded SDK) belongs to [TASK-072](TASK-072-assistant-turn-orchestration.md).
