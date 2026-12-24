# TASK-061: Add validated assistant configuration and environment documentation

- **Status:** Done
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-059](../ARCHITECTURE.md#arch-059)
- **Touches:** backend/src/config/configuration.ts, backend/src/config/env.validation.ts, backend/test/config/, backend/.env.example, docs/operations/
- **Thread:** None
- **Issue:** [#169](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/169)

## What

Add the validated `ASSISTANT_*` backend configuration and document the assistant environment variables and their local setup in `backend/.env.example` and the operations runbook.

**Out of scope:** Creating the OpenCode host ([TASK-062](TASK-062-assistant-opencode-host-adapter.md)); wiring the key into the SDK adapter ([TASK-062](TASK-062-assistant-opencode-host-adapter.md)); adding secrets to the repository, frontend, or `.env` files; implementing assistant endpoints or UI.

## Why

[TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md) requires the model/provider and credentials to come from backend environment configuration with a free configurable default and no silent fallback, and [ARCH-059](../ARCHITECTURE.md#arch-059) requires all assistant settings to be read only through `backend/src/config/` with missing configuration producing the unavailable error instead of crashing the backend. Planning answers Q3 and Q8 fixed the exact variable names and the adapter mapping so local setup, tests, and the SDK adapter agree.

## How

1. Extend `backend/src/config/env.validation.ts` and `backend/src/config/configuration.ts` following the existing validation conventions with three assistant settings: `ASSISTANT_MODEL` (string, default `opencode/deepseek-v4.1-flash-free`), `ASSISTANT_API_KEY` (optional secret string; never logged, returned to the frontend, or given a default), and `ASSISTANT_PENDING_ACTION_TTL_MINUTES` (positive integer, default `30`, validated with a clear startup error for non-positive or non-numeric values). Expose a single typed assistant configuration object and an explicit "assistant configured" check based on the presence of `ASSISTANT_API_KEY` and a non-empty model; an empty model falls back to the default.
2. Keep the existing backend startup behavior when the assistant variables are missing or invalid: the rest of the backend must not fail to start solely because `ASSISTANT_API_KEY` is unset, while invalid explicitly supplied values (for example `ASSISTANT_PENDING_ACTION_TTL_MINUTES=0`) fail validation like other invalid configuration; no code outside `backend/src/config/` reads `process.env.ASSISTANT_*` or `process.env.OPENCODE_API_KEY`.
3. Add unit tests in `backend/test/config/` (or the existing config test location) covering defaults, custom values, missing `ASSISTANT_API_KEY` yielding the not-configured state, invalid TTL values rejected at validation, and the secret value never exposed in API/DTO configuration surfaces.
4. Update `backend/.env.example` with a clearly marked assistant section: `ASSISTANT_MODEL=opencode/deepseek-v4.1-flash-free`, `ASSISTANT_API_KEY=` (comment: OpenCode Console personal or service-account key with Models-only permission, obtained from `https://opencode.ai/console` → API keys; never commit real values), and `ASSISTANT_PENDING_ACTION_TTL_MINUTES=30`, plus a comment that leaving the key empty makes assistant endpoints return the unavailable error without stopping the backend.
5. Update the operations/delivery runbook under `docs/operations/` to document the three variables, how to create the OpenCode Console key, that live-model tests read the same environment and fail rather than skip when credentials/quota are unavailable ([TDR-033](../tdrs/TDR-033-assistant-live-model-testing.md)), and that credentials must not be committed or exposed to the frontend.
6. Run the config tests, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** no assistant variables are set, **When** the backend configuration loads, **Then** `ASSISTANT_MODEL` equals `opencode/deepseek-v4.1-flash-free`, `ASSISTANT_PENDING_ACTION_TTL_MINUTES` equals `30`, the assistant is reported as not configured, and the backend still starts.
- **Given** `ASSISTANT_MODEL=opencode/another-free-model`, **When** configuration loads, **Then** the configured model is used without any code change.
- **Given** `ASSISTANT_API_KEY=test-secret` and a valid TTL, **When** configuration loads, **Then** the assistant is reported as configured and the key value is not present in logs, error messages, or frontend-visible configuration.
- **Given** `ASSISTANT_PENDING_ACTION_TTL_MINUTES=0`, `-5`, or `abc`, **When** configuration validation runs, **Then** it is rejected with a clear validation error; **Given** `45`, **Then** the TTL is 45 minutes.
- **Given** the repository and frontend build, **When** searched for the configured key value or `process.env.OPENCODE_API_KEY` outside `backend/src/config/`, **Then** none is found.
- **Given** `backend/.env.example` and the operations runbook, **When** read by a local operator, **Then** they list the three variable names, the default model, the TTL default, and where to create the OpenCode Console key, without containing a real key.
- **Given** the new tests, backend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q3:** What names should the assistant environment variables use?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `ASSISTANT_MODEL` + `ASSISTANT_API_KEY` + `ASSISTANT_PENDING_ACTION_TTL_MINUTES`, with default model `opencode/deepseek-v4.1-flash-free` and 30-minute pending-action lifetime (Recommended) | ✅ | ✅ |
| B | The same plus `ASSISTANT_PROVIDER`, and `ASSISTANT_PENDING_ACTION_EXPIRY_MINUTES` instead of `TTL_MINUTES` | | |
| C | `OPENCODE_API_KEY` for the key, with the other `ASSISTANT_*` variables | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-24 (chat).

**Q8:** What should the OpenCode Console key variable be named, and how should it reach the SDK?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `ASSISTANT_API_KEY`, passed by the assistant adapter to the OpenCode host configuration; `OPENCODE_API_KEY` is not read directly outside config (Recommended) | ✅ | ✅ |
| B | Rename it to `OPENCODE_API_KEY` so the SDK picks it up automatically | | |
| C | Support `ASSISTANT_API_KEY` with `OPENCODE_API_KEY` as a fallback | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-24 (chat).

## Spec changes

None (the names follow [ARCH-059](../ARCHITECTURE.md#arch-059) and [TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md), which already require `ASSISTANT_*` environment configuration).

## Implementation record

- **Started:** 2026-12-24
- **Finished:** 2026-12-24
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/config/configuration.ts | Modified | Added `AssistantConfig`, `DEFAULT_ASSISTANT_MODEL`, `DEFAULT_ASSISTANT_PENDING_ACTION_TTL_MINUTES`, `isAssistantConfigured()`, and `AppConfig.assistant` (How step 1) |
| backend/src/config/env.validation.ts | Modified | Parsed and validated `ASSISTANT_MODEL`, `ASSISTANT_API_KEY`, and `ASSISTANT_PENDING_ACTION_TTL_MINUTES`, exposed as `assistant` (How steps 1-2) |
| backend/src/config/env.validation.spec.ts | Modified | Defaults/custom/missing-key/invalid-TTL/no-secret-leak assistant config unit tests, placed in the existing config test location (How step 3) |
| backend/.env.example | Modified | Added assistant section with the three variables, defaults, OpenCode Console key instructions, and empty-key behavior (How step 4) |
| docs/operations/local-trial-runbook.md | Modified | Documented the three variables, key creation, live-model test behavior (fail not skip), and no-commit/no-frontend rules (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given no assistant variables are set, When configuration loads, Then defaults are `opencode/deepseek-v4.1-flash-free` and `30`, assistant is not configured, and backend still starts | `env.validation.spec.ts > parseEnv > parses the minimal required environment with approved defaults`; `env.validation.spec.ts > assistant configuration > uses the free default model and 30-minute TTL and reports not configured without a key` | Pass |
| 2 | Given `ASSISTANT_MODEL=opencode/another-free-model`, When configuration loads, Then the configured model is used without code change | `env.validation.spec.ts > assistant configuration > accepts a custom model without a code change`; `parseEnv > parses explicit values for every backend variable` | Pass |
| 3 | Given `ASSISTANT_API_KEY=test-secret` and a valid TTL, When configuration loads, Then assistant is configured and the key is not in logs, errors, or frontend-visible configuration | `env.validation.spec.ts > assistant configuration > reports configured when the key is present and a valid TTL is supplied`; `never exposes ASSISTANT_API_KEY in validation errors`; grep of `frontend/` for `ASSISTANT_API_KEY` found no matches | Pass |
| 4 | Given TTL `0`, `-5`, or `abc`, When validation runs, Then rejected with a clear error; Given `45`, Then TTL is 45 | `env.validation.spec.ts > assistant configuration > rejects ASSISTANT_PENDING_ACTION_TTL_MINUTES=...` (3 cases); `reports configured when the key is present and a valid TTL is supplied`; `parseEnv > parses explicit values for every backend variable` | Pass |
| 5 | Given the repository and frontend build, When searched for the configured key value or `process.env.OPENCODE_API_KEY` outside `backend/src/config/`, Then none is found | grep for `process.env.OPENCODE_API_KEY` and `process.env.ASSISTANT_` matched only task/spec documents, no code; grep of `frontend/` for `ASSISTANT_API_KEY` found no matches | Pass |
| 6 | Given `backend/.env.example` and the operations runbook, When read by a local operator, Then they list the three variables, the default model, TTL default, and where to create the OpenCode Console key, without a real key | Manual inspection of `backend/.env.example` assistant section and `docs/operations/local-trial-runbook.md` section 4 (`AI assistant environment and key`): all three names, `opencode/deepseek-v4.1-flash-free`, `30`, `https://opencode.ai/console` -> API keys, and no real key value | Pass |
| 7 | Given the new tests, backend type check, lint on changed files, and format check, When they run, Then all pass | `yarn test -- env.validation.spec.ts` (36 passed); `yarn typecheck` (passed); `yarn eslint src/config/configuration.ts src/config/env.validation.ts src/config/env.validation.spec.ts` (passed); `yarn format:check` (passed) | Pass |

Commands run: `yarn test -- env.validation.spec.ts` : 1 suite, 36 tests passed; `yarn typecheck` : passed; `yarn eslint src/config/configuration.ts src/config/env.validation.ts src/config/env.validation.spec.ts` : passed; `yarn format:check` : passed.

### Deviations
- Tests were added to the existing config test location (`backend/src/config/env.validation.spec.ts`) instead of `backend/test/config/`; How step 3 explicitly allows the existing config test location.

### Follow-ups
- None.
