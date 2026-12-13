# TASK-084: The dashboard KPI tiles use compact padding and value type

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [DS-008](../design-system/README.md#ds-008), [DS-016](../design-system/README.md#ds-016), [DS-029](../design-system/README.md#ds-029), [ARCH-020](../ARCHITECTURE.md#arch-020)
- **Touches:** `frontend/src/features/dashboard/components/dashboard-kpi-cards.tsx`, `frontend/src/styles/theme.css`
- **Thread:** None
- **Issue:** [#90](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/90)

## What
The four dashboard KPI tiles use the compact [DS-029](../design-system/README.md#ds-029) padding and value font size in one non-stretching row.

**Out of scope:** the by-category breakdown ([TASK-085](TASK-085-dashboard-category-breakdown.md)), the metric values themselves, the empty-state text, and the loading skeleton height.

## Why
[DS-029](../design-system/README.md#ds-029) keeps the four KPI tiles but makes them compact so the dashboard fits more information above the fold, and requires the tiles not to stretch to a taller neighbour. The current tiles use the default card padding (`space.4`) and the 28px `text-3xl` value, so they take more vertical room than the Approved compact density ([DS-008](../design-system/README.md#ds-008)).

## How
1. In `frontend/src/styles/theme.css`, add the [DS-029](../design-system/README.md#ds-029) component tokens under `@theme static` next to the other component tokens: `--dashboard-kpi-padding: var(--spacing-3)` and `--dashboard-kpi-value-font: var(--text-2xl)`.
2. In `frontend/src/features/dashboard/components/dashboard-kpi-cards.tsx`, apply the compact card spacing to every tile: `gap-1 py-[var(--dashboard-kpi-padding)]` on the `Card`, and `px-[var(--dashboard-kpi-padding)]` on each `CardHeader` and `CardContent` so the default `px-4`/`py-4` is replaced rather than added to.
3. Change `valueClass` from `text-3xl font-semibold tabular-nums` to `text-[length:var(--dashboard-kpi-value-font)] font-semibold tabular-nums`. Keep the value inside `<p><span dir="ltr">` so the number stays LTR and the existing tests and e2e keep finding it.
4. Add `items-start` to the `kpi-cards` grid (keep `gap-4 sm:grid-cols-2 xl:grid-cols-4`) so a tile with a longer label does not stretch its siblings.
5. Do not change the four tile test ids (`kpi-total`, `kpi-good`, `kpi-needs_maintenance`, `kpi-out_of_service`), the labels, the zero counts, or the status order.
6. Run the frontend type check, lint, format check, and test suite.

## Acceptance criteria
- **Given** a desktop viewport, **When** the dashboard renders, **Then** the four KPI tiles sit in one row at the `xl` breakpoint.
- **Given** a KPI tile, **When** it renders, **Then** its padding is 12px on all sides and its value font size is 24px.
- **Given** a KPI tile with a longer label, **When** the row renders, **Then** the other tiles keep their compact height and do not stretch to match it.
- **Given** an Arabic or English page, **When** a KPI value renders, **Then** the number stays LTR inside its label unit.
- **Given** the empty registry, **When** the dashboard renders, **Then** all four tiles still show 0.
- **Given** the change is complete, **When** type check, lint, format check, and tests run, **Then** they all pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The compact padding, value size, and non-stretching row are the Approved [DS-029](../design-system/README.md#ds-029) values.

## Spec changes
None.
## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/styles/theme.css | Modified | Added the [DS-029](../design-system/README.md#ds-029) component tokens `--dashboard-kpi-padding` and `--dashboard-kpi-value-font` (How step 1) |
| frontend/src/features/dashboard/components/dashboard-kpi-cards.tsx | Modified | Compact tile spacing, token value size, and non-stretching grid row (How steps 2-4) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a desktop viewport, When the dashboard renders, Then the four KPI tiles sit in one row at the `xl` breakpoint. | Browser check at 1280x800: `kpi-cards` is a grid with four `232px` columns; the four tiles render in one row. | Pass |
| 2 | Given a KPI tile, When it renders, Then its padding is 12px on all sides and its value font size is 24px. | Browser check: every tile has 12px vertical card padding, 12px header/content horizontal padding (12px effective inset on all sides), and a `24px` value font. | Pass |
| 3 | Given a KPI tile with a longer label, When the row renders, Then the other tiles keep their compact height and do not stretch to match it. | Browser check after injecting a wrapping label: the long tile grows to 122px while the other tiles stay at 82px; the grid computes `align-items: start` (`items-start`), not stretch. | Pass |
| 4 | Given an Arabic or English page, When a KPI value renders, Then the number stays LTR inside its label unit. | Browser check: the value `span` has `dir="ltr"` in both languages; Arabic sets `html dir="rtl"` while the number span stays LTR. | Pass |
| 5 | Given the empty registry, When the dashboard renders, Then all four tiles still show 0. | Existing `DashboardPage.test.tsx > shows 0 for the total and for every status and category on an empty registry` passes in the full suite. | Pass |
| 6 | Given the change is complete, When type check, lint, format check, and tests run, Then they all pass. | Commands below. | Pass |

Commands run: `yarn typecheck` (pass), `yarn lint` (pass), `yarn format:check` (pass), `yarn test` (21 files, 130 tests passed), `yarn build` (pass; pre-existing chunk-size warning only). No test file changed because the task's Touches and How exclude them; the existing tests and the browser check cover the criteria.

### Deviations
- None. The card's computed `padding` is `12px 0` with the header/content at `px-12` so the effective inset is 12px on all sides, exactly as How step 2 prescribes ("replaced rather than added to").

### Follow-ups
- None.
