# TASK-037: Fix serious axe-core accessibility violations on shared shell and dashboard screens

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-027](TASK-027-dashboard-home-frontend.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033), [DS-016](../design-system/README.md#ds-016), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-031](../design-system/README.md#ds-031), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/shared/components/layout/LanguageSwitch.tsx, frontend/src/shared/components/layout/LanguageSwitch.test.tsx, frontend/src/app/layouts/AppShell.test.tsx, frontend/src/features/auth/pages/SignInPage.test.tsx, frontend/src/features/dashboard/components/dashboard-quick-access.tsx, frontend/src/features/dashboard/components/category-breakdown.tsx, frontend/src/features/dashboard/components/count-table.tsx, frontend/src/features/dashboard/pages/DashboardPage.test.tsx, frontend/src/shared/ui/table.tsx
- **Thread:** None
- **Issue:** [#143](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/143)

## What

Fix the three serious WCAG 2.2 AA defects found by the axe-core scans in [TASK-023](TASK-023-test-harness-and-measurement.md): the language switch accessible name does not include its visible target-language text, dashboard quick-access links override their accessible name and omit the visible description, and the dashboard category list and hidden count tables are scrollable regions that are not keyboard focusable.

**Out of scope:** Changing the language switch's visible target-language label or layout, changing dashboard data or visual layout, fixing accessibility findings outside these three axe rules, or changing the [TASK-023](TASK-023-test-harness-and-measurement.md) harness.

## Why

The automated accessibility scans required by [TASK-023](TASK-023-test-harness-and-measurement.md) fail with serious `label-content-name-mismatch` violations on every shell screen in both locales and `scrollable-region-focusable` violations on the dashboard. [DS-017](../design-system/README.md#ds-017) sets WCAG 2.2 AA as the accessibility baseline, [PRD-005](../prds/PRD-005-responsive-web-access.md) requires accessible responsive flows, and the design-system accessibility rules require keyboard access, localized accessible names, and an accessible exact-count alternative to dashboard charts. [TASK-023](TASK-023-test-harness-and-measurement.md) explicitly forbids fixing app code inside the harness task, so the defects are routed here by the technical owner's written answer.

## How

1. Add regression tests before changing app code: in `LanguageSwitch.test.tsx`, assert the accessible name contains the visible target-language label (`English` when Arabic is active and `العربية` when English is active); in `DashboardPage.test.tsx`, assert quick-access link accessible names include both the visible title and description, the category list is keyboard focusable, and the hidden count-table containers are not horizontal scroll regions. Run these tests and confirm they fail for the reported reasons.
2. In `LanguageSwitch.tsx`, keep the visible target-language `<bdi>` label and localized action text, and append the visible target-language label to `aria-label` so the accessible name includes the visible text.
3. In `dashboard-quick-access.tsx`, remove the `aria-label` override so each link's accessible name is derived from its visible title and description.
4. In `category-breakdown.tsx`, make the scrollable category list keyboard focusable (`tabIndex={0}`) with an accessible label so keyboard users can scroll it.
5. In `shared/ui/table.tsx`, add an optional container class hook to the shadcn `Table` wrapper; in `count-table.tsx`, pass a non-scrolling container class (`overflow-visible`) so the visually hidden exact-count tables are not exposed as scrollable regions requiring focus.
6. Run the affected frontend tests, then the [TASK-023](TASK-023-test-harness-and-measurement.md) axe accessibility spec on Chromium in both locales to confirm zero serious or critical violations. Run the full frontend test, typecheck, lint, format check, and build; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the language switch in Arabic or English, **When** it renders, **Then** its accessible name is localized and contains the visible target-language label, switching still updates language, direction, and saved preference, and the axe `label-content-name-mismatch` violation is gone.
- **Given** the dashboard quick-access links, **When** their accessible names are computed, **Then** each includes its visible title and description, and keyboard focus and navigation still work.
- **Given** the dashboard category list and hidden count tables, **When** axe runs, **Then** the category list is keyboard focusable, the hidden count-table containers are not scrollable regions requiring focus, and both exact-count tables remain in the DOM with their semantic content unchanged.
- **Given** the [TASK-023](TASK-023-test-harness-and-measurement.md) axe-core scans on the primary screens in Arabic and English, **When** they run in Chromium, **Then** zero serious or critical violations are recorded.
- **Given** the frontend unit suite, type check, lint, format check, and production build, **When** they run after the fix, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should the serious axe-core accessibility defects found by [TASK-023](TASK-023-test-harness-and-measurement.md) be routed as a Fix task before continuing [TASK-023](TASK-023-test-harness-and-measurement.md)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create and implement a Fix task for these accessibility defects, then continue [TASK-023](TASK-023-test-harness-and-measurement.md) | yes | yes |
| B | Record the failures and leave [TASK-023](TASK-023-test-harness-and-measurement.md) open without touching app code | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-task-037.md)).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/components/layout/LanguageSwitch.tsx | Modified | Append visible target-language label to the localized switch aria-label (How step 2) |
| frontend/src/shared/components/layout/LanguageSwitch.test.tsx | Modified | Regression tests for accessible name containing visible label (How step 1) |
| frontend/src/app/layouts/AppShell.test.tsx | Modified | Updated language-switch accessible-name assertions (How step 1) |
| frontend/src/features/auth/pages/SignInPage.test.tsx | Modified | Updated language-switch accessible-name assertion (How step 1) |
| frontend/src/features/dashboard/components/dashboard-quick-access.tsx | Modified | Removed aria-label override and kept a space between title and description for name-from-content (How step 3) |
| frontend/src/features/dashboard/pages/DashboardPage.test.tsx | Modified | Regression tests for quick-access names, focusable category list, and non-scrolling count-table containers (How step 1) |
| frontend/src/features/dashboard/components/category-breakdown.tsx | Modified | Made scrollable category list focusable with accessible label (How step 4) |
| frontend/src/shared/ui/table.tsx | Modified | Added optional containerClassName hook to Table wrapper (How step 5) |
| frontend/src/features/dashboard/components/count-table.tsx | Modified | Passed overflow-visible so hidden count tables are not scroll regions (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the language switch in Arabic or English, When it renders, Then its accessible name is localized and contains the visible target-language label, switching still updates language, direction, and saved preference, and the axe label-content-name-mismatch violation is gone. | yarn --cwd frontend vitest run src/shared/components/layout/LanguageSwitch.test.tsx src/app/layouts/AppShell.test.tsx src/features/auth/pages/SignInPage.test.tsx (37 passed with dashboard file) and e2e/accessibility.spec.ts --project=chromium (2 passed) | Pass |
| 2 | Given the dashboard quick-access links, When their accessible names are computed, Then each includes its visible title and description, and keyboard focus and navigation still work. | DashboardPage.test.tsx including accessible-name and keyboard focus tests (37 passed in targeted run; 572 in full suite) | Pass |
| 3 | Given the dashboard category list and hidden count tables, When axe runs, Then the category list is keyboard focusable, the hidden count-table containers are not scrollable regions requiring focus, and both exact-count tables remain in the DOM with their semantic content unchanged. | DashboardPage.test.tsx assertions on tabindex, aria-label, and overflow-visible container plus e2e/accessibility.spec.ts --project=chromium (2 passed) | Pass |
| 4 | Given the [TASK-023](TASK-023-test-harness-and-measurement.md) axe-core scans on the primary screens in Arabic and English, When they run in Chromium, Then zero serious or critical violations are recorded. | 
ode ... playwright test --project=chromium e2e/accessibility.spec.ts (en and ar: 2 passed) | Pass |
| 5 | Given the frontend unit suite, type check, lint, format check, and production build, When they run after the fix, Then all pass. | yarn --cwd frontend test (72 files, 572 tests passed), 	ypecheck, lint, ormat:check, uild all passed | Pass |

Commands run: yarn --cwd frontend vitest run <4 affected test files> : 37 passed; yarn --cwd frontend test : 72 files, 572 passed; yarn --cwd frontend typecheck : passed; yarn --cwd frontend lint : passed; yarn --cwd frontend format:check : passed; yarn --cwd frontend build : passed (existing chunk-size warning); E2E_NO_WEBSERVER=1 node --env-file-if-exists=backend/.env --env-file-if-exists=e2e/.env ./node_modules/@playwright/test/cli.js test --project=chromium e2e/accessibility.spec.ts --reporter=line : 2 passed.

### Deviations
- The visible label is appended to ria-label without parentheses (Switch to Arabic العربية / التبديل إلى الإنجليزية English), because axe-core's label-content-name-mismatch rule strips parenthetical text before comparing tokens; the parenthesized form still failed the scan.

### Follow-ups
- None.
