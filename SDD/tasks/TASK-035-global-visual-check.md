# TASK-035: Run the global visual parity check across all eight screens and route any gaps to tasks

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** None (project-wide)
- **Kind:** Build
- **Depends on:** [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](TASK-030-app-shell-visual-parity.md), [TASK-031](TASK-031-signin-and-not-authorized-visual-parity.md), [TASK-032](TASK-032-accounts-visual-parity.md), [TASK-033](TASK-033-categories-visual-parity.md), [TASK-034](TASK-034-map-foundation-visual-parity.md), [TASK-016](TASK-016-asset-form-frontend.md), [TASK-018](TASK-018-asset-location-picker-frontend.md), [TASK-019](TASK-019-map-page-filters-details.md), [TASK-025](TASK-025-asset-list-search-ui.md), [TASK-027](TASK-027-dashboard-home-frontend.md)
- **Blocked by:** None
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

None. Every dependency listed in `Depends on` is `Done`, the Q1 planning decision is approved in writing (2026-12-18, [owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)), and the execution gate was re-checked on 2026-12-19 after [TASK-033](TASK-033-categories-visual-parity.md) became `Done`.

## Open questions

None

## Planning decisions

**Q1:** Should [TASK-035](TASK-035-global-visual-check.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

## Spec changes

None. [DS-040](../design-system/README.md#ds-040) and the aligned design-system files were recorded through the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).

## Implementation record

- **Started:** 2026-12-19
- **Finished:** 2026-12-19
- **Result:** Done - global visual check executed across all eight screens; broad parity verified; three findings routed to [TASK-043](TASK-043-asset-form-registration-date-hint.md), [TASK-044](TASK-044-mobile-page-header-action-wrap.md), and [TASK-045](TASK-045-mobile-topbar-user-chip.md).

### Files
| Path | Change | Purpose |
|---|---|---|
| e2e/visual/capture-visual-parity.mjs | Created | Playwright capture script for the 11-cell x 2-locale x 3-viewport matrix against the local app and the approved prototype; writes the manifest and 132 screenshots without logging credentials (How steps 1-2; AC5) |
| e2e/visual/build-comparison-sheets.mjs | Created | Builds the 22 side-by-side prototype/app comparison sheets from the manifest with inline images (How step 2) |
| docs/testing/evidence/visual-parity/README.md | Created | Evidence summary: environment, dataset caveat, matrix, review method, exclusions, findings, accepted differences, cell results, and conclusion (How steps 2-5; AC3-4) |
| docs/testing/evidence/visual-parity/findings.json | Created | Structured findings F-01 to F-03, accepted/intentional differences A-01 to A-06, and per-cell results (How steps 3-4) |
| docs/testing/evidence/visual-parity/capture-manifest.json | Created | 132-entry capture manifest (66 app + 66 prototype) with 0 page errors (How step 1; AC1) |
| docs/testing/evidence/visual-parity/screenshots/ | Created | 66 app and 66 prototype PNG screenshots for all matrix cells, locales, and viewports (How steps 1-2; AC1) |
| docs/testing/evidence/visual-parity/comparison/ | Created | 22 comparison sheets (cell x locale) with desktop, compact, and mobile rows (How step 2) |
| [SDD/tasks/TASK-043-asset-form-registration-date-hint.md](TASK-043-asset-form-registration-date-hint.md) | Created | Routed Fix task for finding F-01, Blocked pending Q1 written answer at close (How step 4; AC3); later answered and Done on 2026-12-19 |
| [SDD/tasks/TASK-044-mobile-page-header-action-wrap.md](TASK-044-mobile-page-header-action-wrap.md) | Created | Routed Fix task for finding F-02, Blocked pending Q1 written answer at close (How step 4; AC3); later answered and Done on 2026-12-19 |
| [SDD/tasks/TASK-045-mobile-topbar-user-chip.md](TASK-045-mobile-topbar-user-chip.md) | Created | Routed Fix task for finding F-03, Blocked pending Q1 written answer at close (How step 4; AC3); later answered and Done on 2026-12-19 |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the running local application with demo data, When the Visual Check runs, Then screenshots exist for all eight screens in Arabic and English at desktop (>980px), compact (<=980px), and mobile (<=640px) widths, with role variants where applicable. | `node e2e/visual/capture-visual-parity.mjs` captured 132 screenshots: 11 cells (sign-in, dashboard-admin/viewer, asset-registry-admin/viewer, asset-form, interactive-map-admin/viewer, categories, accounts, not-authorized) x 2 locales x 3 viewports x 2 sites (app + prototype); manifest lists all 132 entries with 0 page errors. | Pass |
| 2 | Given each screenshot compared with the approved prototype under [DS-040](../design-system/README.md#ds-040), Then layout, ordering, colors, typography, spacing, and components match, and demo-only elements are excluded from both comparison and implementation. | Reviewed all 22 comparison sheets and full-resolution crops against the prototype; broad parity confirmed for all eight screens. Three differences recorded as findings F-01 (asset form registration-date hint), F-02 (mobile page-header action wrap), F-03 (mobile user-chip avatar); accepted/intentional differences A-01 to A-06 recorded (403 accessibility deviation [TASK-040](TASK-040-fix-not-authorized-contrast.md), permitted Lucide icon mappings, prototype sample asset number, dataset residue, demo-only and approved copy/glyph differences). | Pass (all findings later resolved by follow-up tasks) |
| 3 | Given any remaining visual gap, When the check closes, Then it is recorded with a concrete reproduction and routed as a new task or spec change rather than fixed silently or waived without the owner's written decision. | `findings.json` and `README.md` record reproduction, evidence paths, prototype reference, severity, and route for F-01 to F-03; routed to [TASK-043](TASK-043-asset-form-registration-date-hint.md), [TASK-044](TASK-044-mobile-page-header-action-wrap.md), and [TASK-045](TASK-045-mobile-topbar-user-chip.md) (each Blocked pending the owner's written Q1 answer at close; later answered in writing on 2026-12-19, option A, [owner answer](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md)); no app code or specs were edited by TASK-035. A-01 is already routed/fixed by [TASK-040](TASK-040-fix-not-authorized-contrast.md) with its spec-sync follow-up pending. All three follow-up tasks were later implemented and are Done on 2026-12-19. | Pass |
| 4 | Given the check evidence, When inspected, Then it is stored under `docs/testing/evidence/visual-parity/` with the matrix and pass/fail summary and linked from the task Implementation record. | `docs/testing/evidence/visual-parity/README.md`, `findings.json`, `capture-manifest.json`, 132 screenshots, and 22 comparison sheets exist and are linked in this record. | Pass |
| 5 | Given the visual-check scripts, When the targeted visual suite runs, Then the capture/comparison script executes against the local stack and produces the evidence without referencing real production credentials. | Both scripts executed successfully against the local stack; manifest entry count 132 and 22 sheets generated; credentials are read from env/`.env` and no credentials, cookies, or tokens appear in any evidence file. | Pass |
| 6 | Given the completed check, When the SDD checker runs, Then it reports 0 errors. | `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check` run after the edits; `check` reports 0 errors (see Commands run). | Pass |

Commands run: `node e2e/visual/capture-visual-parity.mjs` -> `Captured 132 screenshots`; `node e2e/visual/build-comparison-sheets.mjs` -> 22 sheets; manifest validation -> 132 entries, 0 with errors; `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify`; `python .agents/skills/spec-driven-development/scripts/sdd_check.py check` -> 0 errors; `python .agents/skills/spec-driven-development/scripts/sdd_check.py index`; `python .agents/skills/spec-driven-development/scripts/sdd_check.py status`. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): changed scope is **evidence scripts and SDD records only** (no application code, schema, tokens, or specs changed); the targeted visual capture and comparison scripts ran against the local stack, and the SDD checker passed before `Done`.

### Deviations
- The local database used for the capture contained demo seed data plus E2E/load-test residue (observed 10,192 assets, 62 categories, 70 accounts), while `capture-manifest.json` `environment.dataset` records the documented seed profile; the actual dataset caveat is recorded in the evidence README and counts/rows/names differences are classified as data artifacts, not visual gaps.
- Finding F-03 is both a visual difference and a spec ambiguity: the prototype hides the whole user chip at <=640px, while `components.md` said "text hidden <=640px"; [TASK-045](TASK-045-mobile-topbar-user-chip.md) records this; the owner chose option A on 2026-12-19 and the `components.md` wording was aligned during planning.

### Follow-ups
- [TASK-043](TASK-043-asset-form-registration-date-hint.md) (F-01, Done 2026-12-19; Q1 option A approved in [owner answer](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md); create-mode asset number stays `-` per Q4 option A): showed the prototype hint value in the create-mode Registration date field and recaptured the asset-form cell.
- [TASK-044](TASK-044-mobile-page-header-action-wrap.md) (F-02, Done 2026-12-19; Q1 option A approved in [owner answer](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md)): matched prototype mobile page-header wrapping on Categories and Accounts and recaptured both cells.
- [TASK-045](TASK-045-mobile-topbar-user-chip.md) (F-03, Done 2026-12-19; Q1 option A approved in [owner answer](../open-questions/ANSWERS-2026-12-19-visual-parity-follow-ups.md)): hid the whole user chip at <=640px per the aligned `components.md` wording and recaptured the nine authenticated shell cells.
- [TASK-040](TASK-040-fix-not-authorized-contrast.md) existing follow-up remains: sync the 403 accessibility color override into [DS-040](../design-system/README.md#ds-040)/tokens.md/component notes through `task-planner`; not re-routed by this check (accepted deviation A-01).
