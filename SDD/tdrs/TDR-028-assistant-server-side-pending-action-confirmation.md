# TDR-028: Write-action confirmation uses a server-side pending action bound to the conversation

- **Status:** Approved
- **Date:** 2026-12-24
- **Related:** [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [TDR-012](TDR-012-rest-api-openapi.md), [TDR-013](TDR-013-typeorm-migrations.md), [TDR-027](TDR-027-assistant-tools-in-process-handlers.md)
- **Sources:** Written choice answer recorded in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (Q4 option A)

## Context
[PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md) requires the assistant to present a summary of every write action and execute it only on explicit user confirmation, with a confirmation bound to the exact summarized operation. Trusting the model to interpret a text "yes" or keeping the pending operation only in browser state would be fragile and unsafe. The owner chose a server-side pending action record with dedicated confirm/cancel endpoints.

## Options offered and your choice
**Question (2026-12-24, Q4):** How is the write-action confirmation implemented?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Server-side pending action in Postgres bound to the conversation; write tools only create the pending action; dedicated confirm/cancel endpoints execute through the existing services | ✅ | ✅ |
| B | Confirmation through conversation text parsed by the server | | |
| C | Pending action kept client-side and posted to the API on confirm | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

## Decision
Every proposed write action is stored as a server-side pending action record, and execution happens only through an explicit confirm endpoint.

- **Proposal:** a write tool validates the request and creates a pending action row (id, conversation id, user id, operation type, target entity/id when applicable, validated payload, human-readable summary, status `pending`, timestamps) and returns a summary to the model for display. No business data changes at proposal time.
- **Confirmation API:** `POST /api/v1/assistant/conversations/:conversationId/pending-actions/:pendingActionId/confirm` and `.../cancel` under existing cookie auth and CSRF protections; only the owner of the conversation can act on it.
- **Confirm:** executes the operation through the same existing NestJS services used by the screens, inside a database transaction that also marks the pending action `confirmed` with the result; writes a structured technical/security log entry with the acting user id, action, entity and identifier, outcome, timestamp, and the assistant source marker ([PRD-058](../prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md)); returns the actual result. If the service rejects it (rule/validation failure), the transaction rolls back, no business data changes, the pending action records the failure outcome, and the failure is reported in the conversation ([PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md)).
- **Cancel:** marks the pending action `cancelled`; nothing changes; the cancellation is recorded in the conversation.
- **Single-use and superseding:** a pending action can transition only from `pending` to an executed or cancelled terminal state (atomic conditional update), so a double click or retry cannot execute twice. When a new proposal is created in the same conversation, older still-pending proposals in that conversation are marked `superseded` and can no longer be confirmed. An unrelated later message does not confirm a pending action ([PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-056](../prds/PRD-056-ai-assistant-error-and-unavailable-model.md)).
- **Model cannot execute:** no tool exposed to the model can confirm, cancel, or execute a pending action; those endpoints are reachable only by the authenticated user's UI actions.
- **Expiry:** pending actions older than a configured short lifetime (default 30 minutes, environment-configurable) are treated as expired and cannot be confirmed; the user is asked to request the action again. Expired/superseded/cancelled actions are rejected with a clear error.
- **Chat timeline:** the proposal summary, the user's confirm/cancel action, and the result are stored as conversation messages/events so reopening the chat shows the full history.

## Options considered
### Option A: Server-side pending action (chosen)
- Pros: Confirmation is an explicit user HTTP action, not a model interpretation; bound to the exact validated payload and user; single-use and auditable; survives page reloads; model cannot self-confirm.
- Cons: Adds a table and three endpoints to build and test; pending actions need lifecycle cleanup (superseding/expiry); UI must render the pending card and call confirm/cancel.

### Option B: Confirmation parsed from conversation text
- Pros: No extra UI card or endpoints; natural chat flow.
- Cons: Ambiguous and unsafe (a "yes" may refer to something else, prompt injection could confirm), hard to bind to the exact payload, poor auditability.
- Why not: Violates the explicit-confirmation intent of [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md).

### Option C: Pending action kept client-side
- Pros: No pending-action table; frontend already holds the payload.
- Cons: Client can tamper with the payload before confirming, state is lost on reload, server cannot prevent replay or execute exactly the summarized validated operation.

## Consequences
- Positive: Deterministic, single-use, owner-scoped write execution; clean audit trail; model cannot mutate data on its own.
- Negative / trade-offs we accept: More moving parts (entity, endpoints, UI states, expiry); the proposal payload must be validated against current data at confirm time (data may have changed) and may fail cleanly.
- Follow-ups: Database design entity and indexes; REST endpoints in OpenAPI; conversation message types for proposal/result; frontend confirm/cancel card in the design-system step.

## Verification
- Proposing a write action creates a `pending` row and leaves assets/categories unchanged; confirming executes exactly that operation once and records the structured technical/security log entry with the assistant source.
- Calling confirm twice (or concurrently) executes once; the second call is rejected with a conflict/not-pending error.
- Cancelling leaves data unchanged; confirming a cancelled, superseded, or expired action is rejected.
- A Viewer or another user calling confirm/cancel on someone else's pending action is rejected with 403/404 and no data change.
- A confirmed operation that fails business validation rolls back and reports the error without marking the action succeeded.

## Revisit when
Multi-step or batch operations need confirmation as a group, or conversation threads are shared/collaborative so more than one user may act on a proposal.
