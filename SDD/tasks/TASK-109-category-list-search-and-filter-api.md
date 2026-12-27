# TASK-109: Category list search and filter API

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-006](../features/FEAT-006-account-category-search.md)
- **Kind:** Build
- **Depends on:** [TASK-108](TASK-108-account-list-search-and-filter-api.md)
- **Blocked by:** None
- **Sources:** [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [PRD-061](../prds/PRD-061-category-count-description-filters.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [TDR-044](../tdrs/TDR-044-management-list-queries.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)
- **Touches:** backend/src/modules/categories/dto/list-categories-query.dto.ts, backend/src/modules/categories/categories.service.ts, backend/test/categories/categories.e2e-spec.ts
- **Thread:** None
- **Issue:** [#218](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/218)

## What

Extend GET /asset-categories to filter by bilingual text, description, asset counts and both date ranges before pagination.

**Out of scope:** Changes to permissions, mutation contracts, category picker behavior, database schema or deployment.

## Why

Page-local asset totals would omit valid categories and misreport the number of matching records. See the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md).

## How

Extend the management query only. Reuse date parsing, bind both names and optional description, apply description presence and conditional aggregate predicates. Capture an execution plan on representative fixtures.

Follow the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md) for query behavior, error handling and test conditions. Run the changed-scope checks from [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), including relevant tests, lint and type checks. Record results before completion.

## Acceptance criteria

- **Given** categories with zero, one deleted and several current assets, **When** maximum count is zero, **Then** only the empty category appears. Verify matching totals across page boundaries, both languages, null descriptions, no duplicate rows, invalid counts and unchanged options.
- **Given** equal count bounds and missing descriptions, **When** both filters apply, **Then** exact matches occur once and the total agrees with the displayed counts.
- **Given** a negative or fractional bound, **When** submitted, **Then** the API returns a field-specific 400.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md) and [owner approval](../open-questions/ANSWERS-2026-12-27-account-category-search.md#design-and-engineering-approval) on 2026-12-27. TQ-020 option A requires sequential delivery. Estimated effort including tests: 5-8 h. No execution authorized by planning approval.

## Spec changes

None

## Implementation record

- **Started:** 2026-12-27
- **Finished:** 2026-12-27
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/modules/categories/dto/list-categories-query.dto.ts | Updated | Validate optional bounds and description presence |
| backend/src/modules/categories/categories.service.ts | Updated | Filter before count with a conditional aggregate |
| backend/test/categories/categories.e2e-spec.ts | Updated | Combined category filter fixtures |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | **Given** categories with zero, one deleted and several current assets, **When** maximum count is zero, **Then** only the empty category appears. Verify matching totals across page boundaries, both languages, null descriptions, no duplicate rows, invalid counts and unchanged options. | 23 empty categories across three pages, deleted and multiple assets, bilingual and description matching plus unchanged options tests | Pass |
| 2 | **Given** equal count bounds and missing descriptions, **When** both filters apply, **Then** exact matches occur once and the total agrees with the displayed counts. | Exact one-asset bound with missing description and soft-deleted asset | Pass |
| 3 | **Given** a negative or fractional bound, **When** submitted, **Then** the API returns a field-specific 400. | Field-specific errors for negative, fractional and reversed ranges | Pass |

Commands run: Backend tsc --noEmit, changed-file ESLint and Jest test/categories/jest-e2e.json passed 26/26. EXPLAIN ANALYZE for the zero-count page on temporary PostgreSQL with 1,000 added categories and 10,000 assets in one category used HashAggregate and Hash Left Join in 2.105 ms. Fixture transaction rolled back.

### Deviations
None

### Follow-ups
None
