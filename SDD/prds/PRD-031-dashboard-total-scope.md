# PRD-031: Dashboard total includes out-of-service assets

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Related:** [PRD-014](PRD-014-asset-statuses.md), [PRD-029](PRD-029-dashboard-indicators.md)

## Context
Some assets are "Out of service". Whether the dashboard's total asset count includes them changes what the main indicator represents, so it must be stated explicitly.

## Options offered and your choice
**Question:** Does the dashboard's total asset count include 'Out of service' assets?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Include all assets (including Out of service) | Yes | Yes |
| B | Exclude Out of service from the total |  |  |
| C | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
The dashboard's total asset count includes all assets, regardless of status, including assets with status Out of service. The by-status counts likewise include every asset, so the Out of service count is part of the same population shown in the total.

## Consequences
- The total equals the sum of the three by-status counts.
- The total represents the full registered inventory, including assets that are out of service.
- Assets deleted per [PRD-018](PRD-018-asset-deletion.md) are still excluded because they no longer exist.

## Acceptance criteria
- **Given** assets exist in all three statuses, **When** the dashboard is viewed, **Then** the total equals the sum of the by-status counts, including Out of service.
- **Given** an asset with status Out of service, **When** the dashboard is viewed, **Then** it is counted in the total and in the Out of service count.
- **Given** no assets are Out of service, **When** the dashboard is viewed, **Then** the Out of service count is 0 and the total is unaffected.
