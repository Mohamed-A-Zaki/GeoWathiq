# TASK-040: Fix the not-authorized 403 text color contrast

- **Status:** Done
- **Date:** 2026-12-19
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-031](TASK-031-signin-and-not-authorized-visual-parity.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md)
- **Blocked by:** None
- **Sources:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-017](../design-system/README.md#ds-017), [DS-040](../design-system/README.md#ds-040), TEST-CONDITIONS
- **Touches:** frontend/src/styles/theme.css, frontend/src/styles/theme.test.ts
- **Thread:** None
- **Issue:** [#146](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/146)

## What

Give the not-authorized screen's large "403" code an accessible foreground color that meets WCAG 2.2 AA large-text contrast on the card surface, while keeping the rest of the not-authorized layout and localization unchanged.

**Out of scope:** Changing the not-authorized copy, layout, spacing, typography, or icons; changing other design tokens or screens; changing the [TASK-023](TASK-023-test-harness-and-measurement.md) harness or thresholds.

## Why

The [TASK-023](TASK-023-test-harness-and-measurement.md) axe-core scan on the not-authorized screen fails with a serious `color-contrast` violation in both English and Arabic: `--unauth-code-fg` maps to `--color-secondary-200` (`#B0C0D0`) on white, far below the 3:1 minimum for large text. [DS-017](../design-system/README.md#ds-017) sets WCAG 2.2 AA as the accessibility baseline, and [TASK-023](TASK-023-test-harness-and-measurement.md) requires zero serious or critical axe violations on primary screens in both locales. [TASK-023](TASK-023-test-harness-and-measurement.md) forbids fixing app code inside the harness task, so the defect is routed here by the technical owner's written answer. The approved visual reference uses the pale slate tone, so this is a recorded accessibility deviation toward the existing `--color-secondary-600` focus/accent slate.

## How

1. In `frontend/src/styles/theme.test.ts`, add a regression assertion that `--unauth-code-fg` resolves to an accessible token (`--color-secondary-600`) rather than `--color-secondary-200`; run the test and confirm it fails for the reported reason before changing the token.
2. In `frontend/src/styles/theme.css`, change `--unauth-code-fg` to `var(--color-secondary-600)` (`#36566F`, well above the 3:1 large-text floor on white) and leave the other unauthorized tokens unchanged.
3. Run the theme and not-authorized unit tests, then the full frontend test suite, type check, lint, format check, and production build; then run the [TASK-023](TASK-023-test-harness-and-measurement.md) `e2e/accessibility.spec.ts` on Chromium in both locales against the rebuilt production stack; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the not-authorized screen in English and Arabic, **When** axe-core scans it in Chromium, **Then** zero serious or critical violations are recorded, including no `color-contrast` failure on the "403" code.
- **Given** the updated design token mapping, **When** `theme.test.ts` runs, **Then** it asserts `--unauth-code-fg` uses `--color-secondary-600` and the unauthorized component tokens other than the code color are unchanged.
- **Given** the not-authorized view, **When** it renders, **Then** the localized title, message, back button, RTL/LTR direction, and layout classes remain unchanged.
- **Given** the frontend unit suite, type check, lint, format check, and production build, **When** they run after the fix, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should the not-authorized 403 contrast defect found by [TASK-023](TASK-023-test-harness-and-measurement.md) be routed as a Fix task before continuing [TASK-023](TASK-023-test-harness-and-measurement.md)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create and implement a Fix task for the contrast defect, then continue [TASK-023](TASK-023-test-harness-and-measurement.md) | yes | yes |
| B | Record the failure and leave [TASK-023](TASK-023-test-harness-and-measurement.md) open without touching app code | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-19 ([owner answer](../open-questions/ANSWERS-2026-12-19-task-039-040.md)).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-19
- **Finished:** 2026-12-19
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/styles/theme.test.ts | Modified | Regression assertion that `--unauth-code-fg` maps to `--color-secondary-600` and not the failing pale token (How step 1; AC2). |
| frontend/src/styles/theme.css | Modified | Changed `--unauth-code-fg` from `--color-secondary-200` to `--color-secondary-600`, keeping the other unauthorized tokens unchanged (How step 2; AC1, AC3). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the not-authorized screen in English and Arabic, When axe-core scans it in Chromium, Then zero serious or critical violations are recorded, including no `color-contrast` failure on the "403" code. | Before fix: `e2e/accessibility.spec.ts` failed in en and ar with one serious `color-contrast` node. After rebuilding the production frontend and rerunning Chromium: 2 of 2 locale scans passed. | Pass |
| 2 | Given the updated design token mapping, When `theme.test.ts` runs, Then it asserts `--unauth-code-fg` uses `--color-secondary-600` and the unauthorized component tokens other than the code color are unchanged. | Before fix the new theme test failed on the `secondary-600` assertion; after the token change `src/styles/theme.test.ts` and `src/app/guards/RequireRole.test.tsx` passed 11 of 11 tests. | Pass |
| 3 | Given the not-authorized view, When it renders, Then the localized title, message, back button, RTL/LTR direction, and layout classes remain unchanged. | Only the `--unauth-code-fg` value changed; `RequireRole.test.tsx` still verifies the title, message, back link, layout classes, and Arabic RTL rendering. | Pass |
| 4 | Given the frontend unit suite, type check, lint, format check, and production build, When they run after the fix, Then all pass. | `yarn --cwd frontend test` -> 73 files / 595 tests passed; `typecheck` -> passed; `lint` -> passed; `format:check` -> passed after formatting; `build` -> passed with the pre-existing chunk-size warning. | Pass |

Commands run: `yarn --cwd frontend vitest run src/styles/theme.test.ts` (before: 1 failed; after: passed); `yarn --cwd frontend vitest run src/styles/theme.test.ts src/app/guards/RequireRole.test.tsx` -> 11 passed; `yarn --cwd frontend test` -> 73 files / 595 passed; `yarn --cwd frontend typecheck` -> passed; `yarn --cwd frontend lint` -> passed; `yarn --cwd frontend format:check` -> passed; `yarn --cwd frontend build` -> passed; isolated production build with `VITE_TILE_URL`/`VITE_TILE_ATTRIBUTION`; `E2E_NO_WEBSERVER=1 ... playwright test e2e/accessibility.spec.ts --project=chromium` -> 2 passed. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): frontend visual/accessibility row - changed scope: one design token and its unit test; during editing ran the theme and not-authorized unit tests, typecheck, and lint; before `Done` ran the full frontend suite, typecheck, lint, format check, production build, and the Chromium axe scans in both locales, all pass.

### Deviations
- [DS-040](../design-system/README.md#ds-040) and [tokens.md](../design-system/tokens.md) still describe the prototype's pale `color.secondary.200` value for the 403 code. The runtime token intentionally uses `color.secondary.600` to meet the [DS-017](../design-system/README.md#ds-017) WCAG 2.2 AA baseline and the written approval for this Fix task; recording the accessibility override in the design-system spec is left as a follow-up because spec edits belong to `task-planner`, not this task.

### Follow-ups
- Record the 403 code accessibility override in the design-system token/component notes through `task-planner` so [DS-040](../design-system/README.md#ds-040) and [tokens.md](../design-system/tokens.md) match the implemented value.

