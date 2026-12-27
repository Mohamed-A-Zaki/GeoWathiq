# TDR-025: AI assistant runtime uses the embedded OpenCode SDK in-process

- **Status:** Superseded by [TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md)
- **Date:** 2026-12-24
- **Related:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-007](TDR-007-nestjs-v12.md), [TDR-010](TDR-010-repo-layout-separate-folders.md), [TDR-017](TDR-017-local-only-deferred-hosting.md), [TDR-032](TDR-032-assistant-locked-down-agent-configuration.md)
- **Sources:** Written choice answer recorded in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (Q1 option A)

## Context
The owner chose the OpenCode SDK as the AI agent runtime for the GeoWathiq assistant. OpenCode V2 offers an embedded in-process SDK (`@opencode/sdk`, `OpenCode.create()`) that runs the OpenCode server router in memory with no HTTP listener, and a client package (`@opencode/client`) for a separate `opencode serve` process; the legacy `@opencode-ai/sdk` V1 spawns the CLI server. The project runs locally as a two-app trial delivery ([TDR-017](TDR-017-local-only-deferred-hosting.md)) with a NestJS backend ([TDR-007](TDR-007-nestjs-v12.md)), so the fewest moving parts and no extra port or process to manage is preferred.

## Options offered and your choice
**Question (2026-12-24, Q1):** How is the OpenCode SDK run inside the backend?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Embedded in-process with `@opencode/sdk` (`OpenCode.create()`) inside the NestJS process, no separate port or process | ✅ | ✅ |
| B | Backend manages a local `opencode serve` process and connects with `@opencode/client` | | |
| C | Legacy `@opencode-ai/sdk` spawning `opencode serve` (V1) | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

## Decision
The assistant uses the OpenCode V2 embedded SDK (`@opencode/sdk`, pinned to the 2.6.x line at implementation time) hosted inside the NestJS backend process.

- A single NestJS provider owns the OpenCode host lifecycle: it calls `OpenCode.create()` on application startup (lazily on first use is acceptable) and closes the host on application shutdown, following the NestJS lifecycle hooks.
- All assistant execution (sessions, prompts, events, custom tool registration) goes through the embedded SDK host; no separate `opencode serve` process, port, or HTTP listener is started by GeoWathiq.
- Custom plugins/tools for GeoWathiq are registered on the host at creation ([TDR-027](TDR-027-assistant-tools-in-process-handlers.md), [TDR-032](TDR-032-assistant-locked-down-agent-configuration.md)).
- Because `@opencode/sdk` is ESM-only and the NestJS backend compiles to CommonJS, the assistant module loads it through a dynamic `import()` behind an adapter interface, so unit tests can substitute the adapter without booting the real host.
- OpenCode configuration (model/provider, dedicated agent, credentials via environment) is loaded per [TDR-026](TDR-026-assistant-model-provider-configuration.md) and [TDR-032](TDR-032-assistant-locked-down-agent-configuration.md); no OpenCode global user config is required or modified by GeoWathiq.
- If the SDK host fails to start or a prompt fails, the error is surfaced as the assistant-unavailable error behavior of [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md); the rest of the GeoWathiq backend stays up.

## Options considered
### Option A: Embedded `@opencode/sdk` in-process (chosen)
- Pros: Single process and no extra port to manage, matching local trial delivery; no network hop between tools and backend services; SDK lifecycle follows NestJS lifecycle; same generated client API as the standalone server.
- Cons: The OpenCode runtime shares the Node process with the API, so a fatal runtime failure could affect the backend; ESM-only package must be dynamically imported from the CommonJS NestJS build; fewer battle-tested deployment examples than the standalone server.

### Option B: Local `opencode serve` + `@opencode/client`
- Pros: Process isolation (an agent crash does not take the API down); standalone server path is the documented CLI path; can be restarted independently.
- Cons: Extra child process to supervise, a local port and startup handshake to manage, and shutdown/restart complexity in local and future KSA-hosted deployments.
- Why not: The extra operational surface is not justified for the local trial delivery.

### Option C: Legacy `@opencode-ai/sdk` (V1)
- Pros: Familiar historical API; spawns the CLI server.
- Cons: V1 is superseded by the V2 SDK/client packages; starts a child process and port anyway; migration debt from day one.
- Why not: New work should target the current V2 SDK.

## Consequences
- Positive: One backend process to run; the assistant reuses the backend's DI container, services, and database pool directly.
- Negative / trade-offs we accept: The OpenCode runtime shares the API process; ESM interop needs a thin dynamic-import adapter; SDK upgrades must be tested because it is a fast-moving 2.x line.
- Follow-ups: NestJS module wiring and lifecycle in the architecture; tool registration per [TDR-027](TDR-027-assistant-tools-in-process-handlers.md)/[TDR-032](TDR-032-assistant-locked-down-agent-configuration.md); error mapping per [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md); DB design for conversations and pending actions.

## Verification
- Starting the backend starts the assistant host once and closing the app closes it cleanly without leaving listeners or processes.
- `GET /api/v1/assistant/conversations` works end to end through the embedded host and backend adapter in an integration test.
- When the SDK host is made to fail at startup (fake adapter), assistant endpoints return the [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) unavailable error while other API endpoints keep working.

## Revisit when
The embedded host proves unstable in the backend process, a hosted/multi-instance deployment is planned (OpenCode host per instance becomes costly), or the SDK requires a runtime that the NestJS Node process cannot provide.
