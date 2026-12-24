# TASK-070: Implement the assistant write-proposal tools for asset and category actions

- **Status:** Ready
- **Date:** 2026-12-24
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Kind:** Build
- **Depends on:** [TASK-067](TASK-067-assistant-pending-actions-lifecycle.md), [TASK-069](TASK-069-assistant-read-tools.md)
- **Blocked by:** None
- **Sources:** [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-051](../prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md), [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [DB-021](../DATABASE.md#db-021), [ARCH-049](../ARCHITECTURE.md#arch-049), [ARCH-050](../ARCHITECTURE.md#arch-050)
- **Touches:** backend/src/modules/assistant/tools/assistant-write-proposal.tools.ts, backend/test/assistant/tools-write-proposal/
- **Thread:** None
- **Issue:** [#178](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/178)

## What

Implement the model-callable write-proposal tools that validate a requested asset or category operation and prepare a server-side pending action with a clear summary, without ever mutating business data, and refuse all write proposals for Viewers.

**Out of scope:** Executing confirmed actions and the confirm/cancel endpoints ([TASK-068](TASK-068-assistant-pending-actions-confirm-cancel.md)); approving, confirming, cancelling, or executing pending actions from a tool or model call; photo upload/removal; registering tools on the host ([TASK-071](TASK-071-assistant-tool-bridge.md)); changing asset/category business rules.

## Why

[PRD-052](../prds/PRD-052-ai-assistant-write-confirmation.md) requires every write to be prepared as a summary with no data change and executed only after explicit confirmation bound to the exact summarized operation, and [PRD-050](../prds/PRD-050-ai-assistant-access-and-permissions.md) requires refusal of all Viewer write requests. [TDR-027](../tdrs/TDR-027-assistant-tools-in-process-handlers.md), [TDR-028](../tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), and [ARCH-050](../ARCHITECTURE.md#arch-050) require server-side enforcement with no model-accessible confirm/cancel/execute tool, using the existing services for validation and rules.

## How

1. Create `backend/src/modules/assistant/tools/assistant-write-proposal.tools.ts` with tool definitions and handlers whose names match the write-proposal tool names in the [TASK-063](TASK-063-assistant-locked-down-agent-definition.md) allowlist, covering the seven `assistant_action_type` operations in [DB-021](../DATABASE.md#db-021): asset create, asset update, asset status change, asset soft delete, category create, category update, and category delete. Build the exact target/payload/summary from validated arguments and the current data read through the existing read services.
2. Reject any call whose server-injected role is Viewer with a clear refusal message matching the role-permission wording; never create a pending action for a Viewer even if the model was manipulated into calling the tool. Also verify the server-injected user is the only actor used when preparing the proposal.
3. Validate every proposed operation against the same existing rules and services the screens use (required fields and limits, KSA location bounds, category per-language uniqueness, status rules, immutable asset number/registration date, category-in-use protection, soft-delete rules, target existence and not-deleted), without persisting any change: pre-check through the existing exported validation/service paths or read methods as needed. If validation fails, return the real reason to the model and create no pending action (or create nothing executable).
4. On a valid proposal call `AssistantPendingActionsService.createProposal` from [TASK-067](TASK-067-assistant-pending-actions-lifecycle.md) with the server-injected user id, conversation id from the turn context, action type, target id, normalized payload, and a short human-readable summary of exactly what will change; return the proposal result to the model so it can tell the user a confirmation is needed. The tool must never call any confirm/cancel/execute method, never write assets/categories, and never bypass `AssistantPendingActionsService` with a direct pending-action write.
5. Ensure no tool definition in this file or elsewhere exposes confirm, cancel, execute, approve, or bypass names, and do not log payload secrets.
6. Add deterministic tests under `backend/test/assistant/tools-write-proposal/` verifying: a System Admin call for each of the seven action types creates exactly one pending proposal via the pending-actions service and performs zero writes to assets/categories; Viewer calls are refused for all write types and create no pending action; invalid values/business-rule violations (for example deleting a category in use, invalid coordinates, duplicate category name) return the real error and create no executable pending action; model-supplied user id/role/status is ignored; a second proposal in the same conversation supersedes the first through the service; no confirm/cancel/execute tool exists and the tool file imports no asset/category repository or entity and no write method of asset/category services.
7. Run the new tests, backend type check, lint on changed files, and format check; run `sdd_check.py linkify` and `check` after recording the result.

## Acceptance criteria

- **Given** a System Admin asks the assistant to perform any of the seven asset/category actions, **When** the model calls a write-proposal tool with valid arguments, **Then** exactly one `pending` pending action is created through `AssistantPendingActionsService` with the exact operation, target, payload, and summary, and no asset or category row is created, updated, or deleted.
- **Given** a Viewer asks the assistant to add, edit, change status of, or delete an asset or category, **When** a write-proposal tool is called, **Then** it refuses with a role-permission message, creates no pending action, and changes no data.
- **Given** invalid arguments or a violation of existing business rules, **When** a write-proposal tool is called, **Then** it returns the real validation/business reason and creates no pending action that could be confirmed.
- **Given** model arguments that try to override user id, role, status, or pending-action state, **When** a tool runs, **Then** those values are ignored and the server-injected context and lifecycle rules decide the outcome.
- **Given** a previously pending proposal in the same conversation, **When** a new valid write proposal is created, **Then** the earlier one becomes `superseded` through [TASK-067](TASK-067-assistant-pending-actions-lifecycle.md) and only the new one is `pending`.
- **Given** all assistant tools, **When** inspected, **Then** none exposes confirm, cancel, execute, or approve, and write-proposal handlers cannot mutate assets or categories directly.
- **Given** the new deterministic tests, backend type check, lint on changed files, and format check, **When** they run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes

None
