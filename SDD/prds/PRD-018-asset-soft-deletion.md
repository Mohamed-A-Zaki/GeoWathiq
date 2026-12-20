# PRD-018: Asset soft deletion

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (retention confirmed in [PRD-045](PRD-045-soft-deleted-asset-retention.md))
- **Baseline:** v2 (current decision; it replaces the archived v1 hard-delete record)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-019](PRD-019-asset-category-deletion-when-in-use.md), [PRD-029](PRD-029-dashboard-indicators.md), [PRD-045](PRD-045-soft-deleted-asset-retention.md)

## Context
The business requires the System Admin to be able to delete assets. The business owner chose a soft delete so the record is retained while disappearing from day-to-day views. There is no deleted-record management or restore screen in the current scope.

## Options offered and your choice
**Question (BQ-012):** What happens when an admin deletes an asset?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Soft delete/archive; hidden but restorable | ✅ | |
| B | Permanent hard delete, with confirmation (v1) | | |
| C | Only the admin can hard delete, with an audit entry | | |
| D | Not decided yet | | |
| E | Other: soft delete with no restore or deleted-items screen in the current scope | | ✅ |

**Outcome:** Approved: option E (custom answer: soft delete with no restore screen) chosen on 2026-12-15 (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
Deleting an asset is a soft delete. The asset record remains in the database with a deleted marker, but the asset is excluded from:

- the asset list;
- search results;
- the map;
- dashboard totals and all dashboard counts.

Only the System Admin can delete an asset. The system asks the System Admin to confirm before completing the deletion. There is no deleted-record management screen and no restore action in the current scope.

A soft-deleted asset still counts as "using" its category for the category-deletion rule in [PRD-019](PRD-019-asset-category-deletion-when-in-use.md).

## Consequences
- Deletion is not a physical removal; the record and its history remain available to the system.
- Users cannot see or restore a soft-deleted asset through the interface.
- A direct request to open or edit a soft-deleted asset is rejected or reports that the asset is not available.
- The asset number of a soft-deleted asset remains reserved and is not reused.
- Category deletion remains blocked while a soft-deleted asset belongs to the category.
- Soft-deleted assets are retained and not automatically purged; retention and backup rules are in [PRD-045](PRD-045-soft-deleted-asset-retention.md).

## Acceptance criteria
- **Given** an existing asset, **When** the System Admin confirms deletion, **Then** the asset no longer appears in the list, search, map, or dashboard counts.
- **Given** a deletion in progress, **When** the System Admin does not confirm, **Then** the asset remains unchanged.
- **Given** a Viewer, **When** they attempt to delete an asset, **Then** the system blocks the action.
- **Given** a soft-deleted asset, **When** the System Admin tries to open or edit it through the normal interface, **Then** the asset is not available.
- **Given** a soft-deleted asset, **When** the category deletion rule is evaluated, **Then** the asset still counts as using its category.
- **Given** a soft-deleted asset, **When** the System Admin looks for a restore or deleted-records screen, **Then** no such screen is available.
