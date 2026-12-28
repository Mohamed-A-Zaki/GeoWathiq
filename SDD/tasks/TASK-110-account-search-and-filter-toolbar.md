# TASK-110: Account search and filter toolbar

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-006](../features/FEAT-006-account-category-search.md)
- **Kind:** Build
- **Depends on:** [TASK-108](TASK-108-account-list-search-and-filter-api.md), [TASK-109](TASK-109-category-list-search-and-filter-api.md)
- **Blocked by:** None
- **Sources:** [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [TDR-044](../tdrs/TDR-044-management-list-queries.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [visual design](../product-design/README.md)
- **Touches:** frontend/src/features/users/, frontend/src/shared/components/filters/, frontend/src/shared/i18n/locales/ar/users.json, frontend/src/shared/i18n/locales/en/users.json
- **Thread:** None
- **Issue:** [#219](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/219)

## What

Connect the approved account controls to the paged account list in both languages.

**Out of scope:** Changes to permissions, mutation contracts, category picker behavior, database schema or deployment.

## Why

Administrators need to narrow accounts without losing sort order or placing names in browser history. See the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md).

## How

Compose labeled role and status selectors, search and date groups. Apply normalized state to requests and cache keys. Reuse loading, reset, errors and filtered-empty behavior. Keep edit and password actions intact.

Follow the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md) for query behavior, error handling and test conditions. Run the changed-scope checks from [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), including relevant tests, lint and type checks. Record results before completion.

## Acceptance criteria

- **Given** a sorted later page, **When** the final text change and role selection settle, **Then** page one shows the latest combined result in the selected order. Clear cancels delayed input. Invalid dates never replace valid results.
- **Given** pending search input, **When** cleared within 150 ms, **Then** a delayed result cannot restore it and the browser URL contains no search text.
- **Given** reversed dates, **When** edited, **Then** a localized error appears and the last valid result remains visible.

## Blockers

None

## Open questions

None

## Planning decisions

Fully determined by the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md) and [owner approval](../open-questions/ANSWERS-2026-12-27-account-category-search.md#design-and-engineering-approval) on 2026-12-27. TQ-020 option A requires sequential delivery. Estimated effort including tests: 4-6 h. No execution authorized by planning approval.

## Spec changes

None

## Implementation record

- **Started:** 2026-12-27
- **Finished:** 2026-12-27
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/components/filters/{management-filter-bar.tsx,use-management-filters.ts} | Created | Shared accessible selectors, date controls and private debounced search |
| frontend/src/features/users/{api,types.ts,pages} | Updated | Wire account query, cache keys, empty state and page tests |
| frontend/src/shared/i18n/locales/{ar,en}/users.json | Updated | Localized controls and feedback |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | **Given** a sorted later page, **When** the final text change and role selection settle, **Then** page one shows the latest combined result in the selected order. Clear cancels delayed input. Invalid dates never replace valid results. | AccountsPage combined private text, role/status and sort from page two | Pass |
| 2 | **Given** pending search input, **When** cleared within 150 ms, **Then** a delayed result cannot restore it and the browser URL contains no search text. | Delayed input cancelled and URL unchanged after clear | Pass |
| 3 | **Given** reversed dates, **When** edited, **Then** a localized error appears and the last valid result remains visible. | Reversed creation date selection keeps accepted dates and displays an error | Pass |

Commands run: Vitest run --maxWorkers=1 src/features/users passed 88/88. Changed-file ESLint, Prettier and frontend tsc -b --noEmit passed.

### Deviations
Default worker startup timed out under machine load. Used one Vitest worker and batched query and page changes in one transition.

### Follow-ups
None
