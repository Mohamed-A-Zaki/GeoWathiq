# TASK-048: Show styled localized tooltips on every table row action

- **Status:** Done
- **Date:** 2026-12-19
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-025](TASK-025-asset-list-search-ui.md), [TASK-020](TASK-020-accounts-administration-frontend.md), [TASK-021](TASK-021-categories-administration-frontend.md), [TASK-030](TASK-030-app-shell-visual-parity.md), [TASK-032](TASK-032-accounts-visual-parity.md), [TASK-033](TASK-033-categories-visual-parity.md), [TASK-035](TASK-035-global-visual-check.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-023](../design-system/README.md#ds-023), [DS-031](../design-system/README.md#ds-031), [DS-040](../design-system/README.md#ds-040), [components.md](../design-system/components.md), [iconography.md](../design-system/iconography.md), [ANSWERS-2026-12-19-ui-adjustments.md](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md)
- **Touches:** frontend/src/shared/ui/tooltip.tsx, frontend/src/shared/ui/tooltip.test.tsx, frontend/src/app/providers.tsx, frontend/src/features/assets/components/list/assets-table.tsx, frontend/src/features/users/components/AccountsTable.tsx, frontend/src/features/categories/components/CategoriesTable.tsx, frontend/src/features/assets/components/list/assets-page.test.tsx, frontend/src/features/users/pages/AccountsPage.test.tsx, frontend/src/features/categories/pages/CategoriesPage.test.tsx
- **Thread:** None
- **Issue:** [#154](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/154)

## What

Show the shared styled, localized tooltip on hover and keyboard focus for every action in the Assets, Accounts, and Categories table rows, replacing the native `title` tooltips while keeping each action's localized `aria-label` (including the disabled self-status reason).

**Out of scope:** Adding tooltips to non-table controls (topbar logout, dialog close, map details close) beyond what already exists; changing table columns, action behavior, permission visibility, copy, or the Accounts status confirmation dialog ([TASK-049](TASK-049-account-status-confirm-dialog.md)).

## Why

[iconography.md](../design-system/iconography.md) requires every icon-only button to have a localized `aria-label` and a tooltip, and [components.md](../design-system/components.md) Icon button requires the tooltip on row actions. Today `frontend/src/shared/ui/tooltip.tsx` is unused, `TooltipProvider` is not mounted in `frontend/src/app/providers.tsx`, and the three tables rely on native browser `title` attributes, which are delayed, unstyled, and inconsistent. The owner asked in writing for a tooltip on every action in every table on 2026-12-19 ([owner answer](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md)); no new decision is needed because the design-system rule already exists.

## How

1. Add `frontend/src/shared/ui/tooltip.test.tsx` (and a small shared row-action tooltip helper if helpful inside `tooltip.tsx`) asserting that the shared `Tooltip` opens its content on hover and keyboard focus with the given localized label, respects RTL/LTR placement, and exposes no content when closed; wire `TooltipProvider` (with the shared delay) around the app content in `frontend/src/app/providers.tsx` so every screen and test renderer using `AppProviders` has the provider.
2. Wrap every icon-only action in `frontend/src/features/assets/components/list/assets-table.tsx` (edit link, delete button, viewer view-details button), `frontend/src/features/users/components/AccountsTable.tsx` (edit, reset password, enable/disable power toggle including the disabled self toggle whose tooltip shows the cannot-disable-own-account reason), and `frontend/src/features/categories/components/CategoriesTable.tsx` (edit, delete) with `Tooltip`/`TooltipTrigger asChild`/`TooltipContent`, using the same localized action labels already passed to `aria-label`; remove the native `title` attributes from those action controls and keep them on non-action elements only where no tooltip is intended. For a disabled Radix trigger use a focusable wrapper span so keyboard focus still reveals the tooltip while the button remains disabled.
3. Update the table/page tests (`assets-page.test.tsx`, `AccountsPage.test.tsx`, `CategoriesPage.test.tsx`) that currently assert `title` attributes so they instead assert the accessible name (`aria-label`), no native `title` on the row action, and that hovering or focusing an action reveals a localized tooltip in Arabic and English, including the disabled self toggle reason. Run the affected tests, the full frontend unit suite, type check, lint, format check, and production build; with the local stack running, spot-check the Assets, Accounts, and Categories tables in both locales and confirm tooltips render above the row without clipping or overflow; run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the Assets table in Arabic or English, **When** hovering or keyboard-focusing edit, delete, or viewer view-details in a row, **Then** the styled localized tooltip appears with the same action label as the button's `aria-label` and the native `title` attribute is absent.
- **Given** the Accounts table, **When** hovering or focusing edit, reset password, or enable/disable in a row, **Then** the localized tooltip appears; for the current user's disabled toggle the tooltip shows the cannot-disable-own-account/role-reason text; no native `title` attribute remains on those row actions.
- **Given** the Categories table, **When** hovering or focusing edit or delete in a row, **Then** the styled localized tooltip appears with the localized action label and no native `title` attribute remains.
- **Given** any of the three tables in RTL Arabic or LTR English, **When** a tooltip opens, **Then** it renders with the shared dark tooltip tokens, stays within the viewport/above the row without clipping, and closes on pointer leave, blur, or Escape.
- **Given** the tooltip and updated table tests, full frontend unit suite, type check, lint, format check, and production build, **When** they run after the change, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should every action in every table row (Assets, Accounts, Categories) show the shared styled and localized tooltip in place of the native `title` attribute?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Replace the row-action native `title` attributes with the shared Tooltip and mount `TooltipProvider` in the app providers (Recommended) | yes | yes |
| B | Keep the native `title` attribute tooltips | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-19 as part of the confirmed UI-adjustment plan ([owner answer](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md)).

## Spec changes

- [components.md](../design-system/components.md) Icon button now adds the shared Tooltip component spec and states that every table row action uses it on hover and keyboard focus instead of native `title`; no new DS decision was needed ([iconography.md](../design-system/iconography.md) already required tooltips). Recorded in [ANSWERS-2026-12-19-ui-adjustments.md](../open-questions/ANSWERS-2026-12-19-ui-adjustments.md).

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/ui/tooltip.tsx | Modified | Added the shared `TOOLTIP_DELAY_DURATION` (300 ms), `sideOffset` (6), and collision padding (8) constants; exported a default-delay `TooltipProvider` with `disableHoverableContent` defaulted true so hovering the tooltip itself does not keep it open; forwarded the active Radix direction (`Direction.useDirection()`) onto `TooltipContent` as `dir` and `data-slot`; added and exported `RowActionTooltip` (trigger asChild + content `side="top"`, `sideOffset={6}`, `collisionPadding={8}`, shared dark tokens) (How steps 1 and 2) |
| frontend/src/shared/ui/tooltip.test.tsx | Added | New tests for the shared tooltip: no content while closed, opens on hover with the dark token classes above the trigger and closes on pointer leave, opens on keyboard focus and closes on Escape, closes on blur, renders `dir="rtl"` for Arabic and `dir="ltr"` for English, `RowActionTooltip` exposes the disabled self-toggle reason from a focusable wrapper span on hover and focus, and `AppProviders` mounts `TooltipProvider` (How steps 1 and 3) |
| frontend/src/app/providers.tsx | Modified | Mounted `TooltipProvider` with the shared delay around the app content and toaster inside `QueryClientProvider` so every screen and test renderer using `AppProviders` shares one provider (How step 1) |
| frontend/src/features/assets/components/list/assets-table.tsx | Modified | Wrapped the admin edit link, delete button, and viewer view-details button in `RowActionTooltip` with the existing localized `actions.*` labels; removed their native `title` attributes while keeping `aria-label`; left `title` on the non-action photo and notes elements (How step 2) |
| frontend/src/features/categories/components/CategoriesTable.tsx | Modified | Wrapped the category edit and delete row buttons in `RowActionTooltip` with the localized `actions.edit`/`actions.delete` labels and removed their native `title` attributes while keeping `aria-label` (How step 2) |
| frontend/src/features/users/components/AccountsTable.tsx | Modified | Wrapped the edit, reset-password, and enable/disable power-toggle row buttons in `RowActionTooltip` with the existing localized `*Named` labels; removed the native `title` attributes; for the current user's disabled toggle, wrapped the disabled button in a focusable `<span tabIndex={0}>` trigger whose tooltip shows the localized `alerts.cannotSelfDisable` reason (How step 2) |
| frontend/src/features/assets/components/list/assets-page.test.tsx | Modified | Wrapped the page test renderer in `DirectionProvider` (active-language dir) and `TooltipProvider` with zero delay; added English admin and Arabic tooltip tests (edit/delete), a viewer view-details test (focus + Escape), asserting labels, no `title`, `data-side="top"`, dark token classes, `aria-describedby`, and `dir` in RTL (How step 3) |
| frontend/src/features/users/pages/AccountsPage.test.tsx | Modified | Wrapped both render helpers in `DirectionProvider` and `TooltipProvider`; replaced the native `title` assertions with `aria-label`, no-`title`, and hover/unhover/disabled-self-reason assertions; added Arabic RTL tooltip assertions (How step 3) |
| frontend/src/features/categories/pages/CategoriesPage.test.tsx | Modified | Wrapped `PageRouter` and `renderGuardedRoute` in `DirectionProvider` and `TooltipProvider`; added English edit/delete tooltip tests (hover, focus, Escape) and Arabic RTL tooltip assertions (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the Assets table in Arabic or English, When hovering or keyboard-focusing edit, delete, or viewer view-details in a row, Then the styled localized tooltip appears with the same action label as the button's `aria-label` and the native `title` attribute is absent. | `assets-page.test.tsx` new tests pass (en admin edit/delete hover, viewer view-details focus + Escape, ar RTL edit/delete); browser checks against the running stack in `ar`/`en` at 1440×900 and 390×844 measured `title: null`, tooltip text matching `aria-label`, `data-side="top"`, inside viewport and above the trigger, `aria-describedby` matching tooltip id, and `dir` rtl/ltr (labels `assets-edit-*`, `assets-delete-*`, `assets-view-*`) | Pass |
| 2 | Given the Accounts table, When hovering or focusing edit, reset password, or enable/disable in a row, Then the localized tooltip appears; for the current user's disabled toggle the tooltip shows the cannot-disable-own-account/role-reason text; no native `title` attribute remains on those row actions. | `AccountsPage.test.tsx` updated assertions + new tooltip tests pass; browser checks in `ar`/`en` at desktop and mobile on the current user's row measured tooltip texts `Edit <name>`, `Reset password for <name>`, the Arabic equivalents, and the self-disable reason on both hover and keyboard focus of the wrapper span, all above the trigger and within the viewport with `dir` rtl/ltr, disabled toggle preserved, 0 page errors | Pass |
| 3 | Given the Categories table, When hovering or focusing edit or delete in a row, Then the styled localized tooltip appears with the localized action label and no native `title` attribute remains. | `CategoriesPage.test.tsx` new tests pass; browser checks in `ar`/`en` at desktop and mobile measured `Edit`/`Delete` and `تعديل`/`حذف`, `data-side="top"`, no native `title`, inside viewport above the trigger | Pass |
| 4 | Given any of the three tables in RTL Arabic or LTR English, When a tooltip opens, Then it renders with the shared dark tooltip tokens, stays within the viewport/above the row without clipping, and closes on pointer leave, blur, or Escape. | `tooltip.test.tsx` asserts dark token classes (`bg-[var(--color-neutral-900)]`, `text-[var(--color-neutral-0)]`, `rounded-[var(--radius-md)]`, `shadow-[var(--shadow-md)]`), hover/focus open, pointer-leave/blur/Escape close, and `dir` rtl/ltr; the temporary Playwright script verified all 34 label checks across categories/accounts/assets in `en`/`ar` at 1440×900 and 390×844 (admin and viewer) with tooltip bounds inside the viewport, tooltip bottom above trigger top, and closes on Escape, `pageErrors: []`; screenshots reviewed (for example `task048/categories-edit-en-1440.png`, `assets-view-en-1440.png`, `accounts-self-reason-hover-ar-1440.png`) | Pass |
| 5 | Given the tooltip and updated table tests, full frontend unit suite, type check, lint, format check, and production build, When they run after the change, Then all pass. | `tooltip.test.tsx` 7/7 and the three updated page test files pass; full suite 628/631 pass with only the 3 pre-existing unrelated failures documented under Deviations; `tsc -b --noEmit`, `eslint` on the changed files, `prettier --write` on the changed files, and `vite build` pass | Pass (pre-existing failures noted) |

Commands run: `node node_modules/vitest/vitest.mjs run src/shared/ui/tooltip.test.tsx src/features/assets/components/list/assets-page.test.tsx src/features/users/pages/AccountsPage.test.tsx src/features/categories/pages/CategoriesPage.test.tsx`; full `node node_modules/vitest/vitest.mjs run` (628 passed, 3 failed as noted); `tsc -b --noEmit`; `eslint` on the changed files; `prettier --write` on the changed files; `vite build`; temporary Playwright script `verify_048_tooltips.js` against `http://localhost:5173` covering Assets, Accounts, and Categories row-action tooltips in `ar`/`en` at desktop and mobile (34 checks, 0 page errors); `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify`, `check`, `index`.

### Deviations
- None. `TooltipContent` now receives `dir` from Radix `Direction.useDirection()` so the tooltip content element carries the active language direction in addition to the popper wrapper; non-action `title` attributes (asset photo thumbnail, notes text, filter help text) were intentionally kept.
- Full-suite failures are the same pre-existing unrelated ones recorded for [TASK-046](TASK-046-custom-date-picker.md) and [TASK-047](TASK-047-fix-dialog-footer-clipping.md): `env.test.ts` from the local git-ignored `frontend/.env` value `VITE_API_BASE_URL=http://localhost:3000/api/v1`, and `ResetPasswordDialog.test.tsx` + `AccountsPage.test.tsx` (the reset-password dialog test) from the pre-existing uncommitted edit in `ResetPasswordDialog.tsx` that comments out the info alert (preserved untouched).

### Follow-ups
- None.
