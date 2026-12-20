# PRD-044: Business audit and technical logging

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (BQ-019 answer recorded)
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** None (project-wide)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-007](PRD-007-unauthorized-access-handling.md), [PRD-010](PRD-010-session-duration.md), [PRD-039](PRD-039-first-release-scope-and-exclusions.md), [PRD-046](PRD-046-security-requirements-baseline.md)

## Context
The question asked whether the client needs a business audit trail of who created, changed, or deleted assets and accounts. On 2026-12-16 the owner chose no business audit trail in the current scope, while requiring suitable technical logs and security logs for diagnostics and security monitoring as designed in Engineering Planning (BQ-019).

## Options offered and your choice
**Question (BQ-019):** Does the client need an audit trail of who created, changed, or deleted assets and accounts?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Yes, for assets and accounts | ✅ | |
| B | Yes, for assets only | | |
| C | No audit trail | | |
| D | Not decided yet | | |
| E | Other: no business audit trail; technical and security logs required per engineering design | | ✅ |

**Outcome:** Approved: option E (custom answer) chosen on 2026-12-16 (see [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md)).

## Decision
**Business audit trail.** No business audit-history screen or function is in the current scope. The system does not display who created, changed, or deleted an asset, category, or account, and no business audit records are required for the product.

**Technical and security logs.** Technical logs and security logs are required for diagnosing problems and monitoring security operations, according to the Engineering Planning design. Their content, levels, retention, access restrictions, and storage are defined in Engineering Planning and recorded there. Logs are an operational/technical facility, not a user-facing product feature.

**Protection.** Passwords and other credentials must never appear in logs. Log access is restricted to authorized technical operators.

## Consequences
- No audit-history screen, audit report, or audit menu is built.
- The product acceptance criteria do not require a business audit trail.
- Technical and security logging requirements are carried into Engineering Planning and verified there.
- A later request for a business audit trail is a new requirement and needs a new decision.
- Logs support diagnosis and security monitoring without becoming business records.

## Acceptance criteria
- **Given** the application navigation and asset, category, or account screens, **When** they are displayed, **Then** no business audit-history screen or audit report is available.
- **Given** an asset or account change, **When** the product interface is inspected, **Then** no business audit entry is presented as a product feature.
- **Given** the engineering design, **When** it is reviewed, **Then** technical and security logging is defined for diagnostics and security monitoring.
- **Given** a log output, **When** it is inspected, **Then** no password or credential appears in plain text.
- **Given** log data, **When** access is considered, **Then** access is limited to authorized technical operators.
