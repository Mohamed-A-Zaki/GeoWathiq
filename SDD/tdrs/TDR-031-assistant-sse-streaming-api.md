# TDR-031: Assistant replies stream over SSE on the existing REST API

- **Status:** Approved
- **Date:** 2026-12-24
- **Related:** [PRD-053](../prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [PRD-055](../prds/PRD-055-ai-assistant-reply-language.md), [TDR-012](TDR-012-rest-api-openapi.md), [TDR-009](TDR-009-http-only-cookie-auth.md), [TDR-006](TDR-006-tanstack-query.md), [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md)
- **Sources:** Written choice answer recorded in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (Q6 option A)

## Context
Assistant replies are produced by the model over time. The existing app uses a REST `/api/v1` API with cookie auth and OpenAPI ([TDR-012](TDR-012-rest-api-openapi.md), [TDR-009](TDR-009-http-only-cookie-auth.md)); the frontend uses TanStack Query for server state ([TDR-006](TDR-006-tanstack-query.md)). The owner chose SSE streaming for replies so users see the answer as it is generated without adding WebSocket infrastructure.

## Options offered and your choice
**Question (2026-12-24, Q6):** How are assistant replies delivered to the UI?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | SSE streaming (`text/event-stream`) over the existing REST API and cookie auth | ✅ | ✅ |
| B | Plain request/response REST | | |
| C | WebSocket gateway | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

## Decision
Assistant endpoints live under `/api/v1/assistant` in the existing NestJS REST API and use the existing cookie session auth and CSRF behavior; sending a message streams the assistant's response with Server-Sent Events.

- **Endpoints (shape):** conversation list/create/get/rename/delete, list messages, send message (SSE response), confirm/cancel pending action (JSON), get/clear memory (JSON). Exact paths and schemas are fixed in the architecture/OpenAPI step; all are owner-scoped and require the authenticated session.
- **Send-message stream:** `POST /api/v1/assistant/conversations/:id/messages` accepts the user's text and responds with `Content-Type: text/event-stream` carrying named events: text deltas for the assistant reply, a proposal event when a write action is proposed (with summary and pending action id), a result/error event at the end, and a terminal done event. Events are separated by blank lines per SSE; each event carries JSON data.
- **Persistence before streaming:** the user message is stored before the model call; the final assistant message/events are persisted in Postgres ([TDR-029](TDR-029-assistant-postgres-source-of-truth.md)); if the client disconnects mid-stream the persisted state remains consistent and the conversation reload shows the final outcome or error.
- **Errors:** model unavailability/quota errors are delivered as an error event in the stream (with the user message retained) or as the corresponding JSON error if the stream has not started, per [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md). No automatic model retry.
- **Other actions:** rename, delete, message history, memory summary/clear, and pending-action confirm/cancel are regular JSON REST calls (no SSE needed).
- **Frontend:** the chat page reads/writes through the existing API client and TanStack Query; streaming uses `fetch` with a streaming body reader or `EventSource` where a GET stream is used; no new WebSocket dependency; multi-user isolation and auth follow the cookie session.
- **Concurrency:** a conversation processes one in-flight turn at a time; a second send while a turn is running in the same conversation is rejected with a clear conflict response (UI disables send while streaming).

## Options considered
### Option A: SSE streaming over REST (chosen)
- Pros: Works with the existing cookie-authenticated REST API and proxy; simple server implementation over the in-process OpenCode event stream; progressive rendering with plain HTTP; no new protocol dependency; graceful degradation to persisted messages on reconnect.
- Cons: One-way server-to-client only (sufficient here); needs careful handling of proxy buffering, client disconnects, and stream error events; OpenAPI documentation of streams is limited.

### Option B: Plain request/response
- Pros: Simplest server and client; easy OpenAPI and tests.
- Cons: No progressive feedback; long tool-using turns risk gateway/request timeouts and feel unresponsive on the free model.
- Why not: Streaming gives a much better chat experience at little added cost.

### Option C: WebSocket gateway
- Pros: Bidirectional real-time channel; familiar for chat.
- Cons: New protocol, auth handshake, CSRF/origin handling, connection state, and proxy configuration; more complexity than the one-way streaming needed.

## Consequences
- Positive: Streaming fits the existing REST/cookie architecture; no new real-time infrastructure.
- Negative / trade-offs we accept: Streaming endpoints need dedicated tests and careful abort/cleanup handling; proxy/compression configuration must not buffer SSE.
- Follow-ups: SSE contract and OpenAPI notes in the architecture step; frontend streaming hook and chat UI in the design-system step; e2e test for incremental text and terminal error events.

## Verification
- Sending a message returns `text/event-stream` and delivers text delta events followed by a terminal event; the assembled text equals the stored assistant message.
- A write proposal arrives as a proposal event with the pending action id and does not change business data.
- A model failure produces an error event (when the stream started) or an error JSON response, with the user message persisted and no action executed.
- Rename, delete, memory, and confirm/cancel endpoints return JSON and enforce owner-only access.
- No WebSocket server or dependency is added.

## Revisit when
Bidirectional live collaboration or server-initiated push across conversations is needed, or proxy/hosting constraints make SSE unworkable.
