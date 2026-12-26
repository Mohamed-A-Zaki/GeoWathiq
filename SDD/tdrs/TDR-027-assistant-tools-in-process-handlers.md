# TDR-027: AI assistant tools are in-process NestJS handlers over existing services

- **Status:** Superseded by [TDR-035](TDR-035-assistant-tools-loopback-bridge.md)
- **Date:** 2026-12-24
- **Related:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [TDR-007](TDR-007-nestjs-v12.md), [TDR-012](TDR-012-rest-api-openapi.md), [TDR-025](TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-028](TDR-028-assistant-server-side-pending-action-confirmation.md)
- **Sources:** Written choice answer recorded in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (Q3 option A)

## Context
The owner specified that the assistant does not change the database directly; it works through tools/functions that call the backend. The existing backend already holds the asset, category, dashboard, map, audit, and authorization rules in NestJS services ([TDR-007](TDR-007-nestjs-v12.md)). The tools could call those services in-process or loop back over HTTP to the public REST API; the owner chose in-process handlers to reuse the same rules and user context without an HTTP round trip.

## Options offered and your choice
**Question (2026-12-24, Q3):** How do the assistant tools call the backend?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | In-process NestJS tool handlers calling the existing services directly with server-injected user context | ✅ | ✅ |
| B | Tools call the public REST API over HTTP with the user's session cookie | | |
| C | Separate MCP server | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

## Decision
The assistant's tools are in-process NestJS handlers registered with the OpenCode SDK, and they delegate to the existing application services under the signed-in user's identity.

- **Tool context:** each conversation turn binds a server-side tool context containing the authenticated user's id and role, the conversation id, and request metadata. Tool handlers take the acting user from this server-side context, never from model-supplied arguments; a model cannot impersonate or switch users.
- **Read tools:** answer questions from existing services/repositories for non-deleted assets, categories, dashboard indicators, and map/location data within the user's visibility ([PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md)). They never return password hashes, session data, or other users' account data.
- **Write tools:** for asset add/edit/status change/soft delete and category add/edit/delete, the tool does not mutate data directly. It validates the requested operation against the existing service rules, records a pending action, and returns the proposal summary to the model so it can present it for confirmation ([PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [TDR-028](TDR-028-assistant-server-side-pending-action-confirmation.md)). For a Viewer, write tools refuse the request per [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md).
- **Shared rules:** tools reuse the same validation, business rules, soft-delete semantics, and logging facility as the screens; they do not duplicate SQL or re-implement business rules. Executed writes write a structured technical/security log entry with the acting user id, action, entity and identifier, outcome, timestamp, and the assistant source marker ([PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md)); no business audit table is added.
- **Tool catalog:** read tools cover assets (search/list by filters, get details), categories, dashboard indicators, and map/location data; write-proposal tools cover the asset and category mutations listed above. Photo upload/removal is not a tool ([PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md)).
- **Failure handling:** a tool error or rule rejection returns a structured error result to the model so the assistant can report the failure in the conversation; no partial write is presented as success.

## Options considered
### Option A: In-process NestJS handlers (chosen)
- Pros: Reuses existing services, authorization, validation, and audit directly; no HTTP auth/cookie forwarding; no network hop; typed interfaces in one codebase; easy to test with mocked services.
- Cons: Tools run in the same process as the API (shared failure domain); must be careful to keep the tool layer thin so business rules stay in the existing services.

### Option B: Tools calling the public REST API over HTTP
- Pros: Enforces the public API contract as the single entry point; tools stay decoupled from internal services.
- Cons: Requires forwarding the user's session/cookie to loopback HTTP, duplicate authorization checks, and error mapping; extra latency and failure modes; harder to bind server-side context.

### Option C: Separate MCP server
- Pros: Tool server can evolve or be reused independently; clear process boundary.
- Cons: Additional service, transport, deployment, and auth surface for the local trial; over-engineered for a small fixed tool catalog.

## Consequences
- Positive: The assistant acts with exactly the same rules and permissions as the user; the tool layer is small and reuses existing services.
- Negative / trade-offs we accept: The tool layer is coupled to backend service APIs; changes to services need tool tests updated; tool handlers must be audited for data exposure.
- Follow-ups: Tool handler module in the architecture; pending action entity in the database design; assistant source marker in the structured technical/security log entry; tests for Viewer refusal and rule failures.

## Verification
- Integration tests call each read tool for each role and confirm results match the equivalent REST endpoints for the same user (including exclusion of soft-deleted assets).
- A write-proposal tool called for a Viewer returns a refusal and creates no pending action or data change.
- A write-proposal tool called for a System Admin creates a pending action only; the asset/category tables are unchanged until confirmation.
- A tool call with a model-supplied user id parameter cannot change the acting user; handlers ignore/reject such arguments.

## Revisit when
The assistant needs to run as a separate service, tools should be shared with external MCP clients, or the tool catalog grows large enough to justify a separate contract layer.
