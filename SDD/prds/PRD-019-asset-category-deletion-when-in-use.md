# PRD-019: Category deletion when in use

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-015](PRD-015-asset-category-management.md), [PRD-018](PRD-018-asset-deletion.md)

## Context
A category may still be assigned to assets when the System Admin tries to delete it. Removing it blindly could leave assets without a valid category, so the behavior must be defined.

## Options offered and your choice
**Question:** What happens when a System Admin deletes a category that still has assets?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Block deletion until no asset uses it | Yes | Yes |
| B | Allow deletion and move affected assets to "Uncategorized" |  |  |
| C | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
A category that has one or more assets assigned to it cannot be deleted. The System Admin must first move those assets to another category or delete them (see [PRD-018](PRD-018-asset-deletion.md)) before deleting the category. A category with zero assets can be deleted.

## Consequences
- No asset is ever left without a valid category.
- An "Uncategorized" category is not introduced.
- Deleting the assets in a category first, then the category, is the supported path.

## Acceptance criteria
- **Given** a category with at least one asset, **When** the System Admin tries to delete it, **Then** the system refuses and says the category is in use.
- **Given** a category with zero assets, **When** the System Admin deletes it, **Then** the category is removed.
- **Given** a category that was in use, **When** all its assets are moved to another category or deleted, **Then** the category becomes deletable.
