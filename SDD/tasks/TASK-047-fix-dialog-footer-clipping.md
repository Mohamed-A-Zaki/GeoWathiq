# TASK-047: Fix the clipped dialog footer in the blocked category delete and asset delete dialogs

- **Status:** Done
- **Date:** 2026-12-19
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-021](TASK-021-categories-administration-frontend.md), [TASK-016](TASK-016-asset-form-frontend.md), [TASK-033](TASK-033-categories-visual-parity.md), [TASK-035](TASK-035-global-visual-check.md)
- **Blocked by:** None
- **Sources:** [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040), [components.md](../design-system/components.md), [ANSWERS-2026-12-19-ui-adjustments.md](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md)
- **Touches:** frontend/src/features/categories/components/DeleteCategoryDialog.tsx, frontend/src/features/categories/components/DeleteCategoryDialog.test.tsx, frontend/src/features/assets/components/list/delete-asset-dialog.tsx, frontend/src/features/assets/components/list/delete-asset-dialog.test.tsx
- **Thread:** None
- **Issue:** [#153](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/153)

## What

Fix the dialog footer layout in the blocked category delete dialog and the asset delete dialog so the footer and its buttons stay inside the dialog bounds with correct padding, alignment, and RTL/LTR behavior instead of overflowing or clipping at the dialog edge.

**Out of scope:** Changing delete behavior, copy, warnings, permissions, or the shared `AlertDialog`/`Dialog` primitives; other dialogs that use the default `AlertDialogContent` padding are not edited.

## Why

The owner reported a design problem in the blocked category delete dialog screenshot (`/categories`, in-use category with its asset count and only a cancel action). The dialog content sets `p-0 overflow-hidden`, while the shared `AlertDialogFooter` default carries negative margins (`-mx-[18px] -mb-3.5`) sized for the default content padding; the footer therefore extends outside the zero-padding content box and the action row clips at the dialog edge in RTL/LTR. The same combination exists in the asset delete dialog, which also sets `p-0`. [components.md](../design-system/components.md) Dialog requires the footer inside the modal bounds with readable actions in both directions, and the owner chose this dialog for the fix on 2026-12-19 ([owner answer](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md)).

## How

1. In `DeleteCategoryDialog.test.tsx`, add regression assertions that the dialog content uses zero padding while its footer carries no overflowing negative inline/bottom margins (or otherwise lies within the content bounds) and that the blocked state keeps only the cancel button while the unused state keeps cancel and destructive confirm; add `frontend/src/features/assets/components/list/delete-asset-dialog.test.tsx` with the same footer containment and cancel/confirm assertions; run the tests and confirm the new footer assertions fail against the current classes.
2. In `frontend/src/features/categories/components/DeleteCategoryDialog.tsx` and `frontend/src/features/assets/components/list/delete-asset-dialog.tsx`, adjust the `AlertDialogFooter` classes so the footer sits flush with the content box without negative margins (for example `mx-0 mb-0 mt-0` alongside the existing border-top, background, padding, and `rounded-b` classes), keep the blocked category dialog showing only cancel aligned at the reading-end of the footer, and verify no button or border clips in RTL and LTR at mobile and desktop widths. Keep the existing dialog shell, max-width, warning/error alerts, and focus behavior unchanged.
3. Run the two dialog test files, the full frontend unit suite, type check, lint, format check, and production build. With the local stack running, open `/categories` with an in-use category (for example "Traffic signs" / "إشارات المرور") in Arabic and English at mobile and desktop widths and confirm the footer and lone cancel button stay inside the dialog with no clipping; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the blocked category delete dialog in Arabic or English at mobile or desktop width, **When** it renders for an in-use category, **Then** the warning alert shows the category name and in-use count and the footer stays fully inside the rounded dialog bounds with only the cancel button aligned to the reading end and no clipping.
- **Given** the unused category delete dialog, **When** it renders, **Then** the cancel and destructive confirm buttons sit inside the footer bounds with correct spacing and order in RTL and LTR.
- **Given** the asset delete dialog in both locales, **When** it renders, **Then** its cancel and destructive confirm buttons sit inside the footer bounds without overflow or clipping.
- **Given** the dialog regression tests, full frontend unit suite, type check, lint, format check, and production build, **When** they run after the fix, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should the design problem reported in the modal screenshot (blocked category delete dialog with the lone cancel action and unbalanced layout) be routed as this Fix task for the dialog footer layout in the blocked category delete and asset delete dialogs?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Fix the dialog layout, footer, and alert in the blocked category delete dialog per the design system, covering the shared footer defect also present in the asset delete dialog (Recommended) | yes | yes |
| B | Route it as the native date-picker popup issue only, solved by [TASK-046](TASK-046-custom-date-picker.md) | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-19 ([owner answer](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md)).

## Spec changes

- [components.md](../design-system/components.md) Dialog shell now states that footers stay inside the modal bounds without negative margins that overflow or clip when a dialog uses zero inner padding, and adds the blocked category delete footer/alert wording; recorded in [ANSWERS-2026-12-19-ui-adjustments.md](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md).

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/features/categories/components/DeleteCategoryDialog.tsx | Modified | Replaced the footer's inherited negative margins and `sm:justify-end` with `mx-0 mt-0 mb-0 justify-end` on the zero-padding dialog so the footer and its actions stay flush inside the rounded bounds in RTL and LTR, and made the blocked state's lone cancel button self-end aligned to the reading end (How step 2) |
| frontend/src/features/assets/components/list/delete-asset-dialog.tsx | Modified | Added `mx-0 mt-0 mb-0 justify-end` to the zero-padding dialog's footer so cancel and destructive confirm stay inside the bounds without overflow (How step 2) |
| frontend/src/features/categories/components/DeleteCategoryDialog.test.tsx | Modified | Added `expectFooterContained` assertions (zero-padding content, no negative margins, full-width footer classes) and two tests covering the unused (cancel + destructive confirm, justified end) and blocked (single cancel button aligned self-end) footer states (How step 1) |
| frontend/src/features/assets/components/list/delete-asset-dialog.test.tsx | Added | New regression test file for the asset delete dialog: footer containment and cancel/confirm bounds, localized Arabic copy, successful delete + toast + close, cancel without mutation, not-found error, and pending busy state (How step 1) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the blocked category delete dialog in Arabic or English at mobile or desktop width, When it renders for an in-use category, Then the warning alert shows the category name and in-use count and the footer stays fully inside the rounded dialog bounds with only the cancel button aligned to the reading end and no clipping. | `DeleteCategoryDialog.test.tsx` blocked test asserts the warning alert, single cancel button with `self-end`, and footer classes; browser checks against the running stack at 1440×900 and 390×844 in `ar` and `en` measured `footerInside: true`, `footerNoOverflow: true`, `hasWarningAlert: true`, one footer button (`إلغاء` / `Cancel`) inside the footer bounds, 0 page errors; reviewed settled screenshots (`task047/blocked-category-*-desktop.png`, `*-mobile.png`) | Pass |
| 2 | Given the unused category delete dialog, When it renders, Then the cancel and destructive confirm buttons sit inside the footer bounds with correct spacing and order in RTL and LTR. | `DeleteCategoryDialog.test.tsx` unused-state test asserts the footer has `justify-end` with both `Cancel` and `Delete` buttons and no negative margins; browser checks in `ar` and `en` at desktop and mobile measured both buttons inside the footer (`insideFooter: true`), footer inside the dialog, no horizontal overflow | Pass |
| 3 | Given the asset delete dialog in both locales, When it renders, Then its cancel and destructive confirm buttons sit inside the footer bounds without overflow or clipping. | `delete-asset-dialog.test.tsx` 6/6 tests pass (containment, Arabic copy, delete flow, cancel, not-found, pending); browser checks in `ar` and `en` at desktop and mobile measured `footerInside: true`, `footerNoHorizontalOverflow: true`, `dialogNoHorizontalOverflow: true`, both buttons 36px high inside the footer; reviewed settled English screenshot | Pass |
| 4 | Given the dialog regression tests, full frontend unit suite, type check, lint, format check, and production build, When they run after the fix, Then all pass. | Both dialog test files 15/15 pass; full suite 616/619 pass with only the 3 pre-existing unrelated failures documented under Deviations; `tsc -b --noEmit`, `eslint` on the four files, `prettier --write` on the four files, and `vite build` pass | Pass (pre-existing failures noted) |

Commands run: `node node_modules/vitest/vitest.mjs run src/features/categories/components/DeleteCategoryDialog.test.tsx src/features/assets/components/list/delete-asset-dialog.test.tsx` (new footer assertions failed before the class fix with 4 failures, then 15/15 passed); full `node node_modules/vitest/vitest.mjs run` (616 passed, 3 failed as noted); `tsc -b --noEmit`; `eslint` on the touched files; `prettier --write` on the touched files; `vite build`; temporary Playwright verification scripts against `http://localhost:5173` for the blocked category delete dialog and asset delete dialog in `ar`/`en` at desktop and mobile (0 page errors); `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify`, `check`, `index`.

### Deviations
- None. The shared `AlertDialogFooter` primitive was left unchanged as scoped; the fix lives only in the two zero-padding dialogs.
- Full-suite failures are the same pre-existing unrelated ones recorded for [TASK-046](TASK-046-custom-date-picker.md): `env.test.ts` from the local git-ignored `frontend/.env` value `VITE_API_BASE_URL=http://localhost:3000/api/v1`, and `ResetPasswordDialog.test.tsx` + `AccountsPage.test.tsx` from the pre-existing uncommitted edit in `ResetPasswordDialog.tsx` that comments out the info alert (preserved untouched).

### Follow-ups
- None.
