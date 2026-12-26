# TDR-035: GeoWathiq assistant tools stay in-process handlers invoked from the local OpenCode server through a loopback bridge plugin

- **Status:** Superseded by [TDR-041](TDR-041-assistant-in-process-function-calling-tools.md)
- **Date:** 2026-12-25
- **Related:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-054](../prds/PRD-054-ai-assistant-shared-memory.md), [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [TDR-017](TDR-017-local-only-deferred-hosting.md), [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-026](TDR-026-assistant-model-provider-configuration.md), [TDR-027](TDR-027-assistant-tools-in-process-handlers.md), [TDR-028](TDR-028-assistant-server-side-pending-action-confirmation.md), [TDR-030](TDR-030-assistant-shared-memory-summary.md), [TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md), [TDR-036](TDR-036-assistant-model-provider-env-for-local-serve.md), [TDR-037](TDR-037-assistant-locked-down-agent-local-serve.md)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-25-assistant-local-opencode-runtime.md](../open-questions/ANSWERS-2026-12-25-assistant-local-opencode-runtime.md) (Q3 option A) and the tool placement decision in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (Q3 option A, carried forward)
- **Supersedes:** [TDR-027](TDR-027-assistant-tools-in-process-handlers.md)

## Context
The assistant's tools were approved as in-process NestJS handlers over the existing `assets`, `categories`, `dashboard`, and assistant services with server-injected user context ([TDR-027](TDR-027-assistant-tools-in-process-handlers.md)). That decision assumed the embedded SDK host registered the tool handlers directly inside the NestJS process. The runtime now moves to a backend-supervised local `opencode serve` reached through `@opencode/client` ([TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md)), so the agent and its tool loop execute in a separate process.

The backend still owns all business rules, authorization, pending-action confirmation ([TDR-028](TDR-028-assistant-server-side-pending-action-confirmation.md)), memory tools ([TDR-030](TDR-030-assistant-shared-memory-summary.md)), and technical logging ([PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md)). The tool handlers must not be duplicated inside the OpenCode server, and the server must not receive database credentials or user sessions. The owner chose a local OpenCode plugin that forwards tool calls to a backend-internal loopback HTTP endpoint using a short-lived per-turn token ([Q3 in the 2026-12-25 answers](../open-questions/ANSWERS-2026-12-25-assistant-local-opencode-runtime.md) option A).

## Options offered and your choice

### Q3 (2026-12-25): How do the GeoWathiq read/write-proposal tools reach the agent running inside `opencode serve`?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Local OpenCode plugin loaded into `opencode serve` calls a backend-internal loopback HTTP endpoint with a short-lived per-turn token; tool handlers remain in-process NestJS handlers with the existing permissions and pending actions | ✅ | ✅ |
| B | The backend hosts an MCP server with the same tools and `opencode serve` connects as an MCP client | | |
| C | Re-implement the tools as an in-server plugin without calling back to the backend | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-25. The handler placement from the 2026-12-24 Q3 option A (in-process NestJS handlers over existing services, not public REST or a separate tool service) is carried forward unchanged.

## Decision
The assistant's read, write-proposal, and memory tools remain in-process NestJS handlers over the existing services, and the external OpenCode server invokes them through a GeoWathiq-owned local plugin and an authenticated loopback bridge into the backend.

- **Handler placement:** tool handlers live under `backend/src/modules/assistant/tools/` and delegate to the exported services of `assets`, `categories`, and `dashboard` and to assistant services, exactly as [TDR-027](TDR-027-assistant-tools-in-process-handlers.md) decided. No business rule, SQL query, or pending-action logic moves into the OpenCode server or the plugin.
- **Bridge plugin:** GeoWathiq owns a small local OpenCode plugin loaded by the child `opencode serve` process through the server configuration provided by the backend ([TDR-034](TDR-034-assistant-local-opencode-serve-runtime.md)); the user's global OpenCode config is not modified. The plugin registers only the allowlisted GeoWathiq tool names and schemas from [TDR-032](TDR-032-assistant-locked-down-agent-configuration.md)/[TDR-037](TDR-037-assistant-locked-down-agent-local-serve.md), accepts a tool call from the model, and forwards the tool name, arguments, and the turn's bridge token to the backend over loopback HTTP.
- **Turn binding and token:** for each prompt turn the backend creates an unguessable, cryptographically random, short-lived single-turn bridge token bound server-side to the acting user id and role, conversation id, OpenCode session id, and the turn's tool context and allowlist. The token is supplied only in the prompt turn metadata to the server (not logged, not persisted, not placed in model-visible arguments), and expires when the turn ends, is aborted, or times out. The loopback endpoint accepts only requests carrying a valid, unexpired, matching token; a missing, invalid, expired, reused, or mismatched token is rejected without running any handler.
- **Server-injected context:** handlers derive the acting user, role, conversation, and request metadata exclusively from the server-side turn binding. Model-supplied arguments can never set or change the acting user or the tool allowlist; such arguments are ignored or rejected, consistent with [TDR-027](TDR-027-assistant-tools-in-process-handlers.md) and [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md).
- **Internal endpoint boundary:** the bridge endpoint is backend-owned, reachable only over loopback, carries no cookie-based end-user auth, is not part of the public `/api/v1` REST contract or OpenAPI, and does not accept requests from non-loopback clients. Request and response payloads are size-limited and schema-validated; the bridge is unavailable outside an active assistant turn.
- **Tool behavior carried forward:** read tools return the same data as the existing services under the user's visibility and never return credentials, session data, or other users' data; write-proposal tools validate against existing service rules, create only a pending action for confirmation ([TDR-028](TDR-028-assistant-server-side-pending-action-confirmation.md)), and never mutate data directly; Viewer write tools refuse; tool execution logs the structured assistant-source entry required by [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md); photo upload/removal remains outside the tool catalog.
- **Failure handling:** a handler error or rule refusal returns a structured error result to the model so the assistant can report it; a bridge timeout, expired token, or duplicate callback returns a structured error and executes nothing. A repeated callback for the same turn and tool call is not executed twice, so a retry cannot create duplicate pending actions.
- **Cleanup:** turn bindings and tokens are kept in backend memory only and are discarded when the turn completes, is aborted, or expires; no token or bridge credential is written to logs or the database.
- **Tool list is the single source:** the plugin schemas, the agent allowlist ([TDR-032](TDR-032-assistant-locked-down-agent-configuration.md)/[TDR-037](TDR-037-assistant-locked-down-agent-local-serve.md)), and the NestJS handler map are generated from or checked against one code-owned tool catalog so the three cannot drift silently.

## Options considered
### Option A: Local OpenCode plugin + authenticated loopback HTTP bridge (chosen)
- Pros: keeps all handlers, validation, authorization, pending-action logic, and logging in the existing NestJS services; the OpenCode server holds no database credentials or user sessions; one narrow, authenticated channel; easy to test handlers with the existing unit/integration style; works with the locked-down agent because tools are the same custom tools as before.
- Cons: adds an internal loopback endpoint, token issuance/validation, turn-context lifecycle, and a plugin artifact that must be loaded into the child server; an extra HTTP hop and serialization for each tool call; the OpenCode plugin API is an additional compatibility surface to track; debugging spans two processes.

### Option B: MCP server hosted by the backend
- Pros: standardized tool protocol; tools could be reused by external MCP clients; clear process boundary.
- Cons: adds an MCP server, transport/auth configuration, and MCP client wiring in the locked-down agent, while [TDR-032](TDR-032-assistant-locked-down-agent-configuration.md) disables MCP and other built-in tools; a heavier surface than needed for a small fixed local catalog; still requires per-turn user context and token binding.
- Why not: more protocol and configuration surface for no reuse requirement in the local trial.

### Option C: Re-implement tools inside the OpenCode server plugin
- Pros: fewest hops; no internal endpoint or token flow.
- Cons: duplicates business rules, authorization, and pending-action creation; would require database or backend credentials in the server process; risks divergence from the screens and existing services; contradicts the reuse rule of [TDR-027](TDR-027-assistant-tools-in-process-handlers.md).
- Why not: unacceptable duplication and security exposure.

## Consequences
- Positive: the existing tool handlers and all product rules remain the single implementation; the external server stays a model/tool orchestrator with no data access of its own; tool behavior, enablement, and auditing remain in process.
- Negative / trade-offs we accept: an authenticated internal loopback endpoint and per-turn token lifecycle become part of the assistant module; tool calls cross a process boundary with extra latency and serialization; loading a local plugin into the server ties the assistant to OpenCode's plugin loading/config surface; failures now include bridge timeouts and token expiry.
- Follow-ups: architecture rules for the assistant module and tool bridge (`ARCH-047`, `ARCH-049`, `ARCH-050` and related) must be updated; tool bridge tests must cover token binding, loopback-only reachability, duplicate callbacks, and Viewer refusal; task planning adds the plugin, bridge endpoint, and tool catalog sync.

## Verification
- Integration tests call every read tool through the bridge for each role and confirm results match the equivalent service/REST output for the same user, including exclusion of soft-deleted assets and no secret fields.
- A write-proposal tool called for a Viewer through the bridge returns a refusal and creates no pending action; for a System Admin it creates only a pending action and leaves asset/category tables unchanged; repeating the same callback does not create a second pending action.
- Requests with a missing, invalid, expired, reused, or cross-session/cross-user token are rejected and execute no handler; a model-supplied user id cannot change the acting user; tokens do not appear in logs, error bodies, or persisted records.
- The bridge endpoint is unreachable from a non-loopback client and is absent from the public OpenAPI document; the plugin exposes only the allowlisted GeoWathiq tool names and built-in tools remain unavailable.
- A live assistant turn that invokes a tool succeeds end to end against the supervised local server.

## Revisit when
GeoWathiq needs to share tools with external MCP clients, the tool catalog grows large enough to justify a separate contract service, OpenCode changes how plugins/prompt metadata reach tools, or the loopback bridge proves too costly or fragile and a different in-process integration is approved.
