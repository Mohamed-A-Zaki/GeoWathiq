# TDR-047: Render dashboard charts with the existing Recharts dependency

- **Status:** Approved
- **Date:** 2026-12-27
- **Related:** [PRD-067](../prds/PRD-067-dashboard-charts-and-exact-tables.md), [PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md), [PRD-008](../prds/PRD-008-dashboard-visibility.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [TDR-002](TDR-002-react-vite-spa.md), [TDR-003](TDR-003-tailwind-v4.md), [TDR-004](TDR-004-shadcn-ui.md), [DS-022](../design-system/README.md#ds-022), [DS-063](../design-system/README.md#ds-063)
- **Sources:** Technical owner's written answer TQ-022 on 2026-12-27 in [ANSWERS-2026-12-27-epic-002-engineering-tdrs.md](../open-questions/ANSWERS-2026-12-27-epic-002-engineering-tdrs.md)

## Context
[PRD-067](../prds/PRD-067-dashboard-charts-and-exact-tables.md) requires a status donut chart and a horizontal category bar chart, each paired with an always-visible exact data table available to assistive technology; values must never depend on color, arc size, or bar length alone, and zero-count categories and statuses must remain listed. [DS-022](../design-system/README.md#ds-022) names shadcn/ui Charts built on Recharts, and `frontend/package.json` already declares `recharts` `^3.11.3` with the lockfile pin, although the current dashboard does not import it yet. The open technical choice is the chart rendering library/approach and its bundle impact for this enhancement.

## Options offered and your choice
**Question (TQ-022, 2026-12-27):** How should the dashboard status donut and category bars be drawn?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Use the existing Recharts dependency (v3.11.x) with shared components and design tokens | ✅ | ✅ |
| B | Draw custom SVG/CSS charts | | |
| C | Add a new chart library | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-27 (question panel; see [answers record](../open-questions/ANSWERS-2026-12-27-epic-002-engineering-tdrs.md)).

## Decision
Approved: render the dashboard status donut and category horizontal bar chart with the existing `recharts` dependency already declared in `frontend/package.json` and pinned in the lockfile (currently `^3.11.3`); no new chart library or chart package is added. Keep the currently locked 3.x version unless a future task explicitly reviews and bumps it.

- **Shared tokenized wrappers:** build one shared dashboard chart component/group (`StatusDonutChart`, `CategoryBarChart`) using Recharts pie/donut and horizontal bar primitives, wrapped in shared UI with design-system tokens and logical/RTL-aware styling ([TDR-003](TDR-003-tailwind-v4.md), [TDR-004](TDR-004-shadcn-ui.md), [DS-022](../design-system/README.md#ds-022), [DS-063](../design-system/README.md#ds-063)). No raw colors, dimensions, or fonts outside approved tokens.
- **Exact data first:** each chart is paired with its always-visible exact table (status table with all three fixed-order rows including zeros; category table with every category including zeros) that exposes labels and counts to assistive technology ([PRD-067](../prds/PRD-067-dashboard-charts-and-exact-tables.md), [DS-063](../design-system/README.md#ds-063)). The chart is complementary/decorative (`aria-hidden="true"` or an equivalent accessible label that does not replace the table), so no value is conveyed by chart color or shape alone.
- **Zero-inclusive data:** both charts render from the same filtered dashboard summary response as the tables ([TDR-048](TDR-048-extend-dashboard-summary-for-filters.md)); all categories and all three statuses remain present, and a zero count renders no filled arc/bar while its legend/table row shows `0`.
- **Dependency scope:** any imports are named/tree-shakeable imports from the already locked package; the dashboard's client bundle impact is measured/reported during implementation via the production build and manual page-load observation against [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md). No chart code is added to non-dashboard routes.

## Options considered
### Option A: Use the existing Recharts dependency (v3.11.x) with shared components and design tokens (chosen)
- Pros: no new dependency to add or maintain; matches the approved [DS-022](../design-system/README.md#ds-022) direction and an already locked package; mature React chart primitives reduce custom geometry, tooltip/legend, and responsive work; exact tables remain the accessible source of truth.
- Cons: importing Recharts increases the dashboard JavaScript bundle compared with no chart library; Recharts' built-in accessibility is limited, so chart semantics rely on the companion tables and careful component labeling; RTL and responsive sizing need explicit handling and manual checks.

### Option B: Draw custom SVG/CSS charts
- Pros: smallest runtime footprint and full control over markup and RTL behavior; no chart library internals.
- Cons: requires implementing donut arcs, bar scaling, legends, zero states, responsive behavior, and browser verification in-house; more custom code to maintain and higher risk of visual/accessibility defects.
- Why not: the existing approved dependency already covers the primitives, so rebuilding them adds cost without a product requirement.

### Option C: Add a new chart library
- Pros: could offer a different API or built-in accessibility features.
- Cons: adds a second dependency beyond the already locked Recharts, expands bundle and maintenance surface, and contradicts the approved design-system direction naming Recharts.
- Why not: no gap in the existing dependency justifies a new install.

### Option D: Not decided yet
- Not chosen: leaving the chart rendering approach open would block the dashboard chart tasks.

## Consequences
- Positive: reuse of an existing locked dependency; consistent tokenized charts; exact numbers remain visible and accessible without hover; one implementation shared by the dashboard route.
- Negative / trade-offs we accept: dashboard bundle size grows when Recharts is imported; Recharts visual details must be checked manually in RTL, LTR, mobile, zero-count, and filtered states; the exact tables carry the accessibility contract.
- Follow-ups: shared chart components and dashboard page integration tasks; backend filtered summary contract in [TDR-048](TDR-048-extend-dashboard-summary-for-filters.md); manual bundle/page-load observation recorded during implementation.

## Verification
Per [TDR-045](TDR-045-no-automated-testing-policy.md), no automated tests, test files, or test tooling are created; verification uses builds, type checks, lint, format, and concise manual/runtime checks recorded in the task Implementation records:
- Frontend build, type check, lint, and format checks pass; `frontend/package.json` and the lockfile gain no new chart dependency.
- Manual runtime checks: status donut and category bars render all three statuses and every category including zeros; a zero count shows no filled arc/bar and `0` in legend/table; filtered views match [PRD-067](../prds/PRD-067-dashboard-charts-and-exact-tables.md)/[PRD-068](../prds/PRD-068-dashboard-category-status-date-filters.md); exact tables are always visible, readable, and keyboard/screen-reader accessible; Arabic RTL and English LTR and mobile widths show no horizontal page scrolling.
- Manual page-load observation with the seeded 10,000-asset dataset records whether the dashboard still meets the ≤3-second page-load target ([PRD-072](../prds/PRD-072-performance-and-capacity-targets.md)); build output records the dashboard bundle size.

## Revisit when
The Recharts bundle or rendering prevents the approved performance or supported-browser targets, custom chart needs exceed what the exact-table-plus-Recharts design can satisfy, or a dashboard chart type beyond donut and horizontal bars is approved.

## v1 traceability
New v2 TDR ([FEAT-009](../features/FEAT-009-dashboard-charts-and-filters.md); [PRD-067](../prds/PRD-067-dashboard-charts-and-exact-tables.md)).
