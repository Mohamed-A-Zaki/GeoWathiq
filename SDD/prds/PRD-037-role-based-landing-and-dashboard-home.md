# PRD-037: Role-based landing and dashboard home

- **Status:** Not approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision is pending; the archived v1 record is historical)
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-005](PRD-005-responsive-web-access.md), [PRD-007](PRD-007-unauthorized-access-handling.md), [PRD-008](PRD-008-dashboard-visibility.md), [PRD-029](PRD-029-dashboard-indicators.md)

## Context
The v1 system sent the System Admin to an admin-only dashboard and the Viewer to the asset list. The business owner changed the dashboard to be visible to both roles (see [PRD-008](PRD-008-dashboard-visibility.md)), so the old role-based landing no longer matches the approved visibility. Where each role lands after sign-in, and whether a separate home page remains, has not been confirmed in v2.

## Options offered and your choice
**Question:** Where does each role land after sign-in now that the dashboard is shared?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Both roles land on the dashboard; the dashboard is the home page and no separate home page remains | ✅ | |
| B | System Admin lands on the dashboard; Viewer lands on the asset list | | |
| C | Both roles land on a separate home page with links to the sections | | |
| D | Not decided yet | ✅ | |

**Outcome:** Not approved: option D (not decided yet). Recommended: option A.

## Decision
Not decided yet. Recommended: option A — both roles land on the dashboard after sign-in, the dashboard is the home page, and no separate home page remains. To be approved later.

Regardless of the choice, every user must land on a page their role can access, and an unauthorized route must show the not-authorized response in [PRD-007](PRD-007-unauthorized-access-handling.md). The dashboard remains visible to both roles per [PRD-008](PRD-008-dashboard-visibility.md).

## Consequences
- The landing route and the navigation structure cannot be finalized until this decision is approved.
- The v1 behavior (admin dashboard, Viewer asset list) is not the current decision.
- If option A is approved, the Viewer navigation includes the dashboard and no separate home page is built.
- The dashboard content itself is already defined in [PRD-029](PRD-029-dashboard-indicators.md), [PRD-030](PRD-030-dashboard-zero-count-display.md), and [PRD-031](PRD-031-dashboard-total-scope.md); only the landing destination is pending.

## Acceptance criteria
To be defined once the decision is approved. The following holds regardless:
- **Given** a signed-in user, **When** sign-in completes, **Then** the user lands on a page their role can access.
- **Given** a Viewer, **When** they open an admin-only route, **Then** they see the not-authorized response and stay signed in.
- **Given** either role, **When** they open the dashboard, **Then** the visibility rule in [PRD-008](PRD-008-dashboard-visibility.md) holds.
