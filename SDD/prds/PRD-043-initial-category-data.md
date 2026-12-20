# PRD-043: Initial category data

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (BQ-013 answer recorded)
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-015](PRD-015-asset-category-management.md), [PRD-016](PRD-016-category-fields-and-uniqueness.md), [PRD-019](PRD-019-asset-category-deletion-when-in-use.md), [PRD-022](PRD-022-asset-search-and-filtering.md)

## Context
The business brief names light poles, trees, and guide signs as examples of asset categories. The owner confirmed on 2026-12-16 that these three examples may be seeded as initial category data, that the System Admin can manage categories, and that the initial categories are not hard-coded as immutable categories (BQ-013).

## Options offered and your choice
**Question (BQ-013):** Where do the initial asset categories come from?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Seed the three examples in the brief; the admin adds more (v1) | ✅ | ✅ |
| B | The client provides the full category list before launch | | |
| C | Start empty; the admin creates all categories | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-16 (see [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md)).

## Decision
The initial data includes the three example categories named in the brief:

- **Light poles (أعمدة الإنارة)**
- **Trees (الأشجار)**
- **Guide signs (اللوحات الإرشادية)**

Each is created as a normal category with its Arabic and English names (see [PRD-016](PRD-016-category-fields-and-uniqueness.md)). The System Admin can add more categories and can rename or delete any of them, including the three initial ones, under the normal category rules (see [PRD-015](PRD-015-asset-category-management.md), [PRD-019](PRD-019-asset-category-deletion-when-in-use.md)). The initial categories are setup data, not hard-coded immutable categories.

## Consequences
- A fresh setup has at least the three example categories available for the asset form and filters.
- The three categories behave like any other category; they are not marked as protected or fixed.
- An unused initial category can be deleted; one used by any asset, including a soft-deleted asset, cannot be deleted (see [PRD-019](PRD-019-asset-category-deletion-when-in-use.md)).
- Adding more initial data later needs a new decision; the current scope seeds only these three.

## Acceptance criteria
- **Given** a fresh setup, **When** the category list is opened, **Then** Light poles, Trees, and Guide signs are present with Arabic and English names.
- **Given** a fresh setup, **When** the System Admin creates an asset, **Then** the three categories are available for selection.
- **Given** an initial category, **When** the System Admin renames it, **Then** the rename succeeds and assets show the new name.
- **Given** an initial category with no asset using it, **When** the System Admin deletes it, **Then** the deletion succeeds.
- **Given** an initial category used by an asset, including a soft-deleted asset, **When** the System Admin tries to delete it, **Then** the deletion is blocked under [PRD-019](PRD-019-asset-category-deletion-when-in-use.md).
- **Given** the application code or configuration, **When** the initial categories are checked, **Then** they are not treated as immutable system categories that users cannot change.
