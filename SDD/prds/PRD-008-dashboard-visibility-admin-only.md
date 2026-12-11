# PRD-008: Dashboard visibility is admin-only

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-007](PRD-007-unauthorized-access-handling.md), [FEAT-004](../features/FEAT-004-dashboard.md)

## Context
The business description states the System Admin can view all data and indicators, while the Viewer can view assets, search, and view them on the map. Dashboard access must be unambiguous.

## Options offered and your choice
**Question:** Who can see the dashboard?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | System Admin only | Yes | Yes |
| B | System Admin and Viewer |  |  |
| C | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
The dashboard (indicators) is visible to the System Admin only. A Viewer cannot view the dashboard.

## Consequences
- Dashboard navigation/entry points are shown only to System Admin.
- Direct access by a Viewer is blocked per [PRD-007](PRD-007-unauthorized-access-handling.md).
- Indicator definitions themselves are specified under [FEAT-004](../features/FEAT-004-dashboard.md).

## Acceptance criteria
- **Given** a System Admin, **When** they open the dashboard, **Then** the system displays the dashboard indicators.
- **Given** a Viewer, **When** they look for the dashboard in navigation, **Then** no dashboard entry point is shown.
- **Given** a Viewer, **When** they attempt to access the dashboard directly, **Then** access is blocked per [PRD-007](PRD-007-unauthorized-access-handling.md).
