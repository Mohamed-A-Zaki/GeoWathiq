# PRD-016: Asset category fields and uniqueness

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-015](PRD-015-asset-category-management.md), [PRD-019](PRD-019-asset-category-deletion-when-in-use.md)

## Context
Category management needs a defined data shape so categories are identifiable and the same category is not created twice.

## Options offered and your choice
**Question:** What fields does an asset category have, and must names be unique?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Unique name + optional description | Yes | Yes |
| B | Unique name only |  |  |
| C | Non-unique name only |  |  |
| D | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
Each asset category has:
- **Name:** required and unique across all categories.
- **Description:** optional free text.

## Consequences
- Creating or renaming a category to a name already used by another category is rejected.
- The description is informational only and does not affect filtering or counts.
- Deleting a category that is in use follows [PRD-019](PRD-019-asset-category-deletion-when-in-use.md).

## Acceptance criteria
- **Given** a System Admin creating a category, **When** they enter a name that no other category uses, **Then** the category is created with an optional description.
- **Given** a System Admin creating or renaming a category, **When** the name matches an existing category name, **Then** the system rejects it with a duplicate-name error.
- **Given** a category with no description, **When** it is viewed, **Then** it shows only its name without error.
