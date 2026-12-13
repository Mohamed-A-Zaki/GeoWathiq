# TASK-085: The dashboard category breakdown shows top categories plus other with a fixed-height exact table

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [DS-016](../design-system/README.md#ds-016), [DS-017](../design-system/README.md#ds-017), [DS-022](../design-system/README.md#ds-022), [DS-028](../design-system/README.md#ds-028), [ARCH-020](../ARCHITECTURE.md#arch-020)
- **Touches:** `frontend/src/features/dashboard/pages/DashboardPage.tsx`, `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`, `frontend/src/shared/i18n/locales/ar/dashboard.json`, `frontend/src/shared/i18n/locales/en/dashboard.json`, `frontend/src/styles/theme.css`
- **Thread:** None
- **Issue:** [#91](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/91)

## What
The by-category card shows a top-N chart with an aggregated "Other" bar and a collapsible fixed-height exact-count table that lists every category.

**Out of scope:** the compact KPI tiles ([TASK-084](TASK-084-compact-dashboard-kpi-tiles.md)), the by-status card, any backend change (the query keeps its current name order), and the existing browser e2e, which keeps working with the default-expanded table.

## Why
[DS-028](../design-system/README.md#ds-028) requires the by-category breakdown to show the top N categories (default 8) plus "Other", while the exact-count table still lists every category, including zeros. Today the chart renders every category and grows without bound, so a registry with many categories produces an unusable tall chart and pushes the rest of the dashboard down. [DS-022](../design-system/README.md#ds-022) keeps the Recharts container, and [DS-017](../design-system/README.md#ds-017) keeps a table alternative with the same numbers.

## How
1. In `frontend/src/styles/theme.css`, add the [DS-028](../design-system/README.md#ds-028) component token under `@theme static`: `--dashboard-breakdown-height: 360px`.
2. In `frontend/src/shared/i18n/locales/en/dashboard.json` and `frontend/src/shared/i18n/locales/ar/dashboard.json`, add three keys under `byCategory`: `other` ("Other" / "أخرى"), `showTable` ("Show exact counts" / "إظهار الأعداد الدقيقة"), and `hideTable` ("Hide exact counts" / "إخفاء الأعداد الدقيقة").
3. In `frontend/src/features/dashboard/pages/DashboardPage.tsx`, replace the current `categoryChartData` with an exported `buildCategoryChartData(categories, otherLabel, topN = 8)`:
   - Rank a copy of `categories` by count descending, breaking ties by name ascending (`localeCompare`). The API keeps its name order, so the table is unaffected.
   - Take the first 8 and map them to `CountBarDatum` with the existing rotating `CATEGORY_CHART_COLORS`.
   - When more than 8 categories remain, append one `{ key: 'other', label: otherLabel, value: <sum of the remaining counts>, color: 'var(--color-chart-3)' }` datum. Do not append "Other" when there are 8 or fewer.
4. Use `buildCategoryChartData(summary.byCategory, t('byCategory.other'))` for `categoryChart`. Keep `statusChart` and the by-status card unchanged.
5. Build `categoryRows` from `summary.byCategory` directly (all categories, including zeros, in the API's name order), not from `categoryChart`.
6. Add `const [showCategoryTable, setShowCategoryTable] = useState(true)` (default expanded, per Planning decisions Q1). In the by-category `CardContent`, render a `Button type="button" variant="ghost" size="sm"` toggle with `aria-expanded={showCategoryTable}` and `aria-controls="category-count-table"`, its label switching between `byCategory.hideTable` and `byCategory.showTable`. Wrap the `CountTable` in `<div id="category-count-table" hidden={!showCategoryTable} className="max-h-[var(--dashboard-breakdown-height)] overflow-y-auto">` so the table scrolls inside the card and the card never grows with the category count. Keep the chart above the toggle.
7. In `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`, add a 10-category summary. Unit-test `buildCategoryChartData`: 10 categories produce 9 data points with "Other" last and its value equal to the sum of the two smallest counts; 8 or fewer produce no "Other"; ties use name order. Add a page test that the table is visible by default, lists every category (including a category below the top 8), hides after clicking "Hide exact counts", and returns after clicking "Show exact counts".
8. Run the frontend type check, lint, format check, and test suite. Run the existing dashboard browser e2e as a regression check; it expects the default-expanded table and needs no change.

## Acceptance criteria
- **Given** 10 categories, **When** the by-category chart renders, **Then** it shows exactly 8 category bars plus one "Other" bar whose value equals the sum of the remaining two counts.
- **Given** 8 or fewer categories, **When** the chart renders, **Then** no "Other" bar appears.
- **Given** any number of categories, **When** the exact-count table renders, **Then** every category, including zero-count ones, appears with its exact count.
- **Given** a long category table, **When** it renders, **Then** the table scrolls inside a 360px-high region and the card and page do not grow with the category count.
- **Given** the by-category card, **When** it first renders, **Then** the exact-count table is expanded, and the toggle hides and re-shows it.
- **Given** the toggle, **When** a keyboard or assistive-technology user reaches it, **Then** it exposes `aria-expanded` and `aria-controls` for the table region.
- **Given** Arabic or English, **When** the breakdown renders, **Then** the labels follow the page direction and the numbers stay LTR.
- **Given** the change is complete, **When** type check, lint, format check, unit tests, and the dashboard e2e run, **Then** they all pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** Should the exact-count table be expanded or collapsed by default?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Expanded by default, collapsible with a toggle | ✅ | ✅ |
| B | Collapsed by default, revealed with a toggle | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen. The table is visible on load, so the existing accessible table alternative and the current e2e assertion stay valid.

## Spec changes
None.
## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/styles/theme.css | Modified | Added `--dashboard-breakdown-height: 360px` (How step 1) |
| frontend/src/shared/i18n/locales/en/dashboard.json | Modified | Added `byCategory.other`, `showTable`, and `hideTable` (How step 2) |
| frontend/src/shared/i18n/locales/ar/dashboard.json | Modified | Added the Arabic `other`, `showTable`, and `hideTable` (How step 2) |
| frontend/src/features/dashboard/pages/DashboardPage.tsx | Modified | Exported `buildCategoryChartData`, built rows from the full list, and added the expanded-by-default toggle with the scroll region (How steps 3-6) |
| frontend/src/features/dashboard/pages/DashboardPage.test.tsx | Modified | Builder unit tests (10/8/ties) and the 10-category table toggle test (How step 7) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given 10 categories, When the by-category chart renders, Then it shows exactly 8 category bars plus one "Other" bar whose value equals the sum of the remaining two counts. | `buildCategoryChartData` test with 10 categories: 9 points, top 8 in count order, "Other" last with value 10 (7+3); browser check with 12 categories: 9 rendered bars and an "Other" label. | Pass |
| 2 | Given 8 or fewer categories, When the chart renders, Then no "Other" bar appears. | `buildCategoryChartData` test with 8 categories: 8 points and no `other` key. | Pass |
| 3 | Given any number of categories, When the exact-count table renders, Then every category, including zero-count ones, appears with its exact count. | Page test with 10 categories finds "Category 10" below the top 8; existing empty-registry test still lists zero-count categories; browser check shows 12 rows. | Pass |
| 4 | Given a long category table, When it renders, Then the table scrolls inside a 360px-high region and the card and page do not grow with the category count. | Browser check: region `max-height: 360px`, `overflow-y: auto`, client height 360 with scroll height 512. | Pass |
| 5 | Given the by-category card, When it first renders, Then the exact-count table is expanded, and the toggle hides and re-shows it. | Page test and browser check: table visible on load; "Hide exact counts" hides it; "Show exact counts" restores it. | Pass |
| 6 | Given the toggle, When a keyboard or assistive-technology user reaches it, Then it exposes `aria-expanded` and `aria-controls` for the table region. | Page test and browser check assert `aria-expanded` flips true/false and `aria-controls="category-count-table"` points at the region wrapping the table. | Pass |
| 7 | Given Arabic or English, When the breakdown renders, Then the labels follow the page direction and the numbers stay LTR. | Browser check: Arabic sets `html dir="rtl"`, the Arabic toggle label is found, and the table number span keeps `dir="ltr"`; English renders the English labels. | Pass |
| 8 | Given the change is complete, When type check, lint, format check, unit tests, and the dashboard e2e run, Then they all pass. | Commands below. | Pass |

Commands run: `yarn typecheck` (pass), `yarn lint` (pass), `yarn format:check` (pass after Prettier), `yarn test` (21 files, 134 tests passed), `yarn build` (pass; pre-existing chunk-size warning only), `yarn test:e2e dashboard.spec.ts` (1 test passed, default-expanded table unchanged).

### Deviations
- `buildCategoryChartData` is exported from `DashboardPage.tsx` as How step 3 requires, so it carries one `react-refresh/only-export-components` disable comment rather than moving the pure helper to a new file outside Touches.
- Category table rows are built from `summary.byCategory` (API name order) instead of the ranked chart data, so the full list and zeros stay exact (How step 5).

### Follow-ups
- None.
