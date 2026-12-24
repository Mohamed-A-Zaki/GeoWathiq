# TASK-062: Add the assistant module and the embedded OpenCode host adapter

- **Status:** Done
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-060](TASK-060-assistant-schema-migration-and-entities.md), [TASK-061](TASK-061-assistant-config-and-env.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md), [TDR-029](../tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md), [ARCH-046](../ARCHITECTURE.md#arch-046), [ARCH-047](../ARCHITECTURE.md#arch-047), [ARCH-059](../ARCHITECTURE.md#arch-059)
- **Touches:** backend/src/modules/assistant/opencode/, backend/src/modules/assistant/assistant.module.ts, backend/src/app.module.ts, backend/package.json, backend/test/assistant/opencode/
- **Thread:** None
- **Issue:** [#170](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/170)

## What

Create the assistant NestJS module skeleton and an OpenCode host adapter provider under `modules/assistant/opencode/` that creates one embedded in-process host with the configured model and key and maps host failures to the assistant-unavailable error.

**Out of scope:** Agent definition and instructions ([TASK-063](TASK-063-assistant-locked-down-agent-definition.md)); tool registration and tool bridge ([TASK-065](TASK-065-assistant-memory-tools.md) to [TASK-071](TASK-071-assistant-tool-bridge.md)); conversation, memory, pending-action, or SSE endpoints ([TASK-064](TASK-064-assistant-memory-service-and-api.md), [TASK-066](TASK-066-assistant-conversations-service-and-api.md) to [TASK-073](TASK-073-assistant-sse-messages-endpoint.md)); a separate `opencode serve` process or listener.

## Why

[TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md) selects the embedded `@opencode/sdk` host inside the NestJS process with lifecycle ownership and a dynamic-import adapter, and [ARCH-047](../ARCHITECTURE.md#arch-047) makes this adapter the only importer of `@opencode/sdk`. [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) and [TDR-026](../tdrs/TDR-026-assistant-model-provider-configuration.md) require missing configuration, startup failure, or prompt failure to produce a clear unavailable error without taking down the rest of the backend.

## How

1. Add the pinned `@opencode/sdk` dependency to `backend/package.json` on the current 2.6.x line and install it through the project's package manager; keep no other file importing it.
2. Define the adapter interface and injection token in `backend/src/modules/assistant/opencode/` (for example `assistant-host.adapter.ts`), with methods needed by later tasks to create/configure the host, create or rebuild sessions, send prompts with tool definitions/context, subscribe to streamed events, and close the host; keep the SDK types behind this interface where possible.
3. Implement the real adapter (`opencode-host.adapter.ts`) using a dynamic `import('@opencode/sdk')` so the CommonJS NestJS build compiles; call `OpenCode.create()` lazily on first use or on module init and close it in `onModuleDestroy`/`onApplicationShutdown`, following [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md) and [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md). Pass the configured model (`ASSISTANT_MODEL`) and the `ASSISTANT_API_KEY` value from `backend/src/config/` into the host/provider configuration per planning Q8; no global OpenCode user config is required or modified and no separate process, port, or HTTP listener is started.
4. Map configuration absence and SDK host/prompt failures to a typed assistant-unavailable error that the assistant controllers can later translate to the [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) behavior; a host failure must not crash or block non-assistant API routes. Do not implement automatic retry or fallback to another model.
5. Create `backend/src/modules/assistant/assistant.module.ts` with the adapter provider and export only the public service(s) and selected DTOs the module will expose (following [ARCH-046](../ARCHITECTURE.md#arch-046)); import it in `backend/src/app.module.ts`. Do not add controllers, routes, or an empty public service beyond what this task needs; later tasks add them to the module. Ensure the assistant module may import existing exported services but no existing module imports assistant.
6. Add deterministic tests under `backend/test/assistant/opencode/` with a fake adapter for the SDK module: host created once per app lifecycle and closed on shutdown; missing `ASSISTANT_API_KEY` or model yields the unavailable error without booting the real host; a startup or prompt failure yields the unavailable error while `/api/v1/health` still succeeds; the key is passed to the adapter from configuration and does not appear in error messages or logs; only the adapter file imports `@opencode/sdk` (static boundary check or ESLint rule assertion).
7. Run the new tests, the existing backend tests affected by module wiring, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** the backend starts with valid assistant configuration, **When** the assistant module initializes and shuts down, **Then** exactly one embedded OpenCode host is created and closed cleanly with no extra process, port, or HTTP listener.
- **Given** `ASSISTANT_API_KEY` is missing, **When** an assistant operation requests the host, **Then** it fails with the assistant-unavailable error before starting the host, and non-assistant endpoints continue to work.
- **Given** the SDK host fails to start or a prompt throws, **When** the failure occurs, **Then** the adapter reports the assistant-unavailable error, no fixed fallback reply is produced, and the backend stays up.
- **Given** `ASSISTANT_MODEL` is changed in configuration, **When** the host is created, **Then** the configured model value is passed to the host without a code change; **Given** `ASSISTANT_API_KEY` is configured, **Then** its value is passed only from `backend/src/config/` through the adapter.
- **Given** the assistant module, **When** imports are inspected, **Then** `@opencode/sdk` is imported only under `backend/src/modules/assistant/opencode/`, no existing module imports the assistant module, and `assistant` imports existing services only through their exported services.
- **Given** the new deterministic tests, backend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q8:** What should the OpenCode Console key variable be named, and how should it reach the SDK?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `ASSISTANT_API_KEY`, passed by the assistant adapter to the OpenCode host configuration; `OPENCODE_API_KEY` is not read directly outside config (Recommended) | ✅ | ✅ |
| B | Rename it to `OPENCODE_API_KEY` so the SDK picks it up automatically | | |
| C | Support `ASSISTANT_API_KEY` with `OPENCODE_API_KEY` as a fallback | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-24 (chat).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-24
- **Finished:** 2026-12-24
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/assistant/opencode/assistant-host.adapter.ts | Created | SDK-neutral adapter contract, injection tokens (`ASSISTANT_HOST_ADAPTER`, `ASSISTANT_SDK_LOADER`), prompt/event types, and the typed `AssistantUnavailableError` with safe fixed message and reason codes (How steps 2 and 4) |
| backend/src/modules/assistant/opencode/opencode-host.adapter.ts | Created | Real embedded OpenCode host adapter using a lazy dynamic `import('@opencode/sdk')`, inline configured model and key injection, single host lifecycle, session create/rebuild, prompt/tool/context forwarding, session-filtered event subscription, and failure mapping to the unavailable error (How steps 3 and 4) |
| backend/src/modules/assistant/assistant.module.ts | Created | Assistant NestJS module skeleton providing the adapter token and SDK loader token, exporting only `ASSISTANT_HOST_ADAPTER` (How step 5) |
| backend/src/app.module.ts | Modified | Registers `AssistantModule` (How step 5) |
| backend/package.json | Modified | Pinned `@opencode/sdk` at exact `2.6.7`; added `redis` `^6.4.0` needed as a peer dependency of the SDK's `@effect/platform-node` dependency (How step 1) |
| backend/yarn.lock | Modified | Lockfile for the installed SDK dependency tree |
| backend/test/assistant/opencode/opencode-host.adapter.spec.ts | Created | Deterministic unit tests for config/model/key injection, missing config, SDK import/start/prompt/session/stream failure mapping, tool/context prompt forwarding, session create/rebuild mapping, event filtering, lifecycle close, and dynamic import loader source (How step 6) |
| backend/test/assistant/opencode/assistant-module.integration.spec.ts | Created | Nest `AppModule` integration tests with a fake SDK module and stubbed DataSource/ConfigService verifying one host boot/shutdown, missing key behavior, startup and prompt failure behavior, no fallback reply, and `/api/v1/health` staying 200 (How step 6) |
| backend/test/assistant/opencode/assistant-boundaries.spec.ts | Created | Static boundary tests asserting the only `@opencode/sdk` importer, no child-process/listener code, only `AppModule` imports the assistant module, and assistant relative imports stay within allowed folders (How step 6) |
| backend/test/assistant/opencode/jest.config.json | Created | Jest configuration for running the assistant OpenCode suite deterministically |
| backend/test/assistant/opencode/env.setup.ts | Created | Test environment setup for the assistant OpenCode suite |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the backend starts with valid assistant configuration, When the assistant module initializes and shuts down, Then exactly one embedded OpenCode host is created and closed cleanly with no extra process, port, or HTTP listener | `assistant-module.integration.spec.ts > creates exactly one embedded host on boot and closes it once on shutdown`; `opencode-host.adapter.spec.ts > closes one host once across the Nest lifecycle hooks and rejects use after close`; `assistant-boundaries.spec.ts > keeps the SDK adapter free of child processes and HTTP listeners` | Pass |
| 2 | Given `ASSISTANT_API_KEY` is missing, When an assistant operation requests the host, Then it fails with the assistant-unavailable error before starting the host, and non-assistant endpoints continue to work | `assistant-module.integration.spec.ts > reports unavailable before booting the host when the API key is missing, while health stays up`; `opencode-host.adapter.spec.ts > rejects before loading the SDK when the key or model is missing` | Pass |
| 3 | Given the SDK host fails to start or a prompt throws, When the failure occurs, Then the adapter reports the assistant-unavailable error, no fixed fallback reply is produced, and the backend stays up | `assistant-module.integration.spec.ts > reports unavailable when host startup fails and keeps /api/v1/health working`; `reports unavailable when a prompt fails, produces no fallback reply, and keeps /api/v1/health working`; `opencode-host.adapter.spec.ts > maps SDK import and host startup failures to the safe unavailable error`; `maps prompt and session failures to unavailable without retrying or logging secrets` | Pass |
| 4 | Given `ASSISTANT_MODEL` is changed in configuration, When the host is created, Then the configured model value is passed to the host without a code change; Given `ASSISTANT_API_KEY` is configured, Then its value is passed only from `backend/src/config/` through the adapter | `opencode-host.adapter.spec.ts > passes the configured model and key into the inline SDK configuration`; `creates and rebuilds sessions with SDK model selection mapping`; `assistant-module.integration.spec.ts > creates exactly one embedded host on boot and closes it once on shutdown` (asserts inline config model/key and secret absent from logs) | Pass |
| 5 | Given the assistant module, When imports are inspected, Then `@opencode/sdk` is imported only under `backend/src/modules/assistant/opencode/`, no existing module imports the assistant module, and `assistant` imports existing services only through their exported services | `assistant-boundaries.spec.ts > imports @opencode/sdk only from the assistant OpenCode adapter directory`; `wires the assistant module only from AppModule and no other feature module imports it`; `keeps assistant files inside their module except config, common, and shared framework imports` | Pass |
| 6 | Given the new deterministic tests, backend type check, lint on changed files, and format check, When they run, Then all pass | Assistant OpenCode Jest suite: 3 suites / 17 tests passed; `yarn test`: 8 suites / 138 tests passed; `yarn test:common`: 3 suites / 31 tests passed; `yarn typecheck`: passed; `yarn build`: passed; ESLint on all changed TypeScript files: passed; `yarn format:check`: passed | Pass |

Commands run: `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --config test/assistant/opencode/jest.config.json --runInBand` : 3 suites / 17 tests passed (re-run after lint fix); `yarn test` : 8 suites / 138 tests passed; `yarn test:common` : 3 suites / 31 tests passed; `yarn typecheck` : passed; `yarn build` : passed; `.\node_modules\.bin\prettier.cmd --write "test/assistant/opencode/*.ts"` and `yarn format:check` : passed; `.\node_modules\.bin\eslint.cmd <changed files>` : passed; real SDK load smoke checks: `node --input-type=module -e "import('@opencode/sdk')..."` returned ok and loading the built `loadOpenCodeSdk()` through `dist` printed `sdk loaded function`.

### Deviations
- Added `redis` `^6.4.0` to `backend/package.json` alongside the pinned `@opencode/sdk` `2.6.7`; importing the real SDK failed until this peer dependency of the SDK's `@effect/platform-node` dependency was installed. No task How step named `redis`, but the task requires installing the SDK so its import resolves without changing other packages.
- The adapter keeps the SDK behind `ASSISTANT_HOST_ADAPTER` and a `ASSISTANT_SDK_LOADER` token defaulting to the lazy dynamic `loadOpenCodeSdk` import, using inline `config.content` JSON (`model` + `providers.opencode.settings.apiKey`) so the configured `ASSISTANT_MODEL` and `ASSISTANT_API_KEY` reach `OpenCode.create()` without reading or modifying global OpenCode configuration; Q8 option A was approved on 2026-12-24.

### Follow-ups
- `yarn test` does not include the new `backend/test/assistant/opencode/` suite because the project default Jest config uses `rootDir: "src"`; the suite runs via its dedicated config at `backend/test/assistant/opencode/jest.config.json`. A dedicated package script can be added in a later task if desired.
- Agent definition/instructions, tool bridge, conversation/memory/pending-action services and SSE endpoints remain in their planned later tasks ([TASK-063](TASK-063-assistant-locked-down-agent-definition.md) onward); this task added no controllers or routes.
