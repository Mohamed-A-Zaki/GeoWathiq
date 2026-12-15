# PRD-008: Dashboard visibility

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; it replaces the archived v1 admin-only dashboard decision)
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-029](PRD-029-dashboard-indicators.md), [PRD-037](PRD-037-role-based-landing-and-dashboard-home.md)

## Context
The dashboard summarizes the asset inventory. The business brief says the System Admin views the indicators, but the business owner changed the visibility so the Viewer can see the dashboard too.

## Options offered and your choice
**Question (BQ-003):** Who can see the dashboard?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | System Admin only (v1) | ✅ | |
| B | Both roles | | ✅ |
| C | Viewer sees a limited read-only dashboard | | |
| D | Not decided yet | | |

**Outcome:** Approved: option B chosen on 2026-12-15 (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
The dashboard is visible to both the System Admin and the Viewer. Both roles see the same indicators and read-only dashboard content. The Viewer cannot modify any data from the dashboard. The dashboard remains read-only for both roles.

## Consequences
- The Viewer's navigation includes the dashboard.
- The dashboard and its indicators must not expose admin-only actions to the Viewer.
- The role-specific landing page is a separate decision in [PRD-037](PRD-037-role-based-landing-and-dashboard-home.md).
- The dashboard content is defined in [PRD-029](PRD-029-dashboard-indicators.md), [PRD-030](PRD-030-dashboard-zero-count-display.md), and [PRD-031](PRD-031-dashboard-total-scope.md).

## Acceptance criteria
- **Given** a System Admin, **When** they open the dashboard, **Then** the indicators are shown.
- **Given** a Viewer, **When** they open the dashboard, **Then** the same indicators are shown in read-only form.
- **Given** a Viewer on the dashboard, **When** they look for an edit, delete, or account-management action, **Then** no such action is available.
- **Given** a Viewer, **When** they send a dashboard-related management request directly to the backend, **Then** the backend rejects it.
