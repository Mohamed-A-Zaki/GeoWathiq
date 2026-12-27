# Owner answer - AI assistant turn hang: OpenCode host wiring and event-loss Fix - 2026-12-25

- **Status:** Recorded
- **Date:** 2026-12-25
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Chat report of a live failed assistant turn (`POST /api/v1/assistant/conversations` stays pending for minutes), followed by written choice answers in a structured choice prompt in the OpenCode session after reproduction and root-cause isolation
- **Related:** [Tasks](../tasks/README.md), [TASK-081](../tasks/TASK-081-assistant-live-model-tests.md), [TASK-062](../tasks/TASK-062-assistant-opencode-host-adapter.md), [TASK-071](../tasks/TASK-071-assistant-tool-bridge.md), [TASK-072](../tasks/TASK-072-assistant-turn-orchestration.md), [TASK-073](../tasks/TASK-073-assistant-sse-messages-endpoint.md), [TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md), [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md), [ARCH-047](../ARCHITECTURE.md#arch-047), [ARCH-048](../ARCHITECTURE.md#arch-048), [ARCH-050](../ARCHITECTURE.md#arch-050), [ARCH-055](../ARCHITECTURE.md#arch-055), [ARCH-063](../ARCHITECTURE.md#arch-063)
- **Baseline:** v2

> A recommendation is not a decision. The answer below is the owner's written choice for routing the confirmed assistant turn hang. Option A on Q1 creates one Fix task, [TASK-084](../tasks/TASK-084-assistant-host-wiring-and-event-delivery-fix.md), owning the OpenCode host adapter and the SSE controller listener cleanup.

## Reported problem

On the running app, sending a message to the AI assistant leaves the turn pending for minutes with no reply; the browser Network panel shows `POST /api/v1/assistant/conversations` pending. Reproduction against the running backend showed that the first request after startup terminates with an SSE `error` followed by `done`, while every subsequent request writes HTTP 200 headers and a single `server.connected` chunk and then never sends a terminal event until the client aborts.

## Confirmed causes

1. **Host wiring defect (also recorded in the [TASK-081](../tasks/TASK-081-assistant-live-model-tests.md) blocker):** `OpenCodeHostAdapter.createHost()` passes only `model` and `providers.opencode.settings.apiKey` to `OpenCode.create()`. No locked-down `assistant` agent (`agents.assistant` with the code-owned instructions and permissions, plus `default_agent: 'assistant'`) and no GeoWathiq tool plugin are configured; an agent request fails with `Agent not found: "assistant"`. `prompt()` forwards only tool names and context as metadata (the handlers never reach the host), and `rebuildSession()` passes the transcript only as `metadata.geoWathiq.transcript` instead of seeding the rebuilt session.
2. **Event-loss race (newly proven):** `AssistantTurnService` calls `hostAdapter.prompt()` and only then calls `hostAdapter.subscribe()`. The OpenCode SDK event subscription does not replay events, so a `session.execution.failed` (or other terminal) event emitted during the prompt call is lost; the turn generator then waits forever for `session.idle` and the HTTP response never ends. The SDK also tears down the shared event connection when the last subscriber leaves, so per-turn subscriptions with request/signal cancellation cannot be the delivery mechanism.
3. **SSE listener cleanup defect:** `AssistantSseController.runTurnStream` registers anonymous `close`/`aborted` wrapper listeners, while `detachListeners` removes different function references (`abortIfDisconnected`, `onRequestAborted`), so the disconnect listeners are never detached and repeated requests accumulate them.

## Questions

1. **Routing:** how should the confirmed host wiring and event-delivery defects be handled?

## Options offered and your choice

### Q1 - Routing

| # | Option | Your choice |
|---|---|---|
| A | Create one Fix task ([TASK-084](../tasks/TASK-084-assistant-host-wiring-and-event-delivery-fix.md)) owning the embedded OpenCode host adapter (locked-down agent config, in-process tool plugin, rebuilt-transcript seeding, persistent host-level event pump with per-session queues) and the SSE controller listener cleanup, then implement and verify it; [TASK-081](../tasks/TASK-081-assistant-live-model-tests.md) stays `Blocked` until the wiring is proven live (Recommended) | x |
| B | Create a Fix task for the event pump only and leave host wiring to a separate task | |
| C | Leave both defects recorded in the [TASK-081](../tasks/TASK-081-assistant-live-model-tests.md) blocker only; do not create a Fix task or change code | |
| D | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-25 in a structured choice prompt in the OpenCode session. Recorded as [TASK-084](../tasks/TASK-084-assistant-host-wiring-and-event-delivery-fix.md) in [FEAT-005](../features/FEAT-005-ai-assistant.md).

## Triage

- Both confirmed causes are code defects against already-approved decisions ([TDR-025](../tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), [TDR-031](../tdrs/TDR-031-assistant-sse-streaming-api.md), [TDR-032](../tdrs/TDR-032-assistant-locked-down-agent-configuration.md), [ARCH-047](../ARCHITECTURE.md#arch-047), [ARCH-048](../ARCHITECTURE.md#arch-048), [ARCH-050](../ARCHITECTURE.md#arch-050), [ARCH-055](../ARCHITECTURE.md#arch-055), [ARCH-063](../ARCHITECTURE.md#arch-063)): no spec change is needed. The fix is routed as the Fix task [TASK-084](../tasks/TASK-084-assistant-host-wiring-and-event-delivery-fix.md); [TASK-081](../tasks/TASK-081-assistant-live-model-tests.md) remains `Blocked` until the production host wiring passes live verification.
