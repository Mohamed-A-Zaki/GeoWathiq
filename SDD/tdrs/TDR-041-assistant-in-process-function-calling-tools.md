# TDR-041: GeoWathiq assistant tools stay in-process handlers invoked through OpenAI-compatible function calling

- **Status:** Approved
- **Date:** 2026-12-26
- **Related:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [TDR-017](TDR-017-local-only-deferred-hosting.md), [TDR-027](TDR-027-assistant-tools-in-process-handlers.md), [TDR-028](TDR-028-assistant-server-side-pending-action-confirmation.md), [TDR-030](TDR-030-assistant-shared-memory-summary.md), [TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-035](TDR-035-assistant-tools-loopback-bridge.md), [TDR-037](TDR-037-assistant-locked-down-agent-local-serve.md), [TDR-040](TDR-040-assistant-groq-direct-openai-compatible-runtime.md), [TDR-042](TDR-042-assistant-backend-owned-locked-down-agent-groq.md), [ARCH-072](../ARCHITECTURE.md#arch-072)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md](../open-questions/ANSWERS-2026-12-26-assistant-groq-direct-openai-compatible.md) (Q2 option C, direct backend calls) carrying forward the in-process handler placement chosen in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (Q3 option A)
- **Supersedes:** [TDR-035](TDR-035-assistant-tools-loopback-bridge.md)

## Context
The assistant's tools were approved as in-process NestJS handlers over the existing `assets`, `categories`, `dashboard`, and assistant services with server-injected user context ([TDR-027](TDR-027-assistant-tools-in-process-handlers.md)). When the runtime moved to a separate local `opencode serve` process, [TDR-035](TDR-035-assistant-tools-loopback-bridge.md) forwarded tool calls from a GeoWathiq OpenCode plugin to the backend through an authenticated loopback HTTP bridge with per-turn tokens. The owner has now chosen to call Groq Cloud directly from the backend ([TDR-040](TDR-040-assistant-groq-direct-openai-compatible-runtime.md)), so there is no separate server or plugin process and the loopback bridge is no longer needed; the model and the tool handlers execute in the same NestJS process.

The business rules do not change: all authorization, role and ownership checks, pending-action creation ([TDR-028](TDR-028-assistant-server-side-pending-action-confirmation.md)), memory tools ([TDR-030](TDR-030-assistant-shared-memory-summary.md)), and technical logging ([PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md)) remain in the backend services and tool handlers, and the model never receives database credentials or user sessions.

## Options offered and your choice

### Q2 (2026-12-26): How does the backend connect to Groq? (tool execution follows from the chosen runtime)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | OpenCode + custom Groq provider — keep the local `opencode serve` runtime and the loopback bridge plugin | ✅ | |
| B | OpenCode built-in Groq provider — keep the local server and bridge | | |
| C | Call Groq directly from the backend — tools are offered to the model as OpenAI-compatible function-calling tools and executed in-process, retiring the loopback bridge and plugin | | ✅ |
| D | Not decided yet | | |

**Outcome:** Approved: option C chosen on 2026-12-26 in writing; in-process handler placement (2026-12-24 Q3 option A) is carried forward unchanged.

## Decision
The assistant's read, write-proposal, and memory tools remain in-process NestJS handlers under `backend/src/modules/assistant/tools/`, and the backend exposes only the allowlisted tools to Groq through OpenAI-compatible function calling and executes the returned tool calls itself in process.

- **Handler placement:** tool handlers live under `backend/src/modules/assistant/tools/` and delegate to the exported services of `assets`, `categories`, and `dashboard` and to assistant services. No business rule, SQL query, or pending-action logic is duplicated in the model adapter or prompt. The existing `AssistantToolCatalog` (or its renamed equivalent) remains the single code-owned source for tool names, descriptions, parameter schemas, and allowlist; the Groq request's `tools` array and the in-process handler map are generated from or checked against that catalog so they cannot drift silently.
- **Function-calling loop:** each turn sends the allowlisted tool definitions in OpenAI-compatible `tools: [{ type: 'function', function: { name, description, parameters } }]` form with `tool_choice: 'auto'`. When the streamed completion returns `tool_calls`, the backend invokes the matching in-process handler with parsed JSON arguments and the server-side turn context, appends the assistant tool-call message and a `tool` role result message (`tool_call_id`) to the request messages, and calls Groq again, repeating within a bounded maximum number of tool rounds per turn. When the model returns ordinary assistant text, deltas stream to the client as today. If the bound is exceeded, the turn ends with the safe assistant error behavior of [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md).
- **No bridge, plugin, listener, or turn token:** the OpenCode bridge plugin, the loopback bridge listener, the bridge dispatcher, and the per-turn bridge token service are retired and removed from the assistant module, backend build assets, OpenAPI-irrelevant internals, and tests. No internal HTTP listener, WebSocket, SSE tool channel, or token handshake exists for tool calls; the public `/api/v1` surface is unchanged.
- **Server-injected context:** handlers derive the acting user id, role, conversation id, request metadata, and tool allowlist exclusively from the server-side turn context passed by the turn service. Model-supplied tool arguments can never set or change the acting user, role, conversation, or allowed tool set; unknown or non-allowlisted tool names, malformed JSON arguments, and schema-invalid arguments are rejected with a structured tool error result and execute nothing, consistent with [TDR-027](TDR-027-assistant-tools-in-process-handlers.md) and [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md).
- **Tool behavior carried forward:** read tools return the same data as the existing services under the user's visibility and never return credentials, session data, or other users' data; write-proposal tools validate against existing service rules, create only a pending action for confirmation ([TDR-028](TDR-028-assistant-server-side-pending-action-confirmation.md)), and never mutate data directly; Viewer write tools refuse; tool execution logs the structured assistant-source entry required by [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md); photo upload/removal remains outside the tool catalog; no model-exposed tool can confirm, cancel, or execute a pending action.
- **Failure handling and duplicate protection:** a handler error or rule refusal returns a structured error result to the model so the assistant can report it without claiming success; a provider failure during a tool round maps to the assistant unavailable/turn-failed behavior with no automatic retry and no fake reply. Tool calls are identified by the provider's `tool_call_id`; a repeated/duplicate completion for the same tool call id executes the handler at most once and write-proposal creation remains idempotent per turn so a retry cannot create duplicate pending actions.
- **Cleanup and secrets:** tool turn state lives in backend memory only and is discarded when the turn completes, aborts, or times out; no tool credential or token is written to logs or the database, and the `GROQ_API_KEY` of [TDR-040](TDR-040-assistant-groq-direct-openai-compatible-runtime.md) is handled only by the Groq adapter as specified there.

## Options considered
### Option C of Q2: OpenAI-compatible function calling executed in process (chosen)
- Pros: no second process, no loopback listener, no plugin asset, no per-turn token transport, and no extra HTTP hop; handlers, validation, authorization, pending-action logic, and logging stay in the existing NestJS services; standard OpenAI-compatible function-calling shape is documented by Groq; easy to test deterministically with a stubbed HTTP transport; the strongest reduction in moving parts after removing OpenCode.
- Cons: tool calls must be executed and looped by backend code, including message reconstruction, streaming `tool_calls` assembly, round limits, and duplicate protection; tool schemas must be kept valid for the OpenAI-compatible format; the backend's own prompt/context becomes the only guardrail around which tools are offered (enforced by only sending allowlisted tools and by rejecting anything else server-side).

### Option A/B of Q2 (rejected): Keep the local OpenCode server and the loopback bridge plugin
- Pros: the bridge and plugin already exist from the local runtime work and would only need a custom or built-in Groq provider configuration.
- Cons: keeps child-process supervision, isolated runtime home/workspace, plugin compatibility, internal listener, and per-turn token machinery for no product benefit; the owner explicitly chose direct backend calls.
- Why not: the owner chose to retire OpenCode and call Groq directly.

### Alternative considered: MCP server or a separate tool service
- Pros: a standardized tool protocol reusable by other clients.
- Cons: adds a server, transport, authentication, and client wiring for a small fixed catalog with no sharing requirement in the local trial; still needs per-turn context binding.
- Why not: unnecessary protocol surface; in-process function calling is simpler and stays within the approved handler placement.

## Consequences
- Positive: tool handlers remain the single implementation of product rules; no internal loopback endpoint, plugin, bridge token, or token lifecycle remains; tool calls execute in the same request/turn context as the conversation service; deterministic tests can stub the Groq HTTP transport and drive tool-call turns directly.
- Negative / trade-offs we accept: the Groq adapter and turn service gain the function-calling loop complexity (streaming tool-call delta assembly, bounded rounds, duplicate guard); OpenAI-compatible tool schema behavior must be tested against Groq; the existing bridge/plugin/token tests are removed rather than maintained.
- Follow-ups: retire `modules/assistant/opencode/bridge/`, `modules/assistant/opencode/plugin/`, the bridge dispatcher/listener, turn token service, and their tests in [TASK-093](../tasks/TASK-093-assistant-direct-groq-runtime-swap.md); keep and update tool-catalog and handler tests; update architecture rules ([ARCH-072](../ARCHITECTURE.md#arch-072)); verify live tool usage in [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md).

## Verification
- Deterministic tests stub the Groq HTTP transport and verify that each turn's request `tools` array contains exactly the allowlisted tool names from the catalog (no confirm/cancel/execute tool), and that a model `tool_calls` response executes the matching in-process handler with server-injected context and sends the `tool` result back in the next request.
- Integration-style deterministic tests call every read tool through the tool loop for each role and confirm results match the equivalent service/REST output for the same user, including exclusion of soft-deleted assets and no secret fields; a write-proposal tool for a Viewer returns a refusal and creates no pending action; for a System Admin it creates only a pending action and leaves asset/category tables unchanged; a repeated `tool_call_id` does not create a second pending action.
- Requests or model outputs with unknown tool names, malformed JSON, schema-invalid arguments, or attempts to pass a user id/role in arguments are rejected with a structured tool error and execute no handler as another user; exceeding the tool-round limit ends the turn with the safe [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md) error.
- No loopback tool listener, bridge plugin, bridge token service, or `opencode` bridge/plugin asset remains in the assistant module, build, or tests; the public OpenAPI document is unchanged.
- A live assistant turn that invokes a read tool and a write-proposal tool succeeds end to end against the real Groq API in the live suite of [TASK-091](../tasks/TASK-091-assistant-live-model-tests-local-serve.md).

## Revisit when
GeoWathiq needs to share tools with external MCP clients, the tool catalog grows large enough to justify a separate tool service, Groq changes its OpenAI-compatible function-calling format, or the in-process tool loop proves too constrained and a different tool integration is approved.
