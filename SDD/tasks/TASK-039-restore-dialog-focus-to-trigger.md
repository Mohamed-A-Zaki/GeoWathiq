# TASK-039: Restore focus to the opener when shared dialogs close

- **Status:** Done
- **Date:** 2026-12-19
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md)
- **Blocked by:** None
- **Sources:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033), [DS-017](../design-system/README.md#ds-017), [DS-039](../design-system/README.md#ds-039), TEST-CONDITIONS
- **Touches:** frontend/src/shared/ui/dialog.tsx, frontend/src/shared/ui/alert-dialog.tsx, frontend/src/shared/ui/dialog-focus.test.tsx
- **Thread:** None
- **Issue:** [#145](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/145)

## What

Make every shared `Dialog` and `AlertDialog` return keyboard focus to the control that opened it when the dialog closes by Escape, Cancel, the close button, or a successful action.

**Out of scope:** Changing dialog markup or styling, changing dialog open/close behavior, adding Radix `DialogTrigger`/`AlertDialogTrigger` usages, fixing dialog defects other than focus return, or changing the [TASK-023](TASK-023-test-harness-and-measurement.md) harness.

## Why

The [TASK-023](TASK-023-test-harness-and-measurement.md) manual accessibility checklist requires dialog focus trapping and focus return. In the current app every dialog is a controlled Radix root opened from React state without a `DialogTrigger` or a custom `onCloseAutoFocus`, so Radix prevents its default focus restoration and focus falls to `<body>` after Escape/Cancel. Keyboard and screen-reader users lose their place after every create/edit/delete/reset flow. TEST-CONDITIONS requires dialog focus return as an accessibility acceptance check, and [TASK-023](TASK-023-test-harness-and-measurement.md) forbids fixing app code inside the harness task, so the defect is routed here by the technical owner's written answer.

## How

1. Add `frontend/src/shared/ui/dialog-focus.test.tsx` with regression tests that render a controlled `Dialog` and a controlled `AlertDialog` opened by a page button through state (no Radix trigger component), verify focus moves inside the dialog, close with Escape, and assert focus returns to the opener button; include a test that a caller-provided `onCloseAutoFocus` is still respected. Run the tests and confirm they fail for the reported reason before changing the shared UI.
2. In `frontend/src/shared/ui/dialog.tsx`, capture the previously focused element when `DialogContent` receives `onOpenAutoFocus` (before Radix moves focus inside), then in `onCloseAutoFocus` prevent Radix's default and focus that element again; preserve caller-provided `onOpenAutoFocus`/`onCloseAutoFocus` handlers by invoking them (and let a caller that calls `preventDefault()` keep control).
3. Apply the same focus-return handling to `AlertDialogContent` in `frontend/src/shared/ui/alert-dialog.tsx`.
4. Run the new unit test, the full frontend test suite, type check, lint, format check, and production build; then run the [TASK-023](TASK-023-test-harness-and-measurement.md) `e2e/a11y-manual.spec.ts` dialog focus test and `e2e/accessibility.spec.ts` on Chromium against the rebuilt production stack; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** a dialog opened from a button through controlled React state with no Radix trigger, **When** the user closes it with Escape, Cancel, or the close button, **Then** focus returns to the button that opened it instead of `<body>`.
- **Given** an alert dialog opened from a button through controlled React state, **When** the user cancels it with Escape or Cancel, **Then** focus returns to the button that opened it.
- **Given** a caller that supplies its own `onCloseAutoFocus` handler, **When** the dialog closes, **Then** the caller handler still runs and can take over focus handling.
- **Given** the [TASK-023](TASK-023-test-harness-and-measurement.md) manual accessibility dialog test on Chromium, **When** it runs against the rebuilt production stack, **Then** the "Add category" trigger is focused after Escape from the create dialog.
- **Given** the frontend unit suite, type check, lint, format check, and production build, **When** they run after the fix, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should the dialog focus-return defect found by [TASK-023](TASK-023-test-harness-and-measurement.md) be routed as a Fix task before continuing [TASK-023](TASK-023-test-harness-and-measurement.md)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create and implement a Fix task for the dialog focus-return defect, then continue [TASK-023](TASK-023-test-harness-and-measurement.md) | yes | yes |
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
| frontend/src/shared/ui/dialog.tsx | Modified | Captured the opener in `onOpenAutoFocus` and restored it in `onCloseAutoFocus`, letting a caller handler take over when it prevents the default (How steps 2; AC1, AC3). |
| frontend/src/shared/ui/alert-dialog.tsx | Modified | Same focus capture/restore behavior for `AlertDialogContent` (How step 3; AC2, AC3). |
| frontend/src/shared/ui/dialog-focus.test.tsx | Created | Regression tests for Escape, close-button, alert-dialog cancel, and caller `onCloseAutoFocus` override on controlled dialogs without Radix triggers (How step 1; AC1-AC3). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a dialog opened from a button through controlled React state with no Radix trigger, When the user closes it with Escape, Cancel, or the close button, Then focus returns to the button that opened it instead of `<body>`. | Before fix: `yarn --cwd frontend vitest run src/shared/ui/dialog-focus.test.tsx` failed 3 of 4 tests with focus on `<body>`; after fix: 4 of 4 passed, including Escape and close-button cases. Chromium manual E2E (`e2e/a11y-manual.spec.ts` test "dialog moves focus inside and returns it to the trigger on Escape") passed against the rebuilt production stack. | Pass |
| 2 | Given an alert dialog opened from a button through controlled React state, When the user cancels it with Escape or Cancel, Then focus returns to the button that opened it. | `dialog-focus.test.tsx` alert-dialog Cancel test passed after the fix (it failed before with focus on `<body>`). | Pass |
| 3 | Given a caller that supplies its own `onCloseAutoFocus` handler, When the dialog closes, Then the caller handler still runs and can take over focus handling. | `dialog-focus.test.tsx` "lets a caller onCloseAutoFocus handler take over focus" calls `preventDefault()` and focuses another control; the test passed. | Pass |
| 4 | Given the [TASK-023](TASK-023-test-harness-and-measurement.md) manual accessibility dialog test on Chromium, When it runs against the rebuilt production stack, Then the "Add category" trigger is focused after Escape from the create dialog. | `E2E_NO_WEBSERVER=1 ... playwright test e2e/a11y-manual.spec.ts e2e/accessibility.spec.ts --project=chromium` -> all 5 `a11y-manual` tests passed, including the dialog focus test; the two `accessibility.spec.ts` scans still reported only the [TASK-040](TASK-040-fix-not-authorized-contrast.md) not-authorized contrast violation, which is outside this task's criteria and is fixed by [TASK-040](TASK-040-fix-not-authorized-contrast.md). | Pass |
| 5 | Given the frontend unit suite, type check, lint, format check, and production build, When they run after the fix, Then all pass. | `yarn --cwd frontend test` -> 73 files / 594 tests passed; `typecheck` -> passed; `lint` -> passed; `format:check` -> passed; `build` -> passed with the pre-existing chunk-size warning. | Pass |

Commands run: `yarn --cwd frontend vitest run src/shared/ui/dialog-focus.test.tsx` (before: 3 failed / 1 passed; after: 4 passed); `yarn --cwd frontend test` -> 73 files / 594 passed; `yarn --cwd frontend typecheck` -> passed; `yarn --cwd frontend lint` -> passed; `yarn --cwd frontend format:check` -> passed after formatting the new test; `yarn --cwd frontend build` -> passed; isolated production build with `VITE_TILE_URL`/`VITE_TILE_ATTRIBUTION` to the temporary dist; `E2E_NO_WEBSERVER=1` Playwright Chromium run of `e2e/a11y-manual.spec.ts` and `e2e/accessibility.spec.ts` -> 5 passed, 2 failed only on the [TASK-040](TASK-040-fix-not-authorized-contrast.md) contrast violation. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): frontend behavior/accessibility row - changed scope: shared dialog primitives and a unit test; during editing ran the new unit test, typecheck, and lint; before `Done` ran the full frontend unit suite, typecheck, lint, format check, production build, and the Chromium manual accessibility dialog test, all pass.

### Deviations
- The fix lives in the shared `DialogContent`/`AlertDialogContent` wrappers instead of adding `DialogTrigger` usages or `onCloseAutoFocus` at each call site: every app dialog is controlled by page state and conditionally mounted, so a wrapper-level capture/restore fixes all flows without changing their open/close contracts.

### Follow-ups
- [TASK-040](TASK-040-fix-not-authorized-contrast.md) fixes the remaining serious axe `color-contrast` violation on the not-authorized screen.

