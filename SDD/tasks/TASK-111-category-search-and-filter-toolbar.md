# TASK-111: Category search and filter toolbar

- **Status:** Done
- **Date:** 2026-12-27
- **Feature:** [FEAT-006](../features/FEAT-006-account-category-search.md)
- **Kind:** Build
- **Depends on:** [TASK-109](TASK-109-category-list-search-and-filter-api.md), [TASK-110](TASK-110-account-search-and-filter-toolbar.md)
- **Blocked by:** None
- **Sources:** [PRD-059](../prds/PRD-059-account-category-text-search.md), [PRD-060](../prds/PRD-060-account-category-date-ranges.md), [PRD-061](../prds/PRD-061-category-count-description-filters.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [TDR-044](../tdrs/TDR-044-management-list-queries.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [visual design](../product-design/README.md)
- **Touches:** frontend/src/features/categories/, frontend/src/shared/i18n/locales/ar/categories.json, frontend/src/shared/i18n/locales/en/categories.json
- **Thread:** None
- **Issue:** [#220](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/220)

## What

Connect the approved category controls to the paged category list in both languages.

**Out of scope:** Changes to permissions, mutation contracts, category picker behavior, database schema or deployment.

## Why

Administrators need to distinguish zero assets and missing descriptions from an unset filter. See the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md).

## How

Add bilingual name/description search, date groups, two integer bounds and an all/present/missing selector. Preserve zero and false through serialization. Exercise cache refresh after edits.

Follow the [engineering plan](../engineering-plan/TECH-SPEC-FEAT-006.md) for query behavior, error handling and test conditions. Run the changed-scope checks from [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), including relevant tests, lint and type checks. Record results before completion.

## Acceptance criteria

- **Given** the Arabic interface, **When** searching by an English name and selecting zero assets and missing description, **Then** matching rows survive language change and the displayed count agrees. Clearing restores all categories without narrowing asset pickers.
- **Given** a missing description and a maximum of zero, **When** serialized, **Then** false and zero are retained and text is absent from browser history.
- **Given** a negative count or reversed bounds, **When** edited, **Then** the invalid request is withheld and the last valid results remain.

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
| frontend/src/features/categories/{api,types.ts,pages} | Updated | Management query, cache identity and page integration tests |
| frontend/src/features/categories/{components/CategoryCountRange.tsx,countRange.ts} | Created | Validate count bounds and retain the accepted range |
| frontend/src/shared/i18n/locales/{ar,en}/categories.json | Updated | Localized category controls and validation |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | **Given** the Arabic interface, **When** searching by an English name and selecting zero assets and missing description, **Then** matching rows survive language change and the displayed count agrees. Clearing restores all categories without narrowing asset pickers. | Language change retains text, missing description and zero bounds. Picker key is unaffected. | Pass |
| 2 | **Given** a missing description and a maximum of zero, **When** serialized, **Then** false and zero are retained and text is absent from browser history. | Category API serialization, query-key tests and URL absence assertion | Pass |
| 3 | **Given** a negative count or reversed bounds, **When** edited, **Then** the invalid request is withheld and the last valid results remain. | Negative count held as an invalid draft without changing the applied query | Pass |

Commands run: Vitest run --maxWorkers=1 src/features/categories passed 81/81 after adding the rapid-edit regression. Focused Chromium tests passed 2/2. Changed-file ESLint, Prettier and frontend tsc -b --noEmit passed.

### Deviations
The browser checkpoint exposed a count input race while URL navigation was pending. Reopened this task and retained both draft bounds synchronously, then verified rapid entry and invalid ranges in component and browser tests.

### Follow-ups
None
