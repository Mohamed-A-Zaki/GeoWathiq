# TASK-054: Browser e2e for asset search, filters, and the 50 m nearby warning

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** [TASK-048](TASK-048-e2e-shared-support.md), [TASK-053](TASK-053-asset-registration-e2e.md)
- **Blocked by:** None
- **Sources:** [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033)
- **Touches:** `e2e/assets-search.spec.ts`
- **Thread:** None
- **Issue:** [#60](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/60)

## What
A browser e2e spec proves the asset list search, category filter, status filter, URL state, and clear-all behavior, plus the non-blocking nearby-asset warning at 50 m.

**Out of scope:** Map filtering ([TASK-055](TASK-055-map-e2e.md)); sorting and pagination; changing the 50 m threshold.

## Why
[PRD-022](../prds/PRD-022-asset-search-and-filtering.md) requires search and filters that combine and survive in the URL, and [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md) requires warning about assets within 50 m without blocking the save. The backend and Vitest suites cover the query pieces separately; no browser spec proves the shared filter bar drives the real list and that the warning appears and disappears with coordinates.

## How
1. Create `e2e/assets-search.spec.ts` with `useEnglish(page)` in `test.beforeEach` and `const cleanup = createCleanup()` per test.
2. Sign in as the admin. Create two unique categories, three unique assets in the first category (`Good` at `24.7136, 46.6753`; `Needs maintenance` about 18 m east; `Out of service` at `24.8000, 46.7000`), and one unique asset in the second category. Track every ID.
3. Search: open `/assets`, fill the `Search assets` input with the first asset's full name, and expect only that row. Clear the search and expect all four rows.
4. Category filter: select the first category in the `Category` filter and expect the three first-category rows, with the second-category row absent. Assert the URL contains the `categoryId` parameter.
5. Status filter: with the first category selected, choose `Out of service` in the `Status` filter and expect only the out-of-service row. Change it to `Good` and expect only the good row. Assert the URL contains the `status` parameter.
6. Clear all: click `Clear all` and expect the URL parameters to disappear and all four rows to return.
7. Nearby warning: open `/assets/new`, enter `24.7136` and `46.6753`, and expect the `Nearby assets` alert to list the first two assets within 50 m. Change the coordinates to `0` and `0` and expect the `Nearby assets` alert to disappear. Do not save the asset.
8. In `finally`, call `cleanup.run(page)`. Run `npx playwright test e2e/assets-search.spec.ts` and then `npm run test:e2e`.

## Acceptance criteria
- **Given** assets with distinct names and statuses, **When** the admin searches for one full name, **Then** only that asset's row is shown.
- **Given** assets in two categories, **When** the admin selects one category, **Then** only that category's rows are shown and the `categoryId` is reflected in the URL.
- **Given** the category filter is active, **When** the admin selects `Out of service` or `Good`, **Then** only rows with that status remain and `status` is reflected in the URL.
- **Given** active filters, **When** the admin clicks `Clear all`, **Then** the URL filters are removed and every row returns.
- **Given** a new asset location within 50 m of existing assets, **When** the coordinates are entered, **Then** the `Nearby assets` alert lists them with distances; at a location with no nearby assets the alert disappears.
- **Given** the spec finishes or fails, **When** cleanup runs, **Then** all temporary assets, photos, and categories are removed.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Derived from the approved e2e coverage decision recorded in [TASK-048](TASK-048-e2e-shared-support.md) and the Approved specs in Sources; no new options were offered for this task.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| e2e/assets-search.spec.ts | Created | One browser scenario covering search, category/status filters, URL state, clear-all, and the 50 m nearby warning (How steps 1-8) |
| SDD/tasks/TASK-054-asset-search-nearby-e2e.md | Updated | Status and this record |
| SDD/tasks/README.md | Updated | Task status |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given assets with distinct names and statuses, when the admin searches for one full name, then only that asset's row is shown | `npm run test:e2e -- e2e/assets-search.spec.ts` -> search for the unique good asset name, URL carries `search`, one body row | Pass |
| 2 | Given assets in two categories, when the admin selects one category, then only that category's rows are shown and `categoryId` is reflected in the URL | Same spec -> first category selected, three rows, second-category row absent, URL predicate checks `categoryId` | Pass |
| 3 | Given the category filter is active, when the admin selects `Out of service` or `Good`, then only rows with that status remain and `status` is reflected in the URL | Same spec -> `Out of service` and `Good` each leave one row and update `status` | Pass |
| 4 | Given active filters, when the admin clicks `Clear all`, then the URL filters are removed and every row returns | Same spec -> `search`, `categoryId`, and `status` absent; all four known rows present | Pass |
| 5 | Given a new asset location within 50 m of existing assets, when the coordinates are entered, then the `Nearby assets` alert lists them with distances; at a location with no nearby assets the alert disappears | Same spec -> at `24.7136, 46.6753` the alert lists the good and maintenance assets with a distance and excludes the far asset; at `0, 0` the alert count is 0 | Pass |
| 6 | Given the spec finishes or fails, when cleanup runs, then all temporary assets, photos, and categories are removed | `cleanup.run(page)` in `finally`; the post-run API check confirms both categories and all four assets are absent | Pass |

Commands run: `npm run test:e2e -- e2e/assets-search.spec.ts` -> 1 passed; `npm run test:e2e` -> 11 passed.

### Deviations
- The full-suite cleanup of the already-deleted asset logged the expected 404; the test still verifies all temporary records are gone through the API.
- `npx playwright ...` remains unusable in this environment; `npm run test:e2e -- <spec>` is the working equivalent and loads the env files.

### Follow-ups
- None.
