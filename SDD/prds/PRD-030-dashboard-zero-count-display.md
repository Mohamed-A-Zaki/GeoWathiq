# PRD-030: Dashboard zero-count display

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Related:** [PRD-029](PRD-029-dashboard-indicators.md), [PRD-014](PRD-014-asset-statuses.md), [PRD-015](PRD-015-asset-category-management.md)

## Context
A category or status may currently have no assets. Whether it still appears on the dashboard affects whether the System Admin can see the full set of categories and statuses at a glance.

## Options offered and your choice
**Question:** Should categories/statuses with no assets appear with a count of 0?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Show them with a count of 0 | Yes | Yes |
| B | Hide zero-count entries |  |  |
| C | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
The dashboard lists every category and every status, showing a count of 0 when a category or status currently has no assets. Categories and statuses are never hidden for having a zero count.

## Consequences
- The dashboard always shows all categories defined in [PRD-015](PRD-015-asset-category-management.md) and all statuses in [PRD-014](PRD-014-asset-statuses.md).
- The System Admin can see empty categories, which supports deciding what to populate or remove.

## Acceptance criteria
- **Given** a category with no assets, **When** the dashboard is viewed, **Then** that category appears with a count of 0.
- **Given** a status with no assets, **When** the dashboard is viewed, **Then** that status appears with a count of 0.
- **Given** a category or status gains its first asset, **When** the dashboard is viewed afterward, **Then** its count shows 1 rather than 0.
