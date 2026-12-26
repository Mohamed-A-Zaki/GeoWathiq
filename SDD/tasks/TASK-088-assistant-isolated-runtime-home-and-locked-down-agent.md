# TASK-088: Run the assistant child from an isolated runtime home with the locked-down agent

- **Status:** Done
- **Date:** 2026-12-25
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-086](TASK-086-assistant-local-runtime-config-and-env.md), [TASK-087](TASK-087-assistant-supervised-local-opencode-runtime.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [ARCH-065](../ARCHITECTURE.md#arch-065), [ARCH-068](../ARCHITECTURE.md#arch-068), [ARCH-069](../ARCHITECTURE.md#arch-069), [answer](../open-questions/ANSWERS-2026-12-25-assistant-local-runtime-tasks.md)
- **Touches:** backend/src/modules/assistant/opencode/runtime-home.ts, backend/src/modules/assistant/opencode/opencode-runtime.provider.ts, backend/src/modules/assistant/opencode/opencode-host.adapter.ts, backend/src/modules/assistant/agent/assistant-agent.definition.ts, backend/src/modules/assistant/assistant.module.ts, backend/test/assistant/opencode/runtime-home.spec.ts, backend/test/assistant/opencode/opencode-host.adapter.spec.ts, backend/test/assistant/opencode/env.setup.ts, backend/test/assistant/agent/assistant-agent.definition.spec.ts, backend/test/assistant/agent/assistant-agent.code-owned.spec.ts
- **Thread:** None
- **Issue:** [#196](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/196)

## What

Start the supervised OpenCode child from a backend-owned isolated runtime home outside the repository with the locked-down `assistant` agent configuration and backend model credentials delivered to it.

**Out of scope:** Parsing `ASSISTANT_OPENCODE_BIN`, `ASSISTANT_RUNTIME_DIR`, or model validity ([TASK-086](TASK-086-assistant-local-runtime-config-and-env.md)); spawning, readiness, restart, or shutdown mechanics ([TASK-087](TASK-087-assistant-supervised-local-opencode-runtime.md)); the tool catalog, loopback bridge, plugin, and per-turn tokens ([TASK-089](TASK-089-assistant-tool-catalog-and-loopback-bridge.md), [TASK-090](TASK-090-assistant-opencode-tools-plugin-and-turn-token.md)); live-model tests ([TASK-091](TASK-091-assistant-live-model-tests-local-serve.md)); editing or reading the user's global OpenCode config, loading host MCP servers or plugins, or using the local OpenCode account.

## Why

[TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [ARCH-068](../ARCHITECTURE.md#arch-068), and [ARCH-069](../ARCHITECTURE.md#arch-069) require the local `opencode serve` child to run from a backend-owned isolated config/data home and an empty workspace outside the repository, with only the code-owned `assistant` agent and its GeoWathiq tools enabled. The native OpenCode server otherwise loads the user's global config, MCP servers, and plugins and exposes built-in coding tools, and [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md) requires the model and API key to come only from backend environment config delivered to the child.

## How

1. Add `backend/src/modules/assistant/opencode/runtime-home.ts` to resolve the assistant runtime home from `AssistantConfig.runtimeDir`: when it is `null`, create a backend-owned temporary directory with `fs.mkdtemp(join(os.tmpdir(), 'geowathiq-assistant-'))`; when set, use that path. Canonicalize the resolved path with `fs.realpath`, and reject with a safe assistant-unavailable error when the home is the repository root, inside the repository root or `backend/`, an ancestor of either, or when any planned subdirectory would escape the home through a symlink; never echo the rejected path or user directories in errors or logs.
2. Create isolated empty subdirectories under the runtime home for everything OpenCode may read or write: `config/`, `data/`, `state/`, `cache/`, `home/`, and `workspace/`. Point the child's OpenCode config/data/state/cache/home locations and its working directory at these directories so the user's global OpenCode config, agents, plugins, MCP servers, and the repository workspace are not loaded; verify the exact 2.6.7 configuration/environment names against the installed executable when implementing.
3. Build the child process environment from a minimal allowlist (`PATH`, Windows system variables such as `SystemRoot` and `ComSpec`, `TEMP`/`TMP`, and the isolated home/OpenCode variables) instead of spreading `process.env`; strip inherited `OPENCODE_*`, `ASSISTANT_*`, database, JWT, cookie, and other backend secrets. Pass the backend-owned model and `ASSISTANT_API_KEY` to the child only through its generated config/isolated environment, never in arguments, and never read or fall back to the local OpenCode account.
4. Write the backend-generated OpenCode configuration into the isolated config directory. It must set `default_agent: 'assistant'` and define the `assistant` agent from `ASSISTANT_AGENT_DEFINITION` and `assistant-agent.allowlist.ts`: description, system instructions, mode `primary`, and deny-by-default permissions (`'*': 'deny'`) that allow only the 14 GeoWathiq read, write-proposal, and memory tools; all built-in shell, file, search, web, MCP, LSP, task/sub-agent, and other host tools stay denied/unavailable. Keep the configuration code-owned and not runtime-editable.
5. Point the child's session workspace at the dedicated empty `workspace/` directory (and never at the repository or backend source), and ensure session creation carries the `assistant` agent and model selection from the validated backend config.
6. Update `opencode-runtime.provider.ts` and `opencode-host.adapter.ts` to prepare the runtime home before spawn, launch the child with the isolated working directory and filtered environment, and pass the generated config path/plugin-safe configuration; never log the child environment, API key, or generated config contents. On failed startup and on idempotent shutdown, clean the backend-created config/data/state/cache/home/workspace contents, and remove a backend-created temporary home entirely; for an explicit `ASSISTANT_RUNTIME_DIR`, clean only the backend-created runtime contents without deleting the configured root itself.
7. Extend `assistant-agent.definition.ts` only as needed to expose a serializable locked-down agent/config shape for the child while keeping `assistant-agent.allowlist.ts` and `ASSISTANT_AGENT_DEFINITION` as the single code-owned source; do not add any confirm/cancel/execute/approve or built-in tool.
8. Add and update deterministic tests: runtime-home resolution creates the isolated subdirectories outside the repository when unset, accepts an explicit safe directory, rejects the repository root, paths inside the repository or `backend/`, ancestor paths, and symlink escapes; environment filtering removes inherited `OPENCODE_*`, `ASSISTANT_*`, database, and JWT secrets; generated config has `default_agent: 'assistant'`, deny-by-default permissions, only the 14 allowlisted tools, no built-in tools, and the backend model/key with no local-account path; the provider passes the isolated working directory/environment to a fake child and keeps the key/model and environment out of arguments and logs; cleanup removes auto-created homes and handles failed startup and repeated shutdown safely. Update the definition/code-owned tests for the serialized config.
9. Run the assistant agent and OpenCode Jest suites, backend type check, ESLint on changed files, Prettier check on changed files, and backend build; record the commands and results when implemented.

## Acceptance criteria

- **Given** no `ASSISTANT_RUNTIME_DIR`, **When** the runtime home is prepared, **Then** a backend-owned temporary directory outside the repository contains config, data, state, cache, home, and workspace subdirectories, all isolated empty locations except the generated config and the child uses only those locations.
- **Given** an explicit `ASSISTANT_RUNTIME_DIR` that is the repository root, inside the repository or `backend/`, an ancestor of either, or contains a symlink escape, **When** the runtime home is prepared, **Then** it is rejected with the safe assistant-unavailable error, no child is spawned, and the path is not echoed in logs or error details.
- **Given** a prepared runtime home, **When** the child environment is built, **Then** it contains only the allowed system variables plus the isolated home/OpenCode settings, and inherited `OPENCODE_*`, `ASSISTANT_*`, database, JWT, and other backend secrets are absent.
- **Given** the generated child configuration, **When** it is inspected, **Then** `default_agent` is `assistant`, the `assistant` agent carries the code-owned instructions, `'*'` is denied by default, only the 14 allowlisted GeoWathiq tools are allowed, every built-in/host tool is denied, and the model/API key come only from validated backend config.
- **Given** a running child, **When** its working directory and workspace are inspected, **Then** they point at the isolated empty assistant workspace outside the repository and not at the repository root or backend source.
- **Given** the child exits or startup fails, **When** cleanup runs, **Then** a backend-created temporary home is removed, an explicit runtime directory keeps its root with backend-created runtime contents cleaned, and repeated shutdown is safe.
- **Given** logs produced during startup, **When** they are inspected, **Then** no API key, child environment, or generated config secret is present.
- **Given** the changed files, **When** the targeted agent and OpenCode Jest suites, backend type check, ESLint, Prettier check, and backend build run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the local OpenCode runtime implementation be split into tasks?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Six tasks `TASK-086` to `TASK-091` as proposed: runtime configuration, supervised runtime, isolated home and locked-down agent, tool catalog and loopback bridge, plugin and per-turn token, and live-model verification (Recommended) | yes | x |
| B | Merge the work into four tasks | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-25 (see [answer record](../open-questions/ANSWERS-2026-12-25-assistant-local-runtime-tasks.md)).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-26
- **Finished:** 2026-12-26
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assistant/opencode/runtime-home.ts | Created | Resolves the backend-owned runtime home (`mkdtemp` under `os.tmpdir()` when `runtimeDir` is unset, canonicalized explicit path otherwise), rejects repository/backend/ancestor overlap and symlink escapes with the fixed safe unavailable error, creates isolated `config/`, `data/`, `state/`, `cache/`, `home/`, `workspace/`, and `tmp/` subdirectories, writes the code-owned generated OpenCode config with backend model/key and lockdown fields, builds the allowlisted child environment, and provides idempotent cleanup for auto-created and explicit homes (How steps 1-4, 6) |
| backend/src/modules/assistant/opencode/opencode-runtime.provider.ts | Modified | Prepares the isolated runtime home before port allocation/spawn, launches the child with the generated config environment and isolated workspace `cwd`, preserves per-child Basic auth env/header, keeps credentials and env out of arguments/logs, and cleans the auto-created or explicit runtime contents on failed start, unexpected exit, and idempotent shutdown (How steps 5-6) |
| backend/src/modules/assistant/agent/assistant-agent.definition.ts | Modified | Exposes frozen, serializable `ASSISTANT_AGENT_PERMISSIONS` (wildcard denials first, then the 14 GeoWathiq `tool.use` allows) and `ASSISTANT_AGENT_CONFIG` (`description`, `system`, `mode: 'primary'`, `permissions`) from the single code-owned definition/allowlist source (How step 7) |
| backend/test/assistant/opencode/runtime-home.spec.ts | Created | Deterministic tests for auto/explicit homes, isolated subdirectories, cleanup/idempotency, repository/backend/ancestor/symlink-escape rejection, missing config errors, generated config lockdown/model/key/14-tool permissions, and filtered child environment secrets removal (How step 8) |
| backend/test/assistant/opencode/opencode-host.adapter.spec.ts | Modified | Added provider assertions for isolated workspace/env/config passed to the child, no key/model/env in args or logs, explicit runtime dir root preservation, failed-spawn and unexpected-exit cleanup, repeated stop safety, and preserved existing supervision tests (How step 8) |
| backend/test/assistant/agent/assistant-agent.definition.spec.ts | Modified | Added frozen serialized config/permission tests verifying wildcard denials, exactly 14 tool allows, no built-in tools, and JSON round-trip (How steps 7-8) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given no `ASSISTANT_RUNTIME_DIR`, When the runtime home is prepared, Then a backend-owned temporary directory outside the repository contains isolated config/data/state/cache/home/workspace subdirectories and the child uses only those locations | `runtime-home.spec.ts > creates an isolated temporary home outside the repository when runtimeDir is unset`; `runtime-home.spec.ts > removes a backend-created temporary home entirely and cleans repeatedly`; `opencode-host.adapter.spec.ts > allocates an ephemeral loopback port and spawns the configured executable with fixed safe arguments`; `opencode-host.adapter.spec.ts > passes only the filtered isolated environment and empty workspace to the child` | Pass |
| 2 | Given an explicit `ASSISTANT_RUNTIME_DIR` that is the repository root, inside the repository or `backend/`, an ancestor, or contains a symlink escape, When the runtime home is prepared, Then it is rejected with the safe assistant-unavailable error, no child is spawned, and the path is not echoed | `runtime-home.spec.ts > rejects the repository root/the backend directory/an ancestor of the repository with the safe unavailable error`; `runtime-home.spec.ts > rejects a path inside the repository/a path inside backend/a path inside the repository root before creating anything`; `runtime-home.spec.ts > rejects a planned subdirectory that escapes through a symlink without touching its target` (also asserts error text contains no repository path) | Pass |
| 3 | Given a prepared runtime home, When the child environment is built, Then it contains only allowed system variables plus isolated home/OpenCode settings and inherited `OPENCODE_*`, `ASSISTANT_*`, database, JWT, and other backend secrets are absent | `runtime-home.spec.ts > builds a filtered child environment without inherited backend or OpenCode secrets`; `opencode-host.adapter.spec.ts > passes only the filtered isolated environment and empty workspace to the child` | Pass |
| 4 | Given the generated child configuration, When inspected, Then `default_agent` is `assistant`, the agent carries code-owned instructions, `'*'` is denied by default, only the 14 allowlisted GeoWathiq tools are allowed, every built-in/host tool is denied, and model/API key come only from validated backend config | `runtime-home.spec.ts > writes the code-owned locked-down assistant config with backend model and key only`; `assistant-agent.definition.spec.ts > exposes a serializable deny-by-default config that allows only the 14 GeoWathiq tools`; `opencode-host.adapter.spec.ts > allocates an ephemeral loopback port and spawns the configured executable with fixed safe arguments` (generated config inspected) | Pass |
| 5 | Given a running child, When its working directory and workspace are inspected, Then they point at the isolated empty assistant workspace outside the repository and not at the repository root or backend source | `runtime-home.spec.ts > creates an isolated temporary home outside the repository when runtimeDir is unset` (workspace empty); `opencode-host.adapter.spec.ts > passes only the filtered isolated environment and empty workspace to the child` (asserts `cwd` and empty workspace); real `assistant-module.integration.spec.ts > starts the real local opencode serve child, confirms readiness, creates a session, and leaves no child behind on shutdown` passed with the generated config | Pass |
| 6 | Given the child exits or startup fails, When cleanup runs, Then an auto-created temporary home is removed, an explicit runtime dir keeps its root with runtime contents cleaned, and repeated shutdown is safe | `runtime-home.spec.ts > accepts an explicit safe directory and cleans only its runtime contents`; `runtime-home.spec.ts > removes a backend-created temporary home entirely and cleans repeatedly`; `opencode-host.adapter.spec.ts > keeps an explicit runtime directory root but cleans its runtime contents on shutdown`; `opencode-host.adapter.spec.ts > cleans the temporary runtime home after a failed spawn and after an unexpected child exit`; existing idempotent shutdown tests still pass | Pass |
| 7 | Given logs produced during startup, When inspected, Then no API key, child env, or generated config secret is present | `opencode-host.adapter.spec.ts` startup/spawn/exit tests capture Nest logs and assert no API key, model, env secret, or runtime path; `opencode-host.adapter.spec.ts > starts one supervised runtime...`; existing adapter log-secrecy tests | Pass |
| 8 | Given the changed files, When the targeted agent and OpenCode Jest suites, backend type check, ESLint, Prettier check, and backend build run, Then all pass | Commands below: agent Jest 3 suites / 13 tests passed; OpenCode Jest 4 suites / 55 tests passed; TypeScript no-emit passed; ESLint passed; Prettier check passed; Nest build passed | Pass |

Commands run (from `backend/` unless noted):
- `node --experimental-vm-modules node_modules/jest/bin/jest.js --config test/assistant/agent/jest.config.json --runInBand` : 3 suites / 13 tests passed.
- `node --experimental-vm-modules node_modules/jest/bin/jest.js --config test/assistant/opencode/jest.config.json --runInBand` : 4 suites / 55 tests passed, including `runtime-home.spec.ts`, updated `opencode-host.adapter.spec.ts`, and the real installed `opencode.exe` integration test.
- `node node_modules/typescript/bin/tsc --noEmit` : passed.
- `node node_modules/eslint/bin/eslint.js src/modules/assistant/opencode/runtime-home.ts src/modules/assistant/opencode/opencode-runtime.provider.ts src/modules/assistant/opencode/opencode-host.adapter.ts src/modules/assistant/agent/assistant-agent.definition.ts src/modules/assistant/assistant.module.ts test/assistant/opencode/runtime-home.spec.ts test/assistant/opencode/opencode-host.adapter.spec.ts test/assistant/agent/assistant-agent.definition.spec.ts` : passed (0 errors, 0 warnings).
- `node node_modules/prettier/bin/prettier.cjs --check src/modules/assistant/opencode/runtime-home.ts src/modules/assistant/opencode/opencode-runtime.provider.ts src/modules/assistant/agent/assistant-agent.definition.ts test/assistant/opencode/runtime-home.spec.ts test/assistant/opencode/opencode-host.adapter.spec.ts test/assistant/agent/assistant-agent.definition.spec.ts` : passed.
- `node node_modules/@nestjs/cli/bin/nest.js build` : passed.
- `git diff --check` : passed (only LF/CRLF warnings from Git).

### Deviations
- The local `opencode serve` permission evaluator applies the last matching rule (defaulting to `ask`), so the generated `assistant` agent uses the verified array form with wildcard denials first and the 14 `tool.use` GeoWathiq allows last instead of a literal `'*': 'deny'` object.
- Session creation keeps the existing adapter input contract (`{ title }`) so `assistant-module.integration.spec.ts` and other callers stay unchanged; the generated config supplies `default_agent: 'assistant'` and the validated top-level `model`, which the real `opencode serve` integration test verifies.
- In addition to the six subdirectories named in the task, the isolated home creates a `tmp/` directory and points `TEMP`/`TMP`/`TMPDIR` at it; `OPENCODE_CONFIG_DIR` points at `config/opencode` while `XDG_CONFIG_HOME` points at `config/`.
- The existing `opencode-host.adapter.ts` and `assistant.module.ts` needed no code changes; the adapter already checks configuration and `createSession` transports explicit session inputs, while provider/config composition was already wired by [TASK-086](TASK-086-assistant-local-runtime-config-and-env.md) and [TASK-087](TASK-087-assistant-supervised-local-opencode-runtime.md).

### Follow-ups
- [TASK-090](TASK-090-assistant-opencode-tools-plugin-and-turn-token.md) must extend the generated config/plugin path with the build-emitted tools plugin while preserving the isolated home and lockdown fields.
- [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) remains blocked on external provider HTTP 429 `provider.free-limit` and a working `ASSISTANT_API_KEY`/quota; no live-model reply was verified in this task.
