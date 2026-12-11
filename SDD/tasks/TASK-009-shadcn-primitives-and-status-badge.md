# TASK-009: The shared UI layer provides the approved shadcn primitives and status badge

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-008](TASK-008-design-tokens-theme-and-fonts.md)
- **Blocked by:** None
- **Sources:** [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [DS-005](../design-system/README.md#ds-005), [DS-007](../design-system/README.md#ds-007), [DS-016](../design-system/README.md#ds-016), [DS-017](../design-system/README.md#ds-017), [ARCH-021](../ARCHITECTURE.md#arch-021), [ARCH-022](../ARCHITECTURE.md#arch-022)
- **Touches:** `frontend/components.json`, `frontend/src/shared/ui/`, `frontend/src/shared/components/`, `frontend/src/shared/lib/cn.ts`, `frontend/package.json`
- **Thread:** None
- **Issue:** [#13](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/13)

## What
The shared UI layer contains the design-system primitives and the status badge used by every feature.

**Out of scope:** composed feature blocks (asset filter bar, map panel) and page-level layouts (their feature tasks).

## Why
[TDR-004](../tdrs/TDR-004-shadcn-ui.md) chose shadcn/ui, [ARCH-021](../ARCHITECTURE.md#arch-021) places its copies in `shared/ui/`, and [ARCH-022](../ARCHITECTURE.md#arch-022) places composed blocks in `shared/components/`. The design system inventory ([DS-016](../design-system/README.md#ds-016)) and the status color decision ([DS-007](../design-system/README.md#ds-007)) define the components the screens need.

## How
1. Initialize shadcn/ui for Tailwind v4 with the project aliases (`@/shared/ui`, `@/shared/lib`) and write `frontend/components.json`.
2. Add the primitives from the inventory: Button, Input, Textarea, Label, Select, Form (react-hook-form + zod), Dialog, AlertDialog, Sheet, DropdownMenu, Table, Pagination, Badge, Card, Alert, Sonner/Toast, Skeleton, Tooltip, Separator, and Tabs only if a screen uses them.
3. Install `lucide-react`, `react-hook-form`, `zod`, `@hookform/resolvers`, `clsx`, `tailwind-merge`, and `class-variance-authority`; add `cn()` in `frontend/src/shared/lib/cn.ts`.
4. Add a shared `status-badge` in `frontend/src/shared/components/` with variants `good`, `maintenance`, `out`, and `info`, each rendering an icon plus status text and using only `color.status.*`/`badge.*` tokens; never color alone.
5. Confirm dialog, focus-visible, Escape, label, and tab order behavior against [DS-017](../design-system/README.md#ds-017); do not add dark-mode variants.

## Acceptance criteria
- **Given** the shared UI layer, **When** a feature imports a primitive, **Then** it comes from `@/shared/ui` and the feature does not redefine it.
- **Given** each asset status, **When** the status badge renders, **Then** it shows an icon and the localized status text with the matching semantic token, not color alone.
- **Given** a dialog, **When** it opens by keyboard and Escape is pressed, **Then** focus moves inside, Escape closes it, and focus returns to the trigger.
- **Given** the app, **When** `yarn typecheck` and `yarn lint` run, **Then** the added primitives pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/components.json | Created | shadcn/ui config: `new-york`, `src/styles/theme.css`, aliases `@/shared/ui`, `@/shared/components`, `@/shared/lib` (How step 1) |
| frontend/src/shared/lib/cn.ts | Created | `cn()` via `clsx` + `tailwind-merge` (How step 3) |
| frontend/src/shared/components/status-badge.tsx | Created | `StatusBadge` with `good`/`maintenance`/`out`/`info`, Lucide icon + caller-supplied localized label, status/badge tokens only (How step 4) |
| frontend/src/shared/ui/*.tsx | Created | 19 primitives: button, input, textarea, label, select, form, dialog, alert-dialog, sheet, dropdown-menu, table, pagination, badge, card, alert, sonner, skeleton, tooltip, separator (How step 2) |
| frontend/src/shared/ui/button.tsx | Customized | Token variants/sizes (`primary`/`secondary`/`ghost`/`destructive`, `sm`/`md`), token disabled states, token-based focus via globals (How steps 2, 5) |
| frontend/src/shared/ui/input.tsx, textarea.tsx, select.tsx | Customized | `input.*` tokens, logical padding, token focus border, disabled and error states (How steps 2, 5) |
| frontend/src/shared/ui/table.tsx, card.tsx, alert.tsx | Customized | Table header/row/border tokens, card `space.4` padding and no shadow, status alert variants (How step 2) |
| frontend/src/shared/ui/dialog.tsx, alert-dialog.tsx, sheet.tsx | Customized | Overlay/modal tokens, `z.*`, `dialog-radius`/`dialog-shadow`, `motion` durations, RTL close-button `end-4` (How steps 2, 5) |
| frontend/src/shared/ui/dropdown-menu.tsx, pagination.tsx, tooltip.tsx | Customized | Logical `ps`/`pe`/`start`/`end` utilities, `z.*` tokens, token shadows/durations (How steps 2, 5) |
| frontend/src/shared/ui/sonner.tsx | Customized | Removed `next-themes`; light-only toaster (How steps 2, 5) |
| frontend/src/styles/globals.css | Modified | Semantic `border-color` default, preset `outline-color`, unlayered `:focus-visible` rule that wins over `outline-none` (How step 5) |
| frontend/src/styles/theme.css | Modified | `@import 'tw-animate-css'` for the primitives' enter/exit utilities (How step 1) |
| frontend/tsconfig.app.json | Modified | `@/*` -> `./src/*` path mapping; dropped deprecated `baseUrl` (How step 1) |
| frontend/vite.config.ts | Modified | Vite `@` alias to `./src` (How step 1) |
| frontend/package.json, frontend/yarn.lock | Modified | Added `lucide-react`, `react-hook-form`, `zod`, `@hookform/resolvers`, `clsx`, `tailwind-merge`, `class-variance-authority`, `tw-animate-css`; removed accidental `cn`/`next-themes` (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the shared UI layer, When a feature imports a primitive, Then it comes from `@/shared/ui` and the feature does not redefine it. | Temporary RTL page imported `Button`/`Dialog` from `@/shared/ui` and `StatusBadge` from `@/shared/components`; Vite served it and Playwright loaded it with 0 console errors. `yarn typecheck` and `yarn build` resolve the alias. Temporary page removed. | Pass |
| 2 | Given each asset status, When the status badge renders, Then it shows an icon and the localized status text with the matching semantic token, not color alone. | Playwright rendered all four variants: each had `data-status`, one `svg[aria-hidden="true"]`, the Arabic label (`بحالة جيدة`, `يحتاج صيانة`, `خارج الخدمة`, `معلومة`), the expected `--badge-bg-*`/`--color-status-info-bg` class, and a non-transparent computed background. | Pass |
| 3 | Given a dialog, When it opens by keyboard and Escape is pressed, Then focus moves inside, Escape closes it, and focus returns to the trigger. | Playwright: `Tab` focused the trigger with computed `outline: 2px solid rgb(54,86,111)` at `4px` offset; `Enter` opened the dialog and focus was inside `[data-slot="dialog-content"]`; `Escape` detached the dialog and focus returned to `#open-dialog`. | Pass |
| 4 | Given the app, When `yarn typecheck` and `yarn lint` run, Then the added primitives pass. | `yarn typecheck` clean; `yarn lint` clean (0 errors/warnings); `yarn build` clean (127 modules). | Pass |

Commands run: `yarn add lucide-react react-hook-form zod @hookform/resolvers clsx tailwind-merge class-variance-authority` : success; `yarn add tw-animate-css` : success; `yarn remove cn next-themes` : success; `npx --yes shadcn@latest add button input textarea label select form dialog alert-dialog sheet dropdown-menu table pagination badge card alert sonner skeleton tooltip separator --yes --overwrite` : success; `yarn format` : success; `yarn typecheck` : success; `yarn lint` : success; `yarn build` : success; temporary Playwright harness against `vite` : all checks passed.

### Deviations
- The shadcn CLI wrote into a literal `frontend/@/shared/ui/` directory on Windows (alias path bug); the files were moved to `frontend/src/shared/ui/` and `frontend/@` was deleted. No content change beyond the fixes below.
- Files outside the task's `Touches` were edited because the primitives cannot work without them: `frontend/tsconfig.app.json` and `frontend/vite.config.ts` for `@/*`, and `frontend/src/styles/theme.css` / `globals.css` for the shadcn border, animation, and [DS-017](../design-system/README.md#ds-017) focus integration. No spec was changed.
- `baseUrl` was omitted from `tsconfig.app.json` because TypeScript 6 reports it as deprecated; `paths` resolves relative to the tsconfig without it.
- The focus-visible rule was moved outside `@layer base` and `outline-color` is preset to `color.focus.ring`, because the primitives' `outline-none` utilities sit in the utilities layer and were suppressing the base focus rule; without the preset the ring also transitioned from `currentColor` on focus.
- `tw-animate-css` was added after the initial install because the generated primitives use `animate-in`/`fade-in-0`/`slide-in-from-*`; without it those classes produce no CSS.
- `eslint-disable react-refresh/only-export-components` was added to `button.tsx`, `badge.tsx`, and `form.tsx` for shadcn's `buttonVariants`, `badgeVariants`, and `useFormField` exports.

### Follow-ups
- Localize the remaining hardcoded English primitive strings/ARIA labels (`Close`, Pagination `Previous`/`Next`/`More pages`, Sheet `Toggle Sidebar`, etc.) in [TASK-010](TASK-010-i18n-rtl-and-language-switch.md).
- Add automated component tests for the four status variants and dialog keyboard/focus behavior in [TASK-018](TASK-018-test-foundations-and-auth-smoke.md); this task verified them with a temporary Playwright harness because the test stack is out of scope.
- Sheet `side` variants (`left`/`right`) remain physical; confirm feature usage against RTL when the screens are built.
- Remaining shadcn default utilities such as `text-white` and `bg-muted/50` are not token aliases; consider a later polish pass if strict token-only styling is required.
