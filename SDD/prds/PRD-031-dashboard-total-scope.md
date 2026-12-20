# PRD-031: Dashboard total scope

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Related:** [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-029](PRD-029-dashboard-indicators.md), [PRD-030](PRD-030-dashboard-zero-count-display.md)

## Context
The dashboard total must match the client's definition of the asset population. The owner confirmed that out-of-service assets are included and soft-deleted assets are excluded.

## Options offered and your choice
Provided by the user in the 2026-12-15 written answer to BQ-030 in the [client confirmation register](../open-questions/CLIENT-CONFIRMATION.md). The combined question offered options A–D; the owner's written answer set the total scope.

**Outcome:** Approved: the owner stated that the total includes every asset status, including Out of service, and excludes soft-deleted assets (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
The dashboard's total asset count includes every non-deleted asset, regardless of status, including assets with status Out of service. The by-status counts use the same population, so the Out of service count is part of the total. Soft-deleted assets are excluded from the total and from every count.

## Consequences
- The total is the count of all non-deleted assets, not only the in-service ones.
- The status counts sum to the total.
- The category counts sum to the total.
- A soft-deleted asset is excluded even if its status is Out of service.
- The dashboard does not show a separate "in-service only" total.

## Acceptance criteria
- **Given** 100 non-deleted assets, including 10 Out of service, **When** the dashboard loads, **Then** the total is 100 and the Out of service count is 10.
- **Given** a soft-deleted asset, **When** the dashboard loads, **Then** the asset is excluded from the total and from the status and category counts.
- **Given** the dashboard, **When** the status counts are summed, **Then** the sum equals the total.
- **Given** the dashboard, **When** the category counts are summed, **Then** the sum equals the total.
- **Given** an asset whose status changes, **When** the dashboard reloads, **Then** the total stays the same and the status counts move the asset between statuses.
