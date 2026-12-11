# PRD-015: Asset category management

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-016](PRD-016-asset-category-fields-and-uniqueness.md), [PRD-019](PRD-019-asset-category-deletion-when-in-use.md), [PRD-029](PRD-029-dashboard-indicators.md)

## Context
Assets are grouped by type (for example light poles, trees, and guide signs) so they can be filtered and counted. The business requires the system to support managing these categories.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
The system supports asset categories. The System Admin can create, rename, and delete categories. Example categories are light poles (أعمدة الإنارة), trees (الأشجار), and guide signs (اللوحات الإرشادية). Every asset belongs to exactly one category; an asset cannot be saved without a category.

Only the System Admin manages categories; a Viewer can use categories for viewing, searching, and filtering but cannot create, edit, or delete them (per [PRD-001](PRD-001-user-roles-and-permissions.md)). Category fields are defined in [PRD-016](PRD-016-asset-category-fields-and-uniqueness.md); deleting a category that is in use is defined in [PRD-019](PRD-019-asset-category-deletion-when-in-use.md).

## Consequences
- The set of categories is maintained by the System Admin and can grow over time.
- Each asset references exactly one existing category.
- Categories and their asset counts feed the dashboard (see [PRD-029](PRD-029-dashboard-indicators.md)).

## Acceptance criteria
- **Given** a System Admin, **When** they create a new category with a valid name, **Then** the category is available for assigning to assets.
- **Given** a System Admin, **When** they rename a category, **Then** assets in that category show the new name.
- **Given** a Viewer, **When** they attempt to create, edit, or delete a category, **Then** the system blocks the action (see [PRD-007](PRD-007-unauthorized-access-handling.md)).
- **Given** a System Admin registering an asset, **When** they do not choose a category, **Then** the system rejects the save.
