# PRD-018: Asset deletion

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-019](PRD-019-asset-category-deletion-when-in-use.md), [PRD-029](PRD-029-dashboard-indicators.md)

## Context
The business requires the System Admin to be able to delete assets. The deletion behavior must be defined so it is clear whether removed assets are recoverable and whether they still appear in the list, map, and counts.

## Options offered and your choice
**Question:** What happens when a System Admin deletes an asset?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Archive / soft delete (hidden but kept, restorable) | Yes |  |
| B | Permanent hard delete (removed completely) |  | Yes |
| C | Not decided yet |  |  |

**Outcome:** Approved: option B chosen.

## Decision
Deleting an asset permanently removes its record from the system. A deleted asset is no longer returned by lists, search, the map, or dashboard counts, and it cannot be restored.

Only the System Admin can delete an asset (per [PRD-001](PRD-001-user-roles-and-permissions.md)). The system asks the System Admin to confirm before completing a deletion.

## Consequences
- Deletion is irreversible; there is no archive or restore.
- Dashboard totals and by-category/by-status counts exclude deleted assets (see [PRD-029](PRD-029-dashboard-indicators.md)).
- Deleted assets no longer appear on the map.

## Acceptance criteria
- **Given** an existing asset, **When** the System Admin confirms deletion, **Then** the asset is removed and no longer appears in the list, search, map, or dashboard counts.
- **Given** a deletion in progress, **When** the System Admin does not confirm, **Then** the asset remains unchanged.
- **Given** a Viewer, **When** they attempt to delete an asset, **Then** the system blocks the action (see [PRD-007](PRD-007-unauthorized-access-handling.md)).
- **Given** an already deleted asset, **When** the System Admin tries to open or delete it again, **Then** the system reports that the asset no longer exists.
