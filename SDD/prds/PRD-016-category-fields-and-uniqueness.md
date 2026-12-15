# PRD-016: Category fields and uniqueness

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; it replaces the archived v1 single-name category record)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-015](PRD-015-asset-category-management.md), [PRD-019](PRD-019-asset-category-deletion-when-in-use.md)

## Context
Categories are shown in both Arabic and English. The business owner requires both names so the category is readable in either interface language and cannot be duplicated within the same language.

## Options offered and your choice
**Question (BQ-026):** What fields does an asset category have?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Unique name and optional description (v1) | ✅ | |
| B | Name only | | |
| C | Name, code, and description | | |
| D | Not decided yet | | |
| E | Other: Arabic name + English name, both required | | ✅ |

**Outcome:** Approved: option E (custom answer) on 2026-12-15 (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
Each asset category has:

- **Arabic name (اسم التصنيف بالعربية):** required and unique among Arabic category names.
- **English name (اسم التصنيف بالإنجليزية):** required and unique among English category names.
- **Description:** optional free text; not required in the current scope.

Uniqueness is checked within the same language. For English, the comparison is case-insensitive; Arabic names are compared with their written form. A category can have the same meaning in both languages, but the two names are stored separately.

## Consequences
- A category cannot be created with a missing Arabic or English name.
- A duplicate Arabic name is rejected; a duplicate English name is rejected, ignoring letter case.
- The interface shows the name that matches the active language.
- The optional description does not affect filtering, counts, or uniqueness.
- Deleting a category in use follows [PRD-019](PRD-019-asset-category-deletion-when-in-use.md).

## Acceptance criteria
- **Given** a System Admin creating a category, **When** they enter an Arabic name, an English name, and an optional description, **Then** the category is created.
- **Given** a System Admin creating or renaming a category, **When** the Arabic name matches another category's Arabic name, **Then** the system rejects it with a duplicate-name error.
- **Given** a System Admin creating or renaming a category, **When** the English name matches another category's English name ignoring case, **Then** the system rejects it with a duplicate-name error.
- **Given** a category form, **When** the Arabic name or the English name is missing, **Then** the system rejects the save.
- **Given** a category with no description, **When** it is viewed, **Then** it shows both names without error.
- **Given** an Arabic interface, **When** a category is displayed, **Then** its Arabic name is shown; in an English interface, its English name is shown.
