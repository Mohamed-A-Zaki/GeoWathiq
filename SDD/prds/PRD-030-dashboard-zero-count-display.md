# PRD-030: Dashboard zero-count display

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Related:** [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-029](PRD-029-dashboard-indicators.md), [PRD-031](PRD-031-dashboard-total-scope.md)

## Context
The dashboard lists counts by category and by status. A category or status with no assets must still be visible so the user can see the complete structure and can distinguish zero from missing data.

## Options offered and your choice
Provided by the user in the 2026-12-15 written answer to BQ-030 in the [client confirmation register](../open-questions/CLIENT-CONFIRMATION.md). The combined question offered options A–D; the owner's written answer set the zero-count rule.

**Outcome:** Approved: the owner stated that categories and statuses with no assets are shown with a count of 0 (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
The dashboard lists every category and every status, showing a count of 0 when a category or status currently has no non-deleted assets. Categories and statuses are never hidden for having a zero count.

Soft-deleted assets do not make a zero-count entry non-zero. A category whose only assets are soft-deleted shows 0.

## Consequences
- The dashboard always shows the complete category and status structure.
- A zero count is visually distinguishable from a missing category or status.
- Adding a new category immediately adds a zero-count entry until an asset is assigned.
- The behavior is the same for both roles.

## Acceptance criteria
- **Given** a category with no non-deleted assets, **When** the dashboard loads, **Then** the category appears with a count of 0.
- **Given** a status with no non-deleted assets, **When** the dashboard loads, **Then** the status appears with a count of 0.
- **Given** a category whose only assets are soft-deleted, **When** the dashboard loads, **Then** the category appears with a count of 0.
- **Given** a new category with no assets, **When** the dashboard loads, **Then** the new category appears with a count of 0.
- **Given** the dashboard, **When** every category has at least one asset, **Then** no category is omitted and no false zero appears.
