# PRD-057: AI assistant action audit logging

- **Status:** Superseded by [PRD-058](PRD-058-ai-assistant-action-logging-in-technical-logs.md)
- **Date:** 2026-12-24
- **Baseline:** v2 (new addition; superseded by [PRD-058](PRD-058-ai-assistant-action-logging-in-technical-logs.md) on 2026-12-24 after the conflict with [PRD-044](PRD-044-business-audit-and-technical-logging.md) was resolved)
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Related:** [PRD-044](PRD-044-business-audit-and-technical-logging.md), [PRD-052](PRD-052-ai-assistant-write-confirmation.md), [PRD-050](PRD-050-ai-assistant-access-and-permissions.md), [PRD-058](PRD-058-ai-assistant-action-logging-in-technical-logs.md)
- **Sources:** Written choice answers recorded in [ANSWERS-2026-12-24-ai-assistant.md](../open-questions/ANSWERS-2026-12-24-ai-assistant.md) (Q9 option A)

## Context
GeoWathiq records business-modifying actions in the business audit log ([PRD-044](PRD-044-business-audit-and-technical-logging.md)). The assistant adds a new way for actions to be performed. The owner chose that agent actions are recorded in the same business audit log and marked as performed through the assistant on behalf of the requesting user.

## Options offered and your choice
**Question (2026-12-24, Q9):** Are agent actions that modify data recorded in the business audit log?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Every agent write action is recorded in the business audit log like user actions, marked as performed through the AI assistant on behalf of the requesting user | ✅ | ✅ |
| B | Agent actions are not recorded in the audit log | | |
| C | Recorded in a separate agent-action log | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-24.

## Decision
Every write action the assistant executes is recorded in the business audit log with the same content and retention rules as the equivalent user action in [PRD-044](PRD-044-business-audit-and-technical-logging.md), and is additionally marked as performed through the AI assistant on behalf of the requesting user.

- Each executed agent write action records the acting user (the signed-in user who requested and confirmed it), the action type, the affected entity and identifier, the change summary, and the timestamp, consistent with [PRD-044](PRD-044-business-audit-and-technical-logging.md).
- The entry explicitly identifies the source as the AI assistant, so audit readers can distinguish an agent-performed action from the same action performed directly in the screens.
- The entry is written only when the action is actually executed after the user's confirmation; prepared or cancelled proposals and read-only questions are not audit-logged as business actions.
- Failed actions that change no data are not recorded as completed business actions; technical failures follow the technical logging of [PRD-044](PRD-044-business-audit-and-technical-logging.md).
- The audit source is a marker on the entry and does not change the acting user or their permissions.

## Consequences
- The assistant's write tools must write audit entries through the same audit path as the existing screens, with the assistant source marker.
- The audit log schema may need a source indicator (for example direct or AI assistant) while keeping the existing attributes.
- Read-only assistant queries are not business audit entries.
- Audit entries of agent actions keep the retention and privacy rules of [PRD-044](PRD-044-business-audit-and-technical-logging.md).

## Acceptance criteria
- **Given** a System Admin confirms an asset add, edit, status change, soft delete, or a category change through the assistant, **When** the action executes successfully, **Then** a business audit entry is recorded with the acting user, action type, entity and identifier, change summary, timestamp, and the AI assistant source marker.
- **Given** the same action performed directly in the application screens, **When** it is audited, **Then** the entry identifies the direct source and is distinguishable from the assistant-performed entry.
- **Given** an assistant proposal that the user cancels or that is never confirmed, **When** the turn ends, **Then** no business audit entry is written for it.
- **Given** an assistant question that only reads data, **When** it is answered, **Then** no business audit entry is written.
- **Given** a confirmed assistant action that fails validation and changes no data, **Then** no completed business action is recorded as successful and the failure is handled by technical logging.
