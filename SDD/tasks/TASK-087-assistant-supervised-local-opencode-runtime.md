# TASK-087: Supervise a local `opencode serve` child for the assistant runtime

- **Status:** Done
- **Date:** 2026-12-26
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-086](TASK-086-assistant-local-runtime-config-and-env.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-036](../tdrs/TDR-036-assistant-model-provider-env-for-local-serve.md), [TDR-038](../tdrs/TDR-038-assistant-live-model-testing-local-serve.md), [ARCH-065](../ARCHITECTURE.md#arch-065)
- **Touches:** backend/package.json, backend/yarn.lock, backend/src/modules/assistant/assistant.module.ts, backend/src/modules/assistant/opencode/assistant-host.adapter.ts, backend/src/modules/assistant/opencode/opencode-runtime.provider.ts, backend/src/modules/assistant/opencode/opencode-host.adapter.ts, backend/test/assistant/opencode/assistant-boundaries.spec.ts, backend/test/assistant/opencode/opencode-host.adapter.spec.ts, backend/test/assistant/opencode/assistant-module.integration.spec.ts
- **Thread:** None
- **Issue:** [#195](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/195)

## What

Replace the embedded OpenCode host with a Nest-owned supervisor for a local `opencode serve` child process bound to loopback on an ephemeral port and reached only through `@opencode/client` behind the existing host-adapter interface.

**Out of scope:** Parsing `ASSISTANT_OPENCODE_BIN`, `ASSISTANT_RUNTIME_DIR`, or model validity ([TASK-086](TASK-086-assistant-local-runtime-config-and-env.md)); the isolated runtime home, child environment delivery, and locked-down agent configuration ([TASK-088](TASK-088-assistant-isolated-runtime-home-and-locked-down-agent.md)); the tool catalog, loopback tool bridge, plugin, and per-turn tokens ([TASK-089](TASK-089-assistant-tool-catalog-and-loopback-bridge.md), [TASK-090](TASK-090-assistant-opencode-tools-plugin-and-turn-token.md)); live-model tests ([TASK-091](TASK-091-assistant-live-model-tests-local-serve.md)); keeping any embedded-runtime fallback or connecting to a user-managed server.

## Why

[TDR-034](../tdrs/TDR-034-assistant-local-opencode-serve-runtime.md) and [ARCH-065](../ARCHITECTURE.md#arch-065) require one runtime path: a backend-supervised local `opencode serve` process reached through `@opencode/client`, with no embedded `@opencode/sdk` path. The current adapter imports the embedded SDK in process, so it neither uses the working local server protocol nor provides readiness, crash recovery, or orphan-free shutdown, while [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) requires assistant failures to remain isolated from the rest of the backend.

## How

1. In `backend/package.json`, remove `@opencode/sdk` from dependencies and add the exact dependency `@opencode/client` version `2.6.7` on the same 2.6.x line as the installed OpenCode executable; update `backend/yarn.lock` accordingly. Remove embedded-host code and test doubles that depend on `@opencode/sdk` types or APIs.
2. Add `backend/src/modules/assistant/opencode/opencode-runtime.provider.ts` as the Nest provider that owns the child process lifecycle. Allocate an ephemeral port on loopback by binding a temporary `node:net` server to `127.0.0.1` port `0`, reading the assigned port, and closing it. Spawn the configured executable from `AssistantConfig.opencodeBin` with arguments `['serve', '--hostname', '127.0.0.1', '--port', String(port)]`, `shell: false`, and `windowsHide: true`; do not put secrets in arguments or log the child environment.
3. Keep process ownership in the provider and client ownership in `opencode-host.adapter.ts`: the provider exposes the child start, base URL `http://127.0.0.1:<port>`, listening/exit state, and stop; only `opencode-host.adapter.ts` dynamically imports `@opencode/client` and performs the readiness health/info call against that base URL with a bounded timeout. Startup is complete only after a successful client health/info response; before readiness, assistant requests wait for the handshake or fail with `AssistantUnavailableError`.
4. Add supervision in the provider: watch the child `exit`, `error`, and close events; a child exit fails every in-flight prompt or subscription with `AssistantUnavailableError` (fixed safe message, no fake reply, no automatic model-turn retry); the next assistant request starts a fresh child; use bounded exponential backoff with a cap for repeated startup failures so a crash loop leaves the assistant unavailable without crashing the NestJS process or affecting non-assistant API endpoints.
5. Implement idempotent shutdown from `OnModuleDestroy` and `OnApplicationShutdown` (plus `enableShutdownHooks` compatibility): stop accepting assistant work, close the client and subscriptions, terminate the child gracefully, wait a bounded grace period, then force-kill it if still alive; release tokens/queues and guarantee no orphan `opencode serve` process remains after the backend exits.
6. Rewrite `backend/src/modules/assistant/opencode/opencode-host.adapter.ts` and the helper runtime it owns to use only the dynamic `@opencode/client` surface for session create/rebuild, prompt, and event subscription. Preserve the existing `AssistantHostAdapter` interface and behavior: session id mapping, lossless persistent event pump and per-session queues from [TASK-084](TASK-084-assistant-host-wiring-and-event-delivery-fix.md), transcript prefix/rebuild handling, model and agent selection from validated backend config, and event/error normalization. Keep the old `AssistantSdk*` types only if renamed to client-neutral host types; do not retain any `@opencode/sdk` import.
7. Update `backend/test/assistant/opencode/assistant-boundaries.spec.ts`: fail if any `backend/src` file imports `@opencode/sdk` or if `@opencode/sdk` remains in `backend/package.json`; require `@opencode/client` to be imported only from `modules/assistant/opencode/opencode-host.adapter.ts`; keep the adapter free of `child_process`, `net`, `http`, `https`, `dgram`, `.listen(`, `spawn(`, and `exec(`. Allow child-process and loopback networking only in the provider/bridge directories.
8. Update the adapter unit tests with controllable fake supervisor and fake `@opencode/client` doubles to cover readiness waiting, a child crash failing in-flight work with the unavailable error, bounded backoff on repeated crashes, successful next-child restart, failing executable mapped to assistant unavailable while other app routes keep working, and graceful/forced shutdown leaving no child. Add an integration test against the real installed `opencode serve` executable for child startup, readiness handshake, session creation, and clean shutdown without requiring a model reply (the real model reply is verified by [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md)); if the executable is absent from the test host, fail the integration test with a clear environment error rather than faking the executable.
9. Run the assistant OpenCode Jest suite, backend type check, ESLint on changed files, Prettier check on changed files, and backend build; record the commands and results when implemented.

## Acceptance criteria

- **Given** `backend/package.json` and `backend/src`, **When** dependencies and source imports are inspected, **Then** `@opencode/sdk` is neither a dependency nor imported anywhere, and `@opencode/client` is imported only by `opencode-host.adapter.ts`.
- **Given** a configured assistant environment and a started backend, **When** the assistant runtime starts, **Then** one `opencode serve` child is spawned with `--hostname 127.0.0.1` and an ephemeral `--port`, readiness is confirmed through the `@opencode/client` health/info call before any turn is accepted, and no non-loopback address is used.
- **Given** an in-flight assistant turn, **When** the child process exits unexpectedly, **Then** the turn fails with the safe assistant-unavailable error, no fake reply is produced, no automatic model-turn retry occurs, and non-assistant API endpoints keep working.
- **Given** a crashed child, **When** the next assistant request arrives after the bounded backoff, **Then** a fresh child starts and readiness is handshaked again; repeated startup failures stay bounded and leave the assistant unavailable without crashing the backend.
- **Given** a failing or missing executable, **When** startup is attempted, **Then** only assistant endpoints report unavailable and the NestJS process stays up.
- **Given** a running child, **When** the NestJS application shuts down, **Then** the client and listener work stop accepting turns, the child is terminated gracefully and force-killed only after the bounded grace period, and no `opencode serve` child from that run remains.
- **Given** the adapter contract, **When** the existing assistant unit/integration suites run with fake adapters, **Then** session create/rebuild, prompt, event streaming, transcript seeding, and error mapping behave as before without importing the embedded SDK.
- **Given** the real local `opencode serve` integration test, **When** it runs on a host with the executable installed, **Then** child startup, readiness, session creation, and clean shutdown pass; when the executable is missing, the test fails clearly rather than skipping.
- **Given** the changed files, **When** the targeted OpenCode Jest suite, backend type check, ESLint, Prettier check, and backend build run, **Then** all pass.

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

- **Started:** 2026-12-25
- **Finished:** 2026-12-26
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/package.json | Modified | Replaced `@opencode/sdk` `2.6.7` with the exact dependency `@opencode/client` `2.6.7` (How step 1) |
| backend/yarn.lock | Modified | Removed `@opencode/sdk` and its unreachable embedded-SDK dependency graph while retaining `@opencode/client` `2.6.7`, `@opencode/protocol` `2.6.7`, and `@opencode/schema` `2.6.7` (How step 1) |
| backend/src/modules/assistant/opencode/opencode-runtime.provider.ts | Created | Nest-owned supervisor for one local `opencode serve` child: ephemeral loopback port, fixed direct spawn arguments/options, per-child server auth environment and in-memory client headers, exit/error/close supervision, bounded exponential backoff, graceful then bounded force-kill shutdown, and idempotent Nest shutdown hooks (How steps 2, 4, 5) |
| backend/src/modules/assistant/opencode/opencode-host.adapter.ts | Modified | Rewrote the host runtime to dynamically import only `@opencode/client`, perform the bounded `server.info` health probe before starting the event pump, require health plus the first event before readiness, normalize prompt/session/stream failures, and preserve session/transcript/tool behavior without the embedded SDK (How steps 3, 4, 6) |
| backend/src/modules/assistant/opencode/assistant-host.adapter.ts | Modified | Replaced embedded SDK types with client-neutral host types, added optional runtime `clientHeaders`, renamed the import failure reason to `client_import_failed`, and allowed `OpenCode.make` to receive headers (How steps 1, 3, 6) |
| backend/src/modules/assistant/assistant.module.ts | Modified | Wired and exported `OpenCodeRuntimeProvider` and `ASSISTANT_RUNTIME_PROVIDER`, registered the client loader and host adapter tokens, and imported the existing assets/categories/dashboard modules needed by the assistant wiring (How steps 3, 6) |
| backend/test/assistant/opencode/assistant-boundaries.spec.ts | Modified | Enforced removal of `@opencode/sdk` from `package.json` and backend sources, exact `@opencode/client` version and single-adapter import, adapter networking restrictions, provider-only process ownership, and the approved assistant module boundary (How step 7) |
| backend/test/assistant/opencode/opencode-host.adapter.spec.ts | Modified | Replaced embedded SDK doubles with controllable fake runtime provider and fake `@opencode/client` doubles covering readiness waiting and retries, pre-ready stream failure, crash failure semantics, fresh-child restart, backoff bounds, spawn options/auth headers, shutdown, and secrets staying out of logs/errors (How step 8) |
| backend/test/assistant/opencode/assistant-module.integration.spec.ts | Modified | Added fake-supervisor module lifecycle/integration coverage for boot, missing key, startup failure, missing executable, prompt failure with health staying up, plus real installed `opencode serve` startup/readiness/session/shutdown and explicit missing-executable failure (How step 8) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given `backend/package.json` and `backend/src`, When dependencies and source imports are inspected, Then `@opencode/sdk` is neither a dependency nor imported anywhere, and `@opencode/client` is imported only by `opencode-host.adapter.ts` | `assistant-boundaries.spec.ts > removes @opencode/sdk from package.json and every backend source file`; `assistant-boundaries.spec.ts > depends on the exact @opencode/client version and imports it only from the adapter`; `opencode-host.adapter.spec.ts > dynamically imports only @opencode/client when asked` | Pass |
| 2 | Given a configured assistant environment and a started backend, When the assistant runtime starts, Then one `opencode serve` child is spawned with `--hostname 127.0.0.1` and an ephemeral `--port`, readiness is confirmed through the `@opencode/client` health/info call before any turn is accepted, and no non-loopback address is used | `opencode-host.adapter.spec.ts > allocates an ephemeral loopback port and spawns the configured executable with fixed safe arguments`; `... > starts one supervised runtime, loads the client for its loopback URL, and confirms readiness once`; `... > waits for both the health/info probe and the first event before accepting a prompt`; `... > retries health/info probes until the server answers`; `assistant-module.integration.spec.ts > starts one supervised runtime on boot, confirms readiness, serves assistant calls, and stops the child once on shutdown` | Pass |
| 3 | Given an in-flight assistant turn, When the child process exits unexpectedly, Then the turn fails with the safe assistant-unavailable error, no fake reply is produced, no automatic model-turn retry occurs, and non-assistant API endpoints keep working | `opencode-host.adapter.spec.ts > fails an in-flight prompt and subscription when the child crashes, without a fake reply or retry, then starts a fresh child on the next request`; `assistant-module.integration.spec.ts > reports unavailable when a prompt fails, produces no fallback reply, and keeps /api/v1/health working` | Pass |
| 4 | Given a crashed child, When the next assistant request arrives after the bounded backoff, Then a fresh child starts and readiness is handshaked again; repeated startup failures stay bounded and leave the assistant unavailable without crashing the backend | `opencode-host.adapter.spec.ts > records child exits, notifies exit listeners, and backs off before starting a fresh child`; `... > bounds repeated startup failures with exponential backoff without crashing the provider`; `... > starts one supervised runtime, loads the client for its loopback URL, and confirms readiness once`; `assistant-module.integration.spec.ts > reports unavailable when runtime startup fails and keeps /api/v1/health working` | Pass |
| 5 | Given a failing or missing executable, When startup is attempted, Then only assistant endpoints report unavailable and the NestJS process stays up | `assistant-module.integration.spec.ts > maps a missing executable to assistant unavailable while health stays up and the process stays alive`; `opencode-host.adapter.spec.ts > starts during application bootstrap only when configured and keeps the backend alive on startup failure`; `... > maps client import and client creation failures to safe unavailable errors and stops the child` | Pass |
| 6 | Given a running child, When the NestJS application shuts down, Then the client and listener work stop accepting turns, the child is terminated gracefully and force-killed only after the bounded grace period, and no `opencode serve` child from that run remains | `opencode-host.adapter.spec.ts > gracefully terminates the child and force-kills only after the bounded grace period`; `... > settles bounded shutdown even when the child never exits after force-kill`; `... > closes one runtime once, aborts the pump, wakes pending subscribers, and rejects use after close`; `... > handles child error events and idempotent Nest shutdown hooks`; `assistant-module.integration.spec.ts > starts one supervised runtime on boot, confirms readiness, serves assistant calls, and stops the child once on shutdown`; real test `assistant-module.integration.spec.ts > starts the real local opencode serve child, confirms readiness, creates a session, and leaves no child behind on shutdown` and post-run process check showed no test-spawned `opencode.exe` remaining | Pass |
| 7 | Given the adapter contract, When the existing assistant unit/integration suites run with fake adapters, Then session create/rebuild, prompt, event streaming, transcript seeding, and error mapping behave as before without importing the embedded SDK | `opencode-host.adapter.spec.ts > filters prompt tools to the allowlist and forwards tool names and context metadata`; `... > creates sessions normally, seeds a rebuilt transcript once through the next prompt, and never sends transcript metadata`; `... > delivers events emitted during prompt before subscribe in order, without tearing down the shared pump between turns`; `... > filters events per session in FIFO order, ignores invalid events, and bounds each session queue`; `... > reconnects after a mid-stream end or error and aborts the pump on close`; `... > rejects prompt and subscribe with the safe unavailable mapping when the stream fails before the first event`; `... > maps prompt and session failures to unavailable without retrying or logging secrets` | Pass |
| 8 | Given the real local `opencode serve` integration test, When it runs on a host with the executable installed, Then child startup, readiness, session creation, and clean shutdown pass; when the executable is missing, the test fails clearly rather than skipping | `assistant-module.integration.spec.ts > starts the real local opencode serve child, confirms readiness, creates a session, and leaves no child behind on shutdown`; missing-executable test `assistant-module.integration.spec.ts > maps a missing executable to assistant unavailable while health stays up and the process stays alive` (asserts clear environment failure and never fakes the executable) | Pass |
| 9 | Given the changed files, When the targeted OpenCode Jest suite, backend type check, ESLint, Prettier check, and backend build run, Then all pass | Commands below: targeted Jest 3 suites / 39 tests passed, TypeScript no-emit passed, ESLint passed, Prettier check passed, Nest build passed | Pass |

Commands run (from `backend/` unless noted):
- `yarn test --config ./test/assistant/opencode/jest.config.json --runInBand` : 3 suites / 39 tests passed, including the real installed `opencode.exe` integration test.
- `yarn typecheck` : could not launch the bin because `backend/node_modules/.bin` is absent on this host (`'tsc' is not recognized`); ran the equivalent local CLI directly: `node node_modules/typescript/bin/tsc --noEmit` : passed.
- `node node_modules/eslint/bin/eslint.js src/modules/assistant/assistant.module.ts src/modules/assistant/opencode/assistant-host.adapter.ts src/modules/assistant/opencode/opencode-host.adapter.ts src/modules/assistant/opencode/opencode-runtime.provider.ts test/assistant/opencode/assistant-boundaries.spec.ts test/assistant/opencode/assistant-module.integration.spec.ts test/assistant/opencode/opencode-host.adapter.spec.ts` : passed (0 errors, 0 warnings).
- `node node_modules/prettier/bin/prettier.cjs --check src/modules/assistant/assistant.module.ts src/modules/assistant/opencode/assistant-host.adapter.ts src/modules/assistant/opencode/opencode-host.adapter.ts src/modules/assistant/opencode/opencode-runtime.provider.ts test/assistant/opencode/assistant-boundaries.spec.ts test/assistant/opencode/assistant-module.integration.spec.ts test/assistant/opencode/opencode-host.adapter.spec.ts` : passed.
- `node node_modules/@nestjs/cli/bin/nest.js build` : passed.
- `git diff --check` on changed files : passed (only LF/CRLF warnings from Git).
- `Get-CimInstance Win32_Process -Filter "name = 'opencode.exe'"` after the suite : only the T3 Code host's own `opencode serve --hostname=...` process (parent `T3 Code (Beta).exe`) remained; no test child was left behind.

### Deviations
- Real `opencode serve` v2.6.3 requires Basic auth on loopback even with a clean environment. The provider now generates a random per-child password, passes `OPENCODE_SERVER_USERNAME=opencode`, `OPENCODE_SERVER_PASSWORD`, and `OPENCODE_PASSWORD` only in the child environment (never in arguments, logs, or errors), and returns the matching Basic `Authorization` header through the optional in-memory `AssistantRuntimeHandle.clientHeaders` so `OpenCode.make({ baseUrl, headers })` can authenticate. Full environment filtering and the isolated runtime home remain owned by [TASK-088](TASK-088-assistant-isolated-runtime-home-and-locked-down-agent.md).
- Readiness starts the event pump only after the `server.info` health probe confirms the child is listening, then requires both health success and the first event; a stream end/error before the first event fails startup. This tightens How steps 3 and 6 to remove the connection-refused startup race observed against the real executable.
- The assistant-module boundary assertion in `assistant-boundaries.spec.ts` was aligned with the already-approved `SDD/ARCHITECTURE.md` rules to allow `config/`, `common/`, and exported services/modules of `assets`, `categories`, and `dashboard`; this fixes the pre-existing boundary failure reported by [TASK-086](TASK-086-assistant-local-runtime-config-and-env.md) within the task's test file.
- `backend/yarn.lock` was pruned manually because `yarn install` / lock regeneration is blocked on this Windows host by the locked native file `@yuuang/ffi-rs-win32-x64-msvc/ffi-rs.win32-x64-msvc.node`. The resulting lockfile retains `@opencode/client` `2.6.7` and its reachable dependencies and has no `@opencode/sdk` entry; `node_modules/.bin` is absent, so typecheck/lint/Prettier/build were run through the installed package CLIs with `node`.

### Follow-ups
- Validate `backend/yarn.lock` by regenerating it and running a frozen/clean install once the Windows locked-file issue is resolved or on a clean environment; no package-manager validation of the manual prune was possible here.
- [TASK-088](TASK-088-assistant-isolated-runtime-home-and-locked-down-agent.md) must preserve the per-child server auth environment/header wiring when replacing the inherited child environment with a filtered environment and isolated runtime home.
- [TASK-091](TASK-091-assistant-live-model-tests-local-serve.md) remains blocked on external provider HTTP 429 `provider.free-limit` and a working `ASSISTANT_API_KEY`/quota; no live-model reply was verified in this task.
