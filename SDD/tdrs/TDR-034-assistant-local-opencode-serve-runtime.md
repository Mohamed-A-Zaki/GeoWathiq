# TDR-034: AI assistant runtime uses a backend-supervised local `opencode serve` through `@opencode/client`

- **Status:** Superseded by [TDR-040](TDR-040-assistant-groq-direct-openai-compatible-runtime.md)
- **Date:** 2026-12-25
- **Related:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-007](TDR-007-nestjs-v12.md), [TDR-010](TDR-010-repo-layout-separate-folders.md), [TDR-017](TDR-017-local-only-deferred-hosting.md), [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-026](TDR-026-assistant-model-provider-configuration.md), [TDR-032](TDR-032-assistant-locked-down-agent-configuration.md), [TDR-035](TDR-035-assistant-tools-loopback-bridge.md), [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md), [TDR-037](TDR-037-assistant-locked-down-agent-local-serve.md)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-25-assistant-local-opencode-runtime.md](../open-questions/ANSWERS-2026-12-25-assistant-local-opencode-runtime.md) (Q1 option B, Q2 option A, Q5 option A)
- **Supersedes:** [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md)

## Context
The assistant was planned on the embedded in-process `@opencode/sdk` host ([TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md)), configured with `ASSISTANT_MODEL` and `ASSISTANT_API_KEY` from `backend/.env` ([TDR-026](TDR-026-assistant-model-provider-configuration.md)). On 2026-12-25 the technical owner reported that the locally installed OpenCode (desktop app and `opencode` CLI through npm) works on the machine, while the assistant API path reports the model unavailable.

The diagnosis recorded in [ANSWERS-2026-12-25-assistant-local-opencode-runtime.md](../open-questions/ANSWERS-2026-12-25-assistant-local-opencode-runtime.md) found:

- The local CLI works: `opencode run --standalone -m opencode/deepseek-v4.1-flash-free "Reply with just: ok"` returned `ok`.
- `backend/.env` set `ASSISTANT_MODEL=deepseek-v4.1-flash-free` without the `opencode/` provider prefix; the embedded adapter returned HTTP 402 `provider.quota` ("balance is empty").
- With the correct prefix `opencode/deepseek-v4.1-flash-free`, and also with the `providers`/API-key block removed, the embedded SDK host still returned HTTP 429 `provider.free-limit` ("Free usage limit reached"). The embedded runtime does not use the working local OpenCode session/account path.
- `opencode serve` v2.6.3 is available with `--hostname`, `--port`, `--cors`, `--service`, and `--stdio`; `@opencode/client` v2.6.7 (already present in `backend/node_modules` as a dependency of `@opencode/sdk`) exposes a zero-Effect Promise client over `fetch` with the same generated API surface as the embedded SDK.

The owner chose to switch the runtime to a local `opencode serve` process reached through `@opencode/client` ([Q1](../open-questions/ANSWERS-2026-12-25-assistant-local-opencode-runtime.md#q1---route) option B), to have the GeoWathiq backend spawn and supervise that process (Q2 option A), and to replace the embedded `@opencode/sdk` path completely rather than keep it as a fallback (Q5 option A). The project still targets the local trial delivery ([TDR-017](TDR-017-local-only-deferred-hosting.md)) on one backend machine.

## Options offered and your choice

### Q1 (2026-12-25): Which route should GeoWathiq take to make the assistant use the working local OpenCode?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Connect to the local OpenCode account/working runtime (start by checking whether the embedded host can share it, otherwise move to `opencode serve` + `@opencode/client`) | ✅ | |
| B | Switch to local `opencode serve` + `@opencode/client` | | ✅ |
| C | Fix the model prefix in `.env` only and retry with the API key | | |
| D | Not decided yet | | |

**Outcome:** Approved: option B chosen on 2026-12-25.

### Q2 (2026-12-25): Who owns and runs the `opencode serve` process the backend connects to?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Backend spawns and supervises `opencode serve` as a child process on loopback with a dynamic port, restarts it if it exits, and stops it with the backend | ✅ | ✅ |
| B | Connect to an already-running `opencode serve` service started by the user, URL/port from env | | |
| C | Both: spawn by default and also accept a pre-existing server URL through env | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-25.

### Q5 (2026-12-25): After switching to `opencode serve` + `@opencode/client`, what happens to the current embedded `@opencode/sdk` path?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Replace it completely: one runtime path behind the existing adapter interface, fake adapters retained for tests | ✅ | ✅ |
| B | Keep both runtimes behind an env switch: local server default, embedded fallback | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-25.

## Decision
The assistant runs on a local `opencode serve` process owned and supervised by the GeoWathiq backend, and reaches it through `@opencode/client`. The embedded `@opencode/sdk` host path is removed.

- **Packages and versions:** the backend depends on `@opencode/client` on the same 2.6.x line as the installed `opencode` CLI and the pinned lockfile (`opencode` v2.6.3 and `@opencode/client` v2.6.7 were observed on 2026-12-25). `@opencode/sdk` is no longer a direct runtime dependency of the assistant adapter. `@opencode/client` is loaded through a dynamic `import()` behind the existing `AssistantHostAdapter` interface because the NestJS backend builds to CommonJS ([TDR-007](TDR-007-nestjs-v12.md)).
- **Process ownership:** a NestJS provider in `backend/src/modules/assistant/opencode/` owns the server lifecycle. It spawns the configured OpenCode executable (`opencode serve`) as a child process and does not require the user or desktop app to start a server manually.
- **Network binding:** the child binds only to loopback (`127.0.0.1`) on an ephemeral free port selected by the backend (not a fixed port). The backend builds the client base URL from the chosen host/port. No listener is exposed on non-loopback interfaces.
- **Readiness handshake:** server start is complete only after the child reports its listening address and a client health/info call succeeds; requests made before readiness wait for the handshake or fail with the assistant-unavailable error of [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md).
- **Supervision:** the backend watches the child exit. In-flight turns fail with the assistant-unavailable error (never a fake reply, no silent retry, consistent with [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md)); the next assistant use starts a fresh server with bounded backoff, and a repeated crash loop leaves the assistant unavailable without crashing the NestJS process.
- **Shutdown:** NestJS shutdown hooks stop accepting assistant work, close the client, terminate the child gracefully, then force-kill after a bounded timeout, so no orphan `opencode serve` process remains after the backend exits.
- **Runtime configuration:** server environment (model/provider/credentials, agent definition, plugin loading, tool bridge endpoint/token secret) is supplied by the backend per [TDR-035](TDR-035-assistant-tools-loopback-bridge.md), [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md), and [TDR-037](TDR-037-assistant-locked-down-agent-local-serve.md); the server does not need or modify the user's global OpenCode config or account.
- **Adapter boundary:** the existing host-adapter interface (start, create/rebuild session, prompt, subscribe, close) stays the only surface used by assistant services. Session ids remain the OpenCode session ids mapped per [TDR-029](TDR-029-assistant-postgres-source-of-truth.md); event and error mapping remain in the adapter, and assistant endpoints keep working with a fake adapter in unit tests.
- **No fallback:** there is no embedded-runtime fallback and no configurable alternative transport. A failure of the local server produces the assistant-unavailable behavior only for assistant endpoints; the rest of the backend stays up.
- **Reuse of the built client API:** the `@opencode/client` generated surface is used directly for sessions, prompts, and events; no custom reimplementation of OpenCode HTTP routes or event types is introduced.

## Options considered
### Option B of Q1 / Option A of Q2 / Option A of Q5: Backend-supervised local `opencode serve` + `@opencode/client`, embedded path removed (chosen)
- Pros: the assistant uses the same standalone server/CLI path that is documented and known to work locally; process isolation keeps an agent crash away from the NestJS API; the backend still starts everything automatically for the user; one runtime path to maintain; the backend controls the server's environment and lifecycle.
- Cons: an extra child process, port, readiness handshake, and shutdown supervision to build and test; startup adds latency and a failure mode; an `opencode` executable must be installed on the host and resolvable by configuration; server protocol compatibility must track OpenCode 2.6.x upgrades.

### Option A of Q1: Connect to the local OpenCode account/working runtime via the embedded host
- Pros: no new process or port; smallest architecture change if the embedded host could reuse the local session.
- Cons: the embedded `@opencode/sdk` host already returned HTTP 429 `provider.free-limit` with and without the env provider block on 2026-12-25, while the local CLI returned `ok`; sharing the local account through the embedded host is not a supported, proven mechanism.
- Why not: the diagnostic evidence showed this route does not fix the unavailable-model problem.

### Option C of Q1: Fix the model prefix in `.env` only
- Pros: one-line operational change; no code change.
- Cons: `opencode/deepseek-v4.1-flash-free` through the embedded host returned HTTP 429 `provider.free-limit`; the prefix alone does not make the API-key path usable.
- Why not: it addresses only the 402 symptom and leaves the 429 failure.

### Option B of Q2: User-managed `opencode serve` service
- Pros: no child-process supervision in the backend; server can be restarted independently.
- Cons: the user must start the server before the assistant works; backend, server, and token/bridge configuration can drift; does not meet the goal of the assistant working from the running app without manual steps.
- Why not: adds a manual operational dependency for the local trial.

### Option C of Q2: Both child process and pre-existing server URL
- Pros: flexible for future deployments or debugging.
- Cons: two lifecycle modes, two configuration paths, and more tests for no current requirement.
- Why not: extra surface not justified now; can be revisited when hosting changes.

### Option B of Q5: Keep embedded SDK as fallback
- Pros: assistant could still run if the local server fails to start.
- Cons: two runtimes, including the embedded path that does not share the working local runtime and currently fails with 429; doubles test and error-mapping matrices; the fallback would hide server lifecycle defects.
- Why not: contradicts the single-path replacement and increases maintenance without fixing the failure.

## Consequences
- Positive: one agent runtime path; the backend starts and stops it with the app; agent execution is isolated from the NestJS process; server environment is fully controlled by the backend; existing adapter and tests remain usable through the interface.
- Negative / trade-offs we accept: child-process supervision, ephemeral-port handshake, and orphan-process prevention become backend responsibilities; the host machine must have a compatible `opencode` binary; assistant startup cost and error modes increase; the `@opencode/client`/`opencode` 2.6.x line must be upgraded together and tested; the tool bridge adds an internal loopback endpoint ([TDR-035](TDR-035-assistant-tools-loopback-bridge.md)).
- Follow-ups: architecture rules for the assistant runtime (`ARCH-047` and related) must be updated to permit the supervised local server and loopback tool endpoint; a planned task replaces the adapter, removes the embedded path, adds lifecycle supervision, and records live verification; `backend/.env` must be corrected to the prefixed model value per [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md).

## Verification
- Starting the backend spawns one `opencode serve` child on `127.0.0.1` with an ephemeral port; no non-loopback listener is created and no server is required before backend start.
- An integration test against a real child process creates a session, prompts it, and receives streamed events through the adapter end to end.
- Killing the child fails in-flight turns with the [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) unavailable error and the next turn starts a fresh child; a failing executable leaves the assistant unavailable while other API endpoints keep working.
- Closing the NestJS app terminates the child; after shutdown no `opencode serve` process from the run remains.
- No code path in `backend/src/modules/assistant/` imports or requires `@opencode/sdk` at runtime, and the embed-specific tests are removed or replaced by adapter-level tests.
- A real assistant turn succeeds end to end on the owner's machine (with the model/credentials configured per [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md)) as required by [TDR-038](TDR-038-assistant-live-model-testing-local-serve.md); if the configured API key still returns 429, the result is recorded as a failed verification and triggers a new decision rather than an unreported workaround.

## Revisit when
The project moves to hosted or multi-instance deployment where one OpenCode process per instance is costly, OpenCode changes or deprecates the `serve`/client protocol, the child lifecycle proves unmanageable in the backend, or the owner approves connecting to an external/managed OpenCode server instead of a backend-spawned one.
