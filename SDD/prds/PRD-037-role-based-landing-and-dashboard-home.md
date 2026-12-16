# PRD-037: Role-based landing and dashboard home

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (BQ-035 answer recorded)
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-005](PRD-005-responsive-web-access.md), [PRD-007](PRD-007-unauthorized-access-handling.md), [PRD-008](PRD-008-dashboard-visibility.md), [PRD-029](PRD-029-dashboard-indicators.md)

## Context
The v1 system sent the System Admin to an admin-only dashboard and the Viewer to the asset list. The business owner changed the dashboard to be visible to both roles (see [PRD-008](PRD-008-dashboard-visibility.md)), and on 2026-12-16 confirmed the landing destination for both roles (BQ-035).

## Options offered and your choice
**Question (BQ-035):** Where does each role land after sign-in now that the dashboard is shared?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Both roles land on the dashboard; the dashboard is the home page and no separate home page remains | ✅ | ✅ |
| B | System Admin lands on the dashboard; Viewer lands on the asset list | | |
| C | Both roles land on a separate home page with links to the sections | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-16 (see [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md)).

## Decision
After a successful sign-in, both the System Admin and the Viewer land on the dashboard. The dashboard is the home page for both roles. No separate home page is built, and the Viewer navigation includes the dashboard alongside the asset list and the map.

The dashboard remains visible to both roles (see [PRD-008](PRD-008-dashboard-visibility.md)). Opening an admin-only route as a Viewer shows the not-authorized response defined in [PRD-007](PRD-007-unauthorized-access-handling.md).

## Consequences
- The landing route is the same for both roles and is the dashboard.
- The Viewer has a dashboard entry in navigation; the old Viewer landing on the asset list is not the current behavior.
- No separate home page is required or created.
- The dashboard content is defined in [PRD-029](PRD-029-dashboard-indicators.md), [PRD-030](PRD-030-dashboard-zero-count-display.md), and [PRD-031](PRD-031-dashboard-total-scope.md).

## Acceptance criteria
- **Given** a System Admin signing in with valid credentials, **When** sign-in completes, **Then** the dashboard is shown.
- **Given** a Viewer signing in with valid credentials, **When** sign-in completes, **Then** the dashboard is shown.
- **Given** either role, **When** they return to the home route, **Then** the dashboard is shown.
- **Given** the Viewer navigation, **When** it is displayed, **Then** it includes the dashboard, the asset list, and the map.
- **Given** a Viewer opening an admin-only route, **When** the route loads, **Then** the not-authorized response is shown and the Viewer stays signed in.
- **Given** the application routes, **When** a separate home route is requested, **Then** no separate home page exists and the user is taken to the dashboard or the not-authorized response as applicable.
