# TASK-052: Restyle the toast close button inside the toast bounds

- **Status:** Done
- **Date:** 2026-12-20
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-035](TASK-035-global-visual-check.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040), [DS-044](../design-system/README.md#ds-044), [components.md](../design-system/components.md), [tokens.md](../design-system/tokens.md), [answer](../open-questions/ANSWERS-2026-12-20-ui-adjustments.md)
- **Touches:** frontend/src/shared/ui/sonner.tsx, frontend/src/shared/ui/sonner.test.tsx, frontend/src/styles/theme.css
- **Thread:** None
- **Issue:** [#158](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/158)

## What

Make the toast close (`X`) button always visible inside the toast bounds per [DS-044](../design-system/README.md#ds-044): a 22px transparent circle at the inline-end edge (8px inset, vertically centered) with a white icon at 72% opacity, switching to a full-white icon on a translucent white `rgba(255,255,255,.16)` circular background with a visible focus ring on hover/focus. Reserve 34px inline-end padding on the toast so text never overlaps the button, and remove the grey corner circle that currently overlaps the toast edge.

**Out of scope:** Toast placement, z-index, durations, success/error colors, icons, the `toast` facade API, toast text, and other components.

## Why

On 2026-12-20 the technical owner reported in the chat with an English `/accounts` screenshot that the toast close button's hover design is broken: the default Sonner close button renders as a grey circle transformed outside the toast's corner and hovers to a light grey fill detached from the dark green toast. The toast styling in [components.md](../design-system/components.md) already defines the surface, placement, and a focusable dismiss action; the owner chose the always-visible fitted style in writing on 2026-12-20, recorded as [DS-044](../design-system/README.md#ds-044).

## How

1. Add the toast dismiss-control tokens from [tokens.md](../design-system/tokens.md) to `frontend/src/styles/theme.css`: `--toast-close-size: 22px`, `--toast-close-inset: 8px`, `--toast-close-reserve: 34px`, `--toast-close-fg: rgba(255, 255, 255, 0.72)`, `--toast-close-fg-hover: var(--color-neutral-0)`, `--toast-close-bg: transparent`, `--toast-close-bg-hover: rgba(255, 255, 255, 0.16)`, and `--toast-close-focus-ring: rgba(255, 255, 255, 0.55)`.
2. In `frontend/src/shared/ui/sonner.tsx`, extend the Sonner `toastOptions.classNames` with toast inline-end padding (`pe` using `--toast-close-reserve`) and a `closeButton` class that overrides Sonner's default absolute corner placement: logical `inset-inline-end` at `--toast-close-inset`, `inset-inline-start: auto`, vertical centering inside the toast bounds, `--toast-close-size` square with full radius, transparent background, no border, no corner transform, always visible (`opacity: 1`), icon color `--toast-close-fg`, and hover/focus-visible styles using `--toast-close-bg-hover`, `--toast-close-fg-hover`, and the focus ring token. Keep the localized `closeButtonAriaLabel` and the light-theme token setup unchanged.
3. Add `frontend/src/shared/ui/sonner.test.tsx` covering that the close button renders with the app close-button class, the localized accessible label, and the toast close/reserve classes, and that the toaster keeps its direction/position behavior. Run the affected tests, the full frontend unit suite, type check, lint on the changed files, format check, and production build; with the running stack, trigger success and error toasts in Arabic and English at desktop and mobile widths and verify the close button stays inside the toast bounds at the inline-end edge, has no horizontal overflow, is always visible, shows the hover/focus background and icon color, and dismisses the toast. Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** any success, error, info, or warning toast in English or Arabic, **When** it is visible without hovering, **Then** the close button is visible inside the toast bounds at the inline-end edge (right in English, left in Arabic), vertically centered, with a transparent 22px circular background and no overlap outside the toast edge.
- **Given** the close button in its resting state, **When** it is rendered on the dark toast, **Then** its icon is white at 72% opacity and the toast content has 34px end padding so text does not overlap the control.
- **Given** the close button, **When** it is hovered or keyboard-focused, **Then** its background becomes the translucent white hover color, the icon becomes full white, and keyboard focus shows the visible focus ring.
- **Given** any toast with the close button, **When** it is clicked or activated by keyboard, **Then** the toast is dismissed and the button keeps its localized accessible label.
- **Given** the new toaster test and existing tests, full frontend unit suite, type check, lint, format check, and production build, **When** they run after the change, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the toast close button problem be routed and styled?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Route a new Fix task, record the style as [DS-044](../design-system/README.md#ds-044), and make the close button always visible inside the toast bounds with a translucent white icon that strengthens on hover/focus (Recommended) | yes | yes |
| B | Route a new Fix task but show the close button only while hovering or focusing the toast | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner in the chat on 2026-12-20 ([answer](../open-questions/ANSWERS-2026-12-20-ui-adjustments.md)).

## Spec changes

- [DS-044](../design-system/README.md#ds-044) adds the toast dismiss-control style; [components.md](../design-system/components.md) Toast and [tokens.md](../design-system/tokens.md) Toast are updated with the same values.

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/styles/theme.css | Modified | Added the toast dismiss-control tokens from [tokens.md](../design-system/tokens.md): `--toast-close-size` 22px, `--toast-close-inset` 8px, `--toast-close-reserve` 34px, `--toast-close-fg` `rgba(255, 255, 255, 0.72)`, `--toast-close-fg-hover` `color.neutral.0`, `--toast-close-bg` transparent, `--toast-close-bg-hover` `rgba(255, 255, 255, 0.16)`, and `--toast-close-focus-ring` `rgba(255, 255, 255, 0.55)` (How step 1) |
| frontend/src/shared/ui/sonner.tsx | Modified | Extracted the shared `ToastClassNames` used by `toastOptions.classNames`: the toast reserves inline-end padding (`!py-[10px] !ps-[14px] !pe-[var(--toast-close-reserve)]`) and the close button overrides Sonner's unlayered corner circle with important logical-end placement (`!start-auto !end-[var(--toast-close-inset)]`), vertical centering (`!top-1/2 ![transform:translateY(-50%)]`), the 22px transparent circle, white translucent icon, hover/focus-visible translucent background and full-white icon, focus ring, always-visible opacity, and no border (How step 2) |
| frontend/src/shared/ui/sonner.test.tsx | Added | Tests that the close button renders with the [DS-044](../design-system/README.md#ds-044) classes, the localized accessible label, and the toast reserve/padding classes, and that an RTL error toast keeps the logical end positioning with the mirror direction and dismisses when the close button is clicked (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given any success, error, info, or warning toast in English or Arabic, When it is visible without hovering, Then the close button is visible inside the toast bounds at the inline-end edge (right in English, left in Arabic), vertically centered, with a transparent 22px circular background and no overlap outside the toast edge. | Playwright on the running app with success and error toasts in `en` and `ar` at 1440?900 and 390?844 confirmed the button is `22?22` with `opacity: 1`, `display: flex`, `visibility: visible`, `border-radius: 50%`, no border, inside both toast and viewport bounds, vertically centered, ~8px from the inline-end edge (right in `en`, left in `ar`), with only a `translateY(-11px)` transform and no horizontal transform (screenshots `task052/toasts-en-desktop.png`, `toasts-en-mobile.png`, `toasts-ar-desktop.png`, `toasts-ar-mobile.png`) | Pass |
| 2 | Given the close button in its resting state, When it is rendered on the dark toast, Then its icon is white at 72% opacity and the toast content has 34px end padding so text does not overlap the control. | Playwright measured resting background `rgba(0, 0, 0, 0)` (transparent), icon color `rgba(255, 255, 255, 0.72)`, toast end padding 34px and start padding 14px plus 10px block padding in all four runs, and confirmed the content bounds end before the button edge; the `sonner` test asserts the reserve/padding classes | Pass |
| 3 | Given the close button, When it is hovered or keyboard-focused, Then its background becomes the translucent white hover color, the icon becomes full white, and keyboard focus shows the visible focus ring. | Playwright hovered the button and keyboard-focused it via `Shift+Tab` until it matched `:focus-visible`; computed background was `rgba(255, 255, 255, 0.16)`, icon color `rgb(255, 255, 255)`, and the focus-visible shadow contained a 2px `rgba(255, 255, 255, 0.55)` ring (screenshots `task052/toast-focus-en-desktop.png`, `toast-focus-en-mobile.png`, `toast-focus-ar-desktop.png`, `toast-focus-ar-mobile.png`) | Pass |
| 4 | Given any toast with the close button, When it is clicked or activated by keyboard, Then the toast is dismissed and the button keeps its localized accessible label. | `sonner.test.tsx` clicks the close button with the Arabic label and asserts the toast is removed; Playwright confirmed each toast dismissed on click in all four runs with the localized `aria-label` (`Dismiss notification` / `????? ???????`) and zero toasts left after dismissing both stacked toasts | Pass |
| 5 | Given the new toaster test and existing tests, full frontend unit suite, type check, lint, format check, and production build, When they run after the change, Then all pass. | `sonner.test.tsx` 2/2 pass; full suite 646/649 pass with only the same 3 pre-existing unrelated failures documented under Deviations; `tsc -b --noEmit`, `eslint` on the changed TS/TSX files, `prettier --check` on the changed TS/TSX files, and `vite build` pass | Pass (pre-existing failures noted) |

Commands run: `node node_modules/vitest/vitest.mjs run src/shared/ui/sonner.test.tsx`; full `node node_modules/vitest/vitest.mjs run` (646 passed, 3 failed as noted); `node node_modules/typescript/bin/tsc -b --noEmit`; `node node_modules/eslint/bin/eslint.js` on the changed TS/TSX files; `node node_modules/prettier/bin/prettier.cjs --check` on the changed TS/TSX files (not `theme.css`, whose committed uppercase hex literals are asserted verbatim by `theme.test.ts` and `markers.test.ts`); `node node_modules/vite/bin/vite.js build`; temporary Playwright script `C:\\Users\\Lenovo\\AppData\\Local\\Temp\\opencode\\verify_052_toast.js` against `http://localhost:5173` triggering success and error toasts in `en`/`ar` at 1440?900 and 390?844 (`issues=0`, no page or console errors); `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify`, `check`, `index`.

### Deviations
- Sonner's injected stylesheet is unlayered, so the toast padding and close-button overrides use Tailwind important utilities (including logical `start`/`end` placement); the close button keeps Sonner's accessible button markup and localized `closeButtonAriaLabel`.
- Full-suite failures are the same pre-existing unrelated ones recorded for [TASK-046](TASK-046-custom-date-picker.md), [TASK-047](TASK-047-fix-dialog-footer-clipping.md), [TASK-048](TASK-048-table-action-tooltips.md), [TASK-049](TASK-049-account-status-confirm-dialog.md), [TASK-050](TASK-050-asset-form-discard-changes-dialog.md), and [TASK-051](TASK-051-table-cell-alignment.md): `env.test.ts` from the local git-ignored `frontend/.env` value `VITE_API_BASE_URL=http://localhost:3000/api/v1`, and `ResetPasswordDialog.test.tsx` + `AccountsPage.test.tsx` (the reset-password dialog test) from the pre-existing uncommitted edit in `ResetPasswordDialog.tsx` that comments out the info alert (preserved untouched).
- Local environment note: during this session the demo account `admin.01` became `inactive` in the local database (updated 2026-12-20 01:57 local, not by this task's application code or verification script, which performs no account mutations), so browser verification signed in with the active System Admin `admin.02` using the same demo password. Left unchanged.

### Follow-ups
- None.
