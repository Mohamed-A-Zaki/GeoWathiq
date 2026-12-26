# TASK-086: Add local OpenCode runtime configuration and environment documentation

- **Status:** Done
- **Date:** 2026-12-25
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), [ARCH-065](../ARCHITECTURE.md#arch-065), [ARCH-068](../ARCHITECTURE.md#arch-068), [ARCH-069](../ARCHITECTURE.md#arch-069), [answer](../open-questions/ANSWERS-2026-12-25-assistant-local-runtime-tasks.md)
- **Touches:** backend/src/config/configuration.ts, backend/src/config/env.validation.ts, backend/src/config/env.validation.spec.ts, backend/.env.example, backend/.env, docs/operations/local-trial-runbook.md
- **Thread:** None
- **Issue:** [#194](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/194)

## What

Extend the validated assistant configuration and environment documentation for the supervised local OpenCode runtime so the executable, runtime directory, model validity, credential presence, and pending-action TTL are resolved from backend environment configuration.

**Out of scope:** Spawning or supervising `opencode serve` ([TASK-087](TASK-087-assistant-supervised-local-opencode-runtime.md)); creating isolated runtime directories or the locked-down agent configuration ([TASK-088](TASK-088-assistant-isolated-runtime-home-and-locked-down-agent.md)); tool catalog, bridge, plugin, or per-turn tokens ([TASK-089](TASK-089-assistant-tool-catalog-and-loopback-bridge.md), [TASK-090](TASK-090-assistant-opencode-tools-plugin-and-turn-token.md)); live-model verification ([TASK-091](TASK-091-assistant-live-model-tests-local-serve.md)); reading local OpenCode account config; adding, printing, or committing any real secret.

## Why

[TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md) and [ARCH-065](../ARCHITECTURE.md#arch-065) move the assistant to a backend-spawned local `opencode serve` executable, while [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md), [TDR-037](../tdrs/TDR-037-assistant-locked-down-agent-local-serve.md), and [ARCH-069](../ARCHITECTURE.md#arch-069) keep the model and credentials in validated backend environment configuration with no local-account fallback. [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) requires missing or malformed configuration to produce the assistant-unavailable behavior without stopping the backend, and the current `backend/.env` model value without the `opencode/` provider prefix is a recorded configuration error to correct during implementation.

## How

1. Extend `AssistantConfig` in `backend/src/config/configuration.ts` with `opencodeBin: string`, `runtimeDir: string | null`, and `modelValid: boolean`; keep `model`, `apiKey`, and `pendingActionTtlMinutes`. Set `DEFAULT_ASSISTANT_OPENCODE_BIN = 'opencode'`.
2. In `backend/src/config/env.validation.ts`, parse optional `ASSISTANT_OPENCODE_BIN` (trim; blank or absent uses `opencode`) and optional `ASSISTANT_RUNTIME_DIR` (trim; blank or absent becomes `null`; otherwise keep the explicit path string for later containment validation in [TASK-088](TASK-088-assistant-isolated-runtime-home-and-locked-down-agent.md)). Validate only safe non-empty string shape here (reject control characters without echoing the value); do not require the binary or directory to exist at config-parse time.
3. Validate `ASSISTANT_MODEL` without crashing the backend: blank or absent keeps `DEFAULT_ASSISTANT_MODEL` (`opencode/deepseek-v4.1-flash-free`) and `modelValid: true`; an explicit value in `<provider>/<model>` form (with optional `#variant`, non-empty parts, no whitespace) keeps the trimmed model and `modelValid: true`; an explicit malformed value is preserved for diagnostics-free lookup but sets `modelValid: false` and does not throw. Never print the model value in validation errors.
4. Update `isAssistantConfigured` to require a non-empty `apiKey`, `modelValid === true`, and non-empty model. Leaving `ASSISTANT_API_KEY` absent or blank remains valid configuration with the assistant unconfigured. Invalid `ASSISTANT_PENDING_ACTION_TTL_MINUTES` continues to throw the existing validation error naming only the variable.
5. Update `backend/src/config/env.validation.spec.ts` to cover the minimal defaults, explicit bin/runtime dir, blank/absent optional values, valid custom model, malformed explicit model producing `modelValid: false` and `isAssistantConfigured(...) === false` without throwing, absent/blank key, invalid TTL still throwing, and error messages never containing the model, key, or path values.
6. Update `backend/.env.example` comments and values for `ASSISTANT_MODEL` (prefixed default), `ASSISTANT_API_KEY` (blank secret placeholder), optional `ASSISTANT_OPENCODE_BIN`, optional `ASSISTANT_RUNTIME_DIR`, and `ASSISTANT_PENDING_ACTION_TTL_MINUTES`; keep the MCP/local-account limitation notes aligned with [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md).
7. Update `docs/operations/local-trial-runbook.md` in the assistant environment section to document all five variables, defaults, optionality, the prefixed model form, the secret handling rule, the external 429 quota risk, and that `opencode` must be installed or `ASSISTANT_OPENCODE_BIN` must point to a compatible 2.6.x executable.
8. Correct the untracked local `backend/.env` `ASSISTANT_MODEL` value to `opencode/deepseek-v4.1-flash-free` without printing or copying the file's secret values or any other line; leave `ASSISTANT_API_KEY` and unrelated local values untouched and do not stage or commit `backend/.env`.
9. Run the config tests, backend type check, lint on changed files, and Prettier format check; record the results when the task is implemented.

## Acceptance criteria

- **Given** required database/JWT environment variables and no `ASSISTANT_*` variables, **When** `parseEnv` runs, **Then** it returns `opencodeBin: 'opencode'`, `runtimeDir: null`, `model: 'opencode/deepseek-v4.1-flash-free'`, `modelValid: true`, `apiKey: null`, and `pendingActionTtlMinutes: 30` without throwing.
- **Given** `ASSISTANT_OPENCODE_BIN` and `ASSISTANT_RUNTIME_DIR` are set, **When** `parseEnv` runs, **Then** both are trimmed and returned, and blank values for either fall back to `'opencode'` and `null` respectively.
- **Given** an explicit malformed `ASSISTANT_MODEL` with a non-empty `ASSISTANT_API_KEY`, **When** `parseEnv` runs, **Then** it does not throw, `modelValid` is `false`, `isAssistantConfigured` returns `false`, and no error or log contains the model value.
- **Given** an explicit valid `<provider>/<model>` or `<provider>/<model>#<variant>` model and a non-empty key, **When** `parseEnv` runs, **Then** `modelValid` and `isAssistantConfigured` are true and the trimmed model is returned.
- **Given** an invalid `ASSISTANT_PENDING_ACTION_TTL_MINUTES`, **When** `parseEnv` runs, **Then** it throws a validation error naming only the variable.
- **Given** `backend/.env.example`, the runbook, and the untracked local `backend/.env`, **When** the implementation is inspected, **Then** the prefixed default model is documented, the local untracked model value is corrected without exposing the API key or other secrets, and no real secret is added to a tracked file.
- **Given** the changed config files, **When** the config unit tests, backend type check, lint on changed files, and format check run, **Then** all pass.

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

**Q2:** Where should the backend find the `opencode` executable and the assistant runtime directory?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Optional `ASSISTANT_OPENCODE_BIN` (default `opencode` from `PATH`) and optional `ASSISTANT_RUNTIME_DIR` (unset means a backend-created isolated temporary directory per run) (Recommended) | yes | x |
| B | Require environment variables for both paths | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-25 (see [answer record](../open-questions/ANSWERS-2026-12-25-assistant-local-runtime-tasks.md)).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-25
- **Finished:** 2026-12-25
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/config/configuration.ts | Modified | Added `DEFAULT_ASSISTANT_OPENCODE_BIN`, extended `AssistantConfig` with `modelValid`, `opencodeBin`, and `runtimeDir`, and made `isAssistantConfigured` require a non-empty key, `modelValid === true`, and a non-empty model (How steps 1 and 4) |
| backend/src/config/env.validation.ts | Modified | Added optional bin/runtime-directory parsing with trimmed defaults, blank fallbacks, and control-character rejection without echoing values; added non-throwing model-shape validation with `modelValid`; preserved existing TTL validation (How steps 2-4) |
| backend/src/config/env.validation.spec.ts | Modified | Added coverage for defaults, explicit/blank runtime paths, control-character rejection, valid custom models and variants, malformed explicit models with a key, blank/absent keys, invalid TTL errors, and non-echoing error messages (How step 5) |
| backend/.env.example | Modified | Documented the local supervised runtime variables, prefixed default model, blank secret placeholder, optional `ASSISTANT_OPENCODE_BIN`/`ASSISTANT_RUNTIME_DIR`, no local-account fallback, and 429 quota risk (How step 6) |
| backend/.env | Modified (untracked, ignored) | Corrected only the `ASSISTANT_MODEL` value to `opencode/deepseek-v4.1-flash-free`; all other lines, including `ASSISTANT_API_KEY`, were left untouched and no values were printed (How step 8) |
| docs/operations/local-trial-runbook.md | Modified | Documented all five assistant environment variables, defaults, optionality, model form, secret handling, quota 429 risk, compatible 2.6.x executable requirement, and local-server live test behavior (How step 7) |
| backend/test/assistant/opencode/opencode-host.adapter.spec.ts | Modified (deviation approved by user) | Added the three new required `AssistantConfig` fields to the existing `BASE_CONFIG` fixture so the fixture compiles and its `isConfigured()` expectation remains accurate (How step 1 compatibility) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given required database/JWT variables and no `ASSISTANT_*` variables, When `parseEnv` runs, Then it returns bin `opencode`, runtime dir `null`, default model, `modelValid: true`, `apiKey: null`, TTL `30` without throwing | `env.validation.spec.ts > parseEnv > parses the minimal required environment with approved defaults` and `assistant configuration > uses the approved defaults and reports not configured without a key` | Pass |
| 2 | Given explicit `ASSISTANT_OPENCODE_BIN`/`ASSISTANT_RUNTIME_DIR`, When `parseEnv` runs, Then both are trimmed and returned, and blank values fall back to `opencode` and `null` | `env.validation.spec.ts > assistant configuration > trims explicit runtime paths and falls back for blank optional values` (plus explicit-values parse test) | Pass |
| 3 | Given an explicit malformed `ASSISTANT_MODEL` with a non-empty key, When `parseEnv` runs, Then it does not throw, `modelValid` is `false`, `isAssistantConfigured` is `false`, and no error/log contains the model value | `env.validation.spec.ts > assistant configuration > marks an explicit malformed model ... invalid without throwing` (8 malformed forms, no console output) and `never exposes the model, key, or runtime path values in validation errors` | Pass |
| 4 | Given an explicit valid `<provider>/<model>` or `<provider>/<model>#<variant>` and a non-empty key, When `parseEnv` runs, Then `modelValid` and `isAssistantConfigured` are true and the trimmed model is returned | `env.validation.spec.ts > assistant configuration > accepts a valid custom model ... and reports configured with a key`; `parseEnv > parses explicit values for every backend variable` | Pass |
| 5 | Given an invalid `ASSISTANT_PENDING_ACTION_TTL_MINUTES`, When `parseEnv` runs, Then it throws a validation error naming only the variable | `env.validation.spec.ts > assistant configuration > rejects ASSISTANT_PENDING_ACTION_TTL_MINUTES=...` and non-echoing error assertion | Pass |
| 6 | Given `.env.example`, the runbook, and untracked `backend/.env`, When inspected, Then prefixed default model is documented, local untracked model is corrected without exposing secrets, and no real secret is added to tracked files | File review of `.env.example` and runbook; targeted line-equality check for `ASSISTANT_MODEL` (1 line, correct value, value not printed); `git ls-files backend/.env` empty and `backend/.env` ignored/absent from `git status`; `.env.example` API key remains blank | Pass |
| 7 | Given the changed config files, When config unit tests, backend type check, lint on changed files, and format check run, Then all pass | Jest config suite: 49/49 passed; `yarn typecheck`: passed; ESLint on changed TS files: passed; Prettier check: passed | Pass |

Commands run (from `backend/` unless noted):
- `yarn test src/config/env.validation.spec.ts --runInBand` : 1 suite / 49 tests passed.
- `yarn typecheck` : passed.
- `yarn eslint src/config/configuration.ts src/config/env.validation.ts src/config/env.validation.spec.ts test/assistant/opencode/opencode-host.adapter.spec.ts` : passed.
- `yarn prettier --check src/config/configuration.ts src/config/env.validation.ts src/config/env.validation.spec.ts test/assistant/opencode/opencode-host.adapter.spec.ts` : passed.
- `yarn test --config ./test/assistant/opencode/jest.config.json --runInBand` : 2 suites / 20 tests passed; 1 unrelated pre-existing failure in `assistant-boundaries.spec.ts` (assistant module imports `modules/assets/assets-search.service` outside the allowed boundary pattern; no config or documentation file involved).
- Targeted `.env` check (from repo root) : `ASSISTANT_MODEL` present on one line with the expected prefixed default value; `backend/.env` is ignored and untracked.
- `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `links` : completed; `links` reported 0 errors, 0 warnings. `check` reported 0 errors, 105 warnings (no errors or TASK-086 warnings); `index` was regenerated.

### Deviations
- The user approved a minimal fixture-only update to `backend/test/assistant/opencode/opencode-host.adapter.spec.ts` (option A, "Update fixture minimally"): adding `modelValid: true`, `opencodeBin: 'opencode'`, and `runtimeDir: null` to `BASE_CONFIG`, because the new required `AssistantConfig` fields broke typecheck and the existing `isConfigured()` assertion in that test file, which is outside TASK-086's original Touches (listed under [TASK-087](TASK-087-assistant-supervised-local-opencode-runtime.md)).

### Follow-ups
- `backend/test/assistant/opencode/assistant-boundaries.spec.ts` fails on a pre-existing boundary violation (`modules/assets/assets-search.service` imported from an assistant file); not caused by TASK-086 and not fixed here. [TASK-087](TASK-087-assistant-supervised-local-opencode-runtime.md)/[TASK-089](TASK-089-assistant-tool-catalog-and-loopback-bridge.md) touch assistant module wiring and boundary tests.
- `TASK-087` is now unblocked on `TASK-086` for the sequential local runtime implementation; `TASK-091` remains blocked on external provider HTTP 429 `provider.free-limit` and a working `ASSISTANT_API_KEY`/quota.
