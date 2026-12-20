# PRD-019: Category deletion when in use

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; it extends the archived v1 rule to soft-deleted assets)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-015](PRD-015-asset-category-management.md), [PRD-016](PRD-016-category-fields-and-uniqueness.md), [PRD-018](PRD-018-asset-soft-deletion.md)

## Context
Deleting a category that still has assets would leave those assets without a valid category. The business owner confirmed that the check must include soft-deleted assets, so a category cannot be removed while any asset record still belongs to it.

## Options offered and your choice
**Question (BQ-027):** What happens when an admin deletes a category that still has assets?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Block deletion until no asset uses it | ✅ | ✅ |
| B | Delete it and move affected assets to "Uncategorized" | | |
| C | Never allow category deletion | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-15, with soft-deleted assets included (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
A category cannot be deleted while any asset uses it, including an asset that has been soft-deleted. The System Admin must first move every asset in the category to another category, or otherwise ensure no asset record belongs to it, before the category can be deleted.

A category with zero assets, including zero soft-deleted assets, can be deleted. The system explains why a blocked deletion is blocked.

## Consequences
- A category with only soft-deleted assets cannot be deleted in the current scope, because there is no restore or reassignment screen for soft-deleted assets. Such a category remains until the record set changes.
- The check is enforced by the backend, not only by hiding the delete button.
- Deleting an empty category does not affect any asset.
- The System Admin can rename a category without deleting it.

## Acceptance criteria
- **Given** a category with one active asset, **When** the System Admin attempts to delete it, **Then** the system blocks the deletion and explains that the category is in use.
- **Given** a category with one soft-deleted asset and no active assets, **When** the System Admin attempts to delete it, **Then** the system blocks the deletion.
- **Given** a category with no assets, **When** the System Admin confirms deletion, **Then** the category is deleted.
- **Given** a blocked deletion, **When** the System Admin moves all assets out of the category, **Then** the category can be deleted.
- **Given** a direct backend request to delete an in-use category, **When** it is processed, **Then** the backend rejects it.
