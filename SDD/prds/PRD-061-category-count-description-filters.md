# PRD-061: Category asset count and description filters

- **Status:** Approved
- **Date:** 2026-12-27
- **Feature:** [FEAT-006](../features/FEAT-006-account-category-search.md)
- **Related:** [PRD-036](PRD-036-registry-list-pagination-and-sorting.md), [PRD-015](PRD-015-asset-category-management.md)
- **Sources:** [Business owner answer BQ-043](../open-questions/ANSWERS-2026-12-27-account-category-search.md)

## Context

Administrators need to locate unused categories and incomplete descriptions.

## Options offered and your choice

A. Asset count range including zero and description presence (recommended). B. Count only. C. Neither. D. Not decided yet.

**Outcome:** Approved. The business owner chose A in project chat on 2026-12-27.

## Decision

Filter by minimum and maximum asset count, including zero, and by whether the optional description is present or missing. Use the count shown in the category list.

## Consequences

An administrator can isolate categories with no linked assets or no description without changing category data.

## Acceptance criteria

- Given categories showing zero and one asset, when the minimum and maximum are zero, then only the first matches.
- Given counts of one, two, three and four, when filtering from two through three, then only two and three match.
- Given a category with a description and one with no description, when filtering for missing descriptions, then only the latter appears. Selecting present reverses the result.
