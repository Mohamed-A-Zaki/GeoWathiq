# PRD-058: AI assistant write-action logging in technical and security logs

- **Status:** Approved
- **Date:** 2026-12-24
- **Baseline:** v2 (new addition; supersedes [PRD-057](PRD-057-ai-assistant-action-audit-logging.md))
- **Feature:** [FEAT-005](../features/FEAT-005-ai-assistant.md)
- **Related:** [PRD-044](PRD-044-business-audit-and-technical-logging.md), [PRD-057](PRD-057-ai-assistant-action-audit-logging.md), [PRD-052](PRD-052-ai-assistant-write-confirmation.md), [PRD-050](PRD-050-ai-assistant-access-and-permissions.md)
- **Sources:** Written choice answer recorded in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md) (conflict resolution after Q9)

## Context
[PRD-057](PRD-057-ai-assistant-action-audit-logging.md) required assistant write actions to be recorded in the "business audit log" like user actions. However, [PRD-044](PRD-044-business-audit-and-technical-logging.md) (option E, approved 2026-12-16) decided there is no business audit trail or audit-history function in the product and that technical and security logs are the required operational record. The database design also has no business audit table ([DB-018](../DATABASE.md#db-018)). During database design the conflict was raised to the owner, who chose to keep [PRD-044](PRD-044-business-audit-and-technical-logging.md) as-is and record assistant write actions in the existing technical and security logs instead of a business audit log. This PRD supersedes [PRD-057](PRD-057-ai-assistant-action-audit-logging.md).

## Options offered and your choice
**Question (2026-12-24, conflict resolution):** How should the conflict between [PRD-057](PRD-057-ai-assistant-action-audit-logging.md) (agent actions recorded in a business audit log) and [PRD-044](PRD-044-business-audit-and-technical-logging.md) (no business audit trail or audit tables; technical/security logs only) be resolved?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | New PRD-058: assistant write actions are recorded in an internal append-only audit table in PostgreSQL, no UI; [PRD-044](PRD-044-business-audit-and-technical-logging.md) stays for the rest of the system | ✅ | |
| B | Keep [PRD-044](PRD-044-business-audit-and-technical-logging.md) literally: assistant write actions are recorded as structured entries in the existing technical/security logs (log files), no audit table; PRD-058 replaces [PRD-057](PRD-057-ai-assistant-action-audit-logging.md) to match | | ✅ |
| C | Expand scope: full business audit trail for all actions (assets, categories, accounts, assistant) with a new table | | |
| D | Not decided yet | | |

**Outcome:** Approved: option B chosen on 2026-12-24.

## Decision
Every write action the assistant executes is recorded as a structured entry in GeoWathiq's existing technical and security logging facility (as required by [PRD-044](PRD-044-business-audit-and-technical-logging.md)); no business audit table and no audit-history screen are added.

- Each executed assistant write action is logged at the time it executes with: acting user id (the signed-in user who requested and confirmed it), a source marker identifying the AI assistant, the action type, the affected entity and identifier, the outcome (success or failure reason), and the timestamp (UTC, consistent with technical logging).
- The source marker distinguishes an assistant-performed action from the same action performed directly in the application screens when logged as a security/operational event.
- Only actions that are actually executed after the user's confirmation are logged as completed actions. Prepared, cancelled, or superseded proposals and read-only questions are not logged as completed write actions.
- Failed confirmed actions that change no data are logged with the failure outcome and reason; no partial change is logged as success.
- Log entries never contain passwords, credentials, tokens, or session secrets ([PRD-044](PRD-044-business-audit-and-technical-logging.md), [PRD-046](PRD-046-security-requirements-baseline.md)). Log content and access remain restricted to authorized technical operators and follow the existing technical logging retention policy.
- The business data model is unchanged: no audit table is introduced for assistant actions.

## Consequences
- GeoWathiq keeps the single logging model of [PRD-044](PRD-044-business-audit-and-technical-logging.md); no new audit screens, audit tables, or audit reports appear.
- Assistant write actions are traceable in the technical/security log files with actor, assistant source marker, entity, outcome, and time, using the existing logging destination and retention.
- [PRD-057](PRD-057-ai-assistant-action-audit-logging.md) is superseded and no longer the current rule; any reference to a "business audit log" in assistant technical decisions is replaced by this PRD.
- The assistant write tools and pending-action confirmation flow must emit the structured log entry on execution through the existing backend logging facility.

## Acceptance criteria
- **Given** a System Admin confirms an asset add, edit, status change, soft delete, or a category change through the assistant and the action executes successfully, **When** the action completes, **Then** a structured technical/security log entry is written containing the acting user id, the AI assistant source marker, the action type, the entity and identifier, the success outcome, and the timestamp.
- **Given** the same action performed directly in the application screens, **When** it is logged, **Then** the entry is distinguishable from the assistant-performed entry (no assistant source marker).
- **Given** an assistant proposal that the user cancels, a superseded proposal, or a read-only question, **When** the turn ends, **Then** no completed write-action log entry is written for it.
- **Given** a confirmed assistant action that fails validation or a business rule and changes no data, **When** it fails, **Then** the log records the failure outcome and reason and does not record the action as successful.
- **Given** any technical/security log entry produced by the assistant flow, **Then** it contains no password, credential, token, or session secret.
- **Given** the database schema, **Then** no business audit table, audit-history screen, audit report, or audit menu is added for assistant actions.
