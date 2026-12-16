# PRD-015: Asset category management

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (BQ-013 confirmed the initial categories in [PRD-043](PRD-043-initial-category-data.md))
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-016](PRD-016-category-fields-and-uniqueness.md), [PRD-019](PRD-019-asset-category-deletion-when-in-use.md), [PRD-043](PRD-043-initial-category-data.md)

## Context
Assets are grouped by category so users can find, filter, and count them. The business brief names light poles, trees, and guide signs as examples and asks the System Admin to manage categories.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
The system supports asset categories. The System Admin can create, rename, and delete categories. Example categories are light poles (أعمدة الإنارة), trees (الأشجار), and guide signs (اللوحات الإرشادية). The owner confirmed on 2026-12-16 that these three examples are seeded as initial category data, that the System Admin manages them, and that they are not hard-coded immutable categories (BQ-013; see [PRD-043](PRD-043-initial-category-data.md)). An asset is grouped under one category. A category is required when an asset is saved (see [PRD-013](PRD-013-asset-core-data-fields.md)).

Only the System Admin manages categories. A Viewer can use categories for viewing, searching, and filtering but cannot create, edit, or delete them. The category fields and uniqueness rules are in [PRD-016](PRD-016-category-fields-and-uniqueness.md). Deleting a category that is in use is in [PRD-019](PRD-019-asset-category-deletion-when-in-use.md).

## Consequences
- The category list is the source for the asset form and the asset filters.
- A category rename changes the label shown for its assets; it does not move or duplicate assets.
- The category list starts with the three initial categories from [PRD-043](PRD-043-initial-category-data.md), each of which can be renamed or deleted under the normal rules.
- A category with any asset, including a soft-deleted asset, cannot be deleted.
- The Viewer sees category labels but has no management controls.

## Acceptance criteria
- **Given** a System Admin, **When** they create a category with an Arabic name and an English name, **Then** the category is available in the asset form and filters.
- **Given** a System Admin, **When** they rename a category, **Then** its assets show the new name and remain assigned to it.
- **Given** a Viewer, **When** they open the category list or an asset filter, **Then** they can view and use categories but cannot create, edit, or delete one.
- **Given** an asset assigned to a category, **When** its details are viewed, **Then** the category is shown with the asset.
