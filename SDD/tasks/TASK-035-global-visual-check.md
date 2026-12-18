# TASK-035: Run the global visual parity check across all eight screens and route any gaps to tasks

- **Status:** Blocked
- **Date:** 2026-12-18
- **Feature:** None (project-wide)
- **Kind:** Build
- **Depends on:** [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md), [TASK-031](TASK-031-signin-and-not-authorized-visual-parity.md), [TASK-032](TASK-032-accounts-visual-parity.md), [TASK-033](TASK-033-categories-visual-parity.md), [TASK-034](TASK-034-map-foundation-visual-parity.md), [TASK-016](TASK-016-asset-form-frontend.md), [TASK-018](TASK-018-asset-location-picker-frontend.md), [TASK-019](TASK-019-map-page-filters-details.md), [TASK-025](TASK-025-asset-list-search-ui.md), [TASK-027](TASK-027-dashboard-home-frontend.md)
- **Blocked by:** Q1 not approved: this task's Q1 is `Not decided yet` ([visual-parity answer](../open-questions/ANSWERS-2026-12-18-visual-parity.md)); dependencies not Done: [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md), [TASK-031](TASK-031-signin-and-not-authorized-visual-parity.md), [TASK-032](TASK-032-accounts-visual-parity.md), [TASK-033](TASK-033-categories-visual-parity.md), [TASK-034](TASK-034-map-foundation-visual-parity.md), [TASK-016](TASK-016-asset-form-frontend.md), [TASK-018](TASK-018-asset-location-picker-frontend.md), [TASK-019](TASK-019-map-page-filters-details.md), [TASK-025](TASK-025-asset-list-search-ui.md), [TASK-027](TASK-027-dashboard-home-frontend.md); clear when the technical owner records a written Q1 answer and every listed dependency is `Done`.
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-004](../design-system/README.md#ds-004), [DS-008](../design-system/README.md#ds-008), [DS-017](../design-system/README.md#ds-017), [DS-023](../design-system/README.md#ds-023), [DS-031](../design-system/README.md#ds-031), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040)
- **Touches:** e2e/visual, docs/testing/evidence/visual-parity
- **Thread:** None
- **Issue:** [#141](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/141)

## What

Execute the global Visual Check across all eight screens against the approved HTML prototype under [DS-040](../design-system/README.md#ds-040) in Arabic and English at desktop and mobile widths, record the evidence, and route any remaining gaps as tasks rather than silent edits.

**Out of scope:** New feature behavior or copy changes beyond recording findings, individual screen parity fixes already owned by [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-034](TASK-034-map-foundation-visual-parity.md) and the existing UI tasks, and full cross-browser/accessibility/performance harness execution ([TASK-023](TASK-023-test-harness-and-measurement.md)).

## Why

[DS-040](../design-system/README.md#ds-040) makes the approved HTML prototype the binding visual reference for all eight screens excluding demo-only elements and adds this global Visual Check. Per-screen tasks build parity, but only an end-to-end comparison across roles, languages, and breakpoints proves the delivered application matches the prototype and records any deviation for routed follow-up.

## How

1. Prepare a visual-check matrix covering all eight screens (Sign in, Dashboard home, Asset registry list, Asset form, Interactive map, Categories, Accounts, Not-authorized) × Arabic RTL/English LTR × widths >980px desktop, ≤980px compact, and ≤640px mobile; include both System Admin and Viewer where screen content differs (dashboard quick cards, assets actions, map read-only alert, nav visibility).
2. Start the local application with the documented demo data and capture screenshots of each matrix cell plus the approved prototype reference crops; compare layout, ordering, colors, typography, spacing, components, and states while excluding all demo-only elements listed in [components.md](../design-system/components.md) and [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md).
3. Record findings in `docs/testing/evidence/visual-parity/` with date, environment, screen, locale, viewport, prototype reference, screenshot path, pass/fail, and a concrete gap description with severity; store Playwright or equivalent capture scripts under `e2e/visual/`.
4. For every gap, decide the route per the SDD process: a Fix/Refactor task for implementation defects, or a spec-change route if a spec must change; do not edit code or specs silently inside this check. Re-check fixed findings once their routed task completes if the owner requests it.
5. Summarize the result in the task Implementation record (matrix, pass/fail counts, evidence paths, routed gaps with task IDs) and rerun the SDD checker.

## Acceptance criteria

- **Given** the running local application with demo data, **When** the Visual Check runs, **Then** screenshots exist for all eight screens in Arabic and English at desktop (>980px), compact (≤980px), and mobile (≤640px) widths, with role variants where applicable.
- **Given** each screenshot compared with the approved prototype under [DS-040](../design-system/README.md#ds-040), **Then** layout, ordering, colors, typography, spacing, and components match, and demo-only elements are excluded from both comparison and implementation.
- **Given** any remaining visual gap, **When** the check closes, **Then** it is recorded with a concrete reproduction and routed as a new task or spec change rather than fixed silently or waived without the owner's written decision.
- **Given** the check evidence, **When** inspected, **Then** it is stored under `docs/testing/evidence/visual-parity/` with the matrix and pass/fail summary and linked from the task Implementation record.
- **Given** the visual-check scripts, **When** the targeted visual suite runs, **Then** the capture/comparison script executes against the local stack and produces the evidence without referencing real production credentials.
- **Given** the completed check, **When** the SDD checker runs, **Then** it reports 0 errors.

## Blockers

- Q1 not approved: [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md) records the visual-parity route only; this task's Q1 awaits the technical owner's written answer.
- Dependencies not Done: [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md), [TASK-031](TASK-031-signin-and-not-authorized-visual-parity.md), [TASK-032](TASK-032-accounts-visual-parity.md), [TASK-033](TASK-033-categories-visual-parity.md), [TASK-034](TASK-034-map-foundation-visual-parity.md), [TASK-016](TASK-016-asset-form-frontend.md), [TASK-018](TASK-018-asset-location-picker-frontend.md), [TASK-019](TASK-019-map-page-filters-details.md), [TASK-025](TASK-025-asset-list-search-ui.md), [TASK-027](TASK-027-dashboard-home-frontend.md).

## Open questions

- Should [TASK-035](TASK-035-global-visual-check.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? : recommended: option A (see Planning decisions)

## Planning decisions

**Q1:** Should [TASK-035](TASK-035-global-visual-check.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None. [DS-040](../design-system/README.md#ds-040) and the aligned design-system files were recorded through the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).
