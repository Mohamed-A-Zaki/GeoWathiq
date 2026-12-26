# TASK-092: Remove the backend API-key requirement from the supervised local OpenCode runtime

- **Status:** Superseded by [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md)
- **Date:** 2026-12-26
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Fix
- **Depends on:** [TASK-086](TASK-086-assistant-local-runtime-config-and-env.md), [TASK-087](TASK-087-assistant-supervised-local-opencode-runtime.md), [TASK-088](TASK-088-assistant-isolated-runtime-home-and-locked-down-agent.md), [TASK-089](TASK-089-assistant-tool-catalog-and-loopback-bridge.md), [TASK-090](TASK-090-assistant-opencode-tools-plugin-and-turn-token.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-035](../tdrs/TDR-035-assistant-tools-loopback-bridge.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md), [ARCH-059](../ARCHITECTURE.md#arch-059), [ARCH-065](../ARCHITECTURE.md#arch-065), [ARCH-068](../ARCHITECTURE.md#arch-068), [ARCH-070](../ARCHITECTURE.md#arch-070), [answer](../open-questions/ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md)
- **Touches:** backend/src/config/configuration.ts, backend/src/config/env.validation.ts, backend/src/config/env.validation.spec.ts, backend/src/modules/assistant/opencode/runtime-home.ts, backend/src/modules/assistant/opencode/opencode-runtime.provider.ts, backend/src/modules/assistant/opencode/opencode-host.adapter.ts, backend/test/assistant/opencode/, backend/.env.example
- **Thread:** None
- **Issue:** [#99](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/99)

## What

Remove the backend `ASSISTANT_API_KEY` requirement and provider/API-key injection from the assistant configuration and supervised local `opencode serve` runtime, so the child resolves model access through OpenCode's built-in default behavior inside its backend-owned isolated runtime home, per [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md) and [ARCH-070](../ARCHITECTURE.md#arch-070).

**Out of scope:** Live-model verification and live test suites ([TASK-091](TASK-091-assistant-live-model-tests-local-serve.md)); changing the model default or adding a fallback/paid model; changing the isolated runtime home layout, child environment allowlist, locked-down `assistant` agent, bridge tokens, plugin, turn orchestration, or SSE/error contract; editing `backend/.env` or any untracked environment file; editing decided specs; user global OpenCode config/account.

## Why

[TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md) supersedes [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md) option B after the owner's written choice on 2026-12-26 ([answer record](../open-questions/ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md)): the live probe with the env `ASSISTANT_API_KEY` path returned HTTP 503 `ASSISTANT_UNAVAILABLE` after HTTP 429 `provider.free-limit`, while the local `opencode` CLI returns `ok` for `opencode/deepseek-v4.1-flash-free` even with an isolated home and no API key. Today the backend still requires `ASSISTANT_API_KEY` (`isAssistantConfigured`, `parseAssistantApiKey`, `prepareAssistantRuntimeHome`, `resolveLaunchConfig`, `createRuntime`, and the `buildConfig` `providers` block), emits the key into the generated config, and deconfigures the assistant when the key is absent. That contradicts [ARCH-070](../ARCHITECTURE.md#arch-070) and blocks [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md).

## How

1. In `backend/src/config/configuration.ts`, remove `apiKey` from `AssistantConfig`; keep `model`, `modelValid`, `opencodeBin`, `runtimeDir`, and `pendingActionTtlMinutes`. Update `isAssistantConfigured` to require only a valid, non-empty model (`modelValid === true` and trimmed `model` non-empty), with a doc comment describing model-only configuration and the unavailable behavior for invalid/blank model.
2. In `backend/src/config/env.validation.ts`, remove `parseAssistantApiKey` and the `ASSISTANT_API_KEY` parsing/assignment; keep `ASSISTANT_MODEL` validation (blank/absent uses `DEFAULT_ASSISTANT_MODEL`, malformed marks `modelValid: false` without throwing or echoing the value), `ASSISTANT_OPENCODE_BIN`, `ASSISTANT_RUNTIME_DIR`, and `ASSISTANT_PENDING_ACTION_TTL_MINUTES` unchanged. An old `ASSISTANT_API_KEY` value left in `.env` must simply be ignored by `parseEnv`/`validateEnv` (not read into config, not rejected, never echoed in errors).
3. In `backend/src/modules/assistant/opencode/runtime-home.ts`, remove `apiKey` from `PrepareAssistantRuntimeHomeOptions`, `buildConfig`, and `prepareAssistantRuntimeHome`; require only a parseable model (throw `AssistantUnavailableError('not_configured')` for missing/malformed model); stop writing the `providers` block entirely so the generated isolated `opencode.json` contains no provider/API-key/settings block. Keep the isolated runtime home, plugin entry, locked-down agent, data/MCP/LSP/websearch/skills/instructions settings, workspace and minimal child environment (allowlist unchanged, still never copies `ASSISTANT_API_KEY`) exactly as they are. Update the doc comment to reference [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md)/[ARCH-070](../ARCHITECTURE.md#arch-070) instead of the superseded env-key rule.
4. In `backend/src/modules/assistant/opencode/opencode-runtime.provider.ts`, simplify `resolveLaunchConfig` to return only the trimmed model (no `apiKey`), keep `AssistantUnavailableError('not_configured')` for an unconfigured/invalid model, and stop passing `apiKey` into `prepareAssistantRuntimeHome`. In `backend/src/modules/assistant/opencode/opencode-host.adapter.ts`, make `createRuntime` require only a non-empty configured model (no `apiKey` check). Do not change runtime supervision, spawn arguments, timeout, error mapping, or logging; no API key appears in logs/errors/args/env/config because the backend no longer holds one.
5. Update `backend/.env.example`: describe the local OpenCode runtime per [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md), document `ASSISTANT_MODEL` (default `opencode/deepseek-v4.1-flash-free`, format, malformed-model unavailable behavior), note that the backend reads no provider API key and sends none to the child (OpenCode resolves model access in the isolated runtime home), and remove the `ASSISTANT_API_KEY` entry and its secret/quota text. Keep the optional `ASSISTANT_OPENCODE_BIN` and `ASSISTANT_RUNTIME_DIR` entries; fix the stale "containment validation is added with the isolated runtime" comment to state the existing containment/outside-repository validation.
6. Update deterministic tests inside `backend/src/config/env.validation.spec.ts` and `backend/test/assistant/opencode/` (and env setup under `backend/test/assistant/opencode/` if needed): remove `apiKey` from expected config objects; assert `parseEnv` succeeds and `isAssistantConfigured` is true with a valid/default model and absent, blank, or non-blank `ASSISTANT_API_KEY` (old key ignored, never present in parsed config); keep malformed/empty model → not configured/unavailable without echoing the model; assert the generated `opencode.json` has no `providers` key and no `API_KEY`/key value and that the child env/config/args/logs contain no `ASSISTANT_API_KEY` value even when the parent process env has one; assert the provider/adapter start with a valid model and no key, refuse a missing/invalid model with `not_configured`, and still map startup/prompt failures and missing plugin/bridge to safe unavailable errors; update existing secret-leak tests to use a dummy `ASSISTANT_API_KEY` in the parent env and assert it never reaches child config/env/args/logs/errors. Do not delete coverage for child environment filtering, plugin resolver, runtime home isolation, or error mapping.
7. Run the config/env and assistant OpenCode Jest suites, the assistant tool-bridge/turn-orchestration/sse/agent suites that touch the shared assistant config or runtime, backend type check, ESLint and Prettier on changed files, and backend build (`nest build`); record honest results in the Implementation record. Do not claim live-model pass/fail (owned by [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md)).

## Acceptance criteria

- **Given** a valid or default `ASSISTANT_MODEL` and an absent, blank, or non-blank `ASSISTANT_API_KEY` in the environment, **When** configuration is parsed, **Then** `parseEnv` and `validateEnv` succeed, the parsed assistant config has no API-key field, `isAssistantConfigured` is true, and the old `ASSISTANT_API_KEY` value is ignored and never echoed in errors.
- **Given** an explicit malformed or empty `ASSISTANT_MODEL`, **When** configuration is parsed, **Then** parsing does not throw, `modelValid` is false (or the trimmed model is empty), `isAssistantConfigured` is false, and assistant start refuses with `not_configured` without echoing the value.
- **Given** the backend prepares the isolated runtime home with a valid model and a parent environment containing a dummy `ASSISTANT_API_KEY`, **When** the generated `opencode.json` and child env/args are inspected, **Then** the config has no `providers`/API-key block, no key value appears in the config, child env, args, logs, or errors, and the plugin entry, locked-down agent, isolated directories, and minimal child environment remain intact.
- **Given** the runtime provider and host adapter start with a valid model and no API key, **When** they resolve the launch config and create a runtime, **Then** they do not require or read any API key, still fail safely with `not_configured` for an invalid/unconfigured model and with unavailable errors for missing plugin/bridge, spawn failure, startup timeout, or prompt failure, and leave no key- or path-leaking message.
- **Given** `backend/.env.example`, **When** read, **Then** it documents `ASSISTANT_MODEL`, optional `ASSISTANT_OPENCODE_BIN` and `ASSISTANT_RUNTIME_DIR`, and that the backend reads and sends no provider API key; an `ASSISTANT_API_KEY` entry is absent.
- **Given** the changed files, **When** the config/env and assistant Jest suites, backend type check, ESLint, Prettier check, and `nest build` run, **Then** all pass and the Implementation record lists the commands and results.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should the credential/model-access change be planned as one Fix task removing the backend API-key path before re-running live verification?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | One Fix task (`TASK-092`) removes the backend `ASSISTANT_API_KEY` requirement/injection and generated `providers` block, updates config/runtime/tests/`.env.example`; then [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) is re-planned to drop the key prerequisite and run live verification (Recommended) | ✅ | ✅ |
| B | Fold the config/runtime change into [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-26 in the structured choice prompt recorded in [the answer record](../open-questions/ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md) (Q1 option A).

## Spec changes

- 2026-12-26 supersession: the technical owner's written choice answers recorded in [ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md](../open-questions/ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md) (Q1 option A, Q2 option C, Q3 option A) approved [TDR-040](../tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md) to [TDR-043](../tdrs/TDR-043-assistant-live-model-testing-groq-direct.md), superseding [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md)/[TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md), and approved [ARCH-071](../ARCHITECTURE.md#arch-071) to [ARCH-076](../ARCHITECTURE.md#arch-076). The local OpenCode model-access removal this task planned is obsolete because [TASK-093](TASK-093-assistant-direct-groq-runtime-swap.md) replaces the OpenCode runtime with direct Groq Cloud calls; this task is `Superseded by TASK-093`.
- Planned 2026-12-26: the owning decision was the approved [TDR-039](../tdrs/TDR-039-assistant-local-opencode-model-access.md) (superseding [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md)) and [ARCH-070](../ARCHITECTURE.md#arch-070) (superseding [ARCH-069](../ARCHITECTURE.md#arch-069)), recorded before planning in [the answer record](../open-questions/ANSWERS-2026-12-26-assistant-local-opencode-credential-source.md).
