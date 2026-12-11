# TASK-043: The language dropdown focus ring renders fully instead of as a clipped border

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-009](TASK-009-shadcn-primitives-and-status-badge.md)
- **Blocked by:** None
- **Sources:** [DS-013](../design-system/README.md#ds-013), [DS-016](../design-system/README.md#ds-016), [DS-017](../design-system/README.md#ds-017)
- **Touches:** `frontend/src/shared/ui/dropdown-menu.tsx`
- **Thread:** None
- **Issue:** [#47](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/47)

## What
The focused option in the language dropdown shows its full [DS-017](../design-system/README.md#ds-017) focus ring inside the menu instead of a clipped box that reads as an item border.

**Out of scope:** changing the focus-ring tokens or the global `:focus-visible` rule, and restyling menu items or separators.

## Why
[DS-017](../design-system/README.md#ds-017) requires a visible focus indicator of `focus.width` in `color.focus.ring` with `focus.offset` offset, and [DS-013](../design-system/README.md#ds-013) keeps elevation border-first. The global rule in `frontend/src/styles/globals.css` draws a 2px ring at a 4px offset, while `DropdownMenuContent` uses `p-1` (4px) and clips overflow, so the ring on the checked option is cut into a straight box border. Found in the bug triage of the `/login` screen built by [TASK-010](TASK-010-i18n-rtl-and-language-switch.md).

## How
1. In `frontend/src/shared/ui/dropdown-menu.tsx`, raise the `DropdownMenuContent` inner padding from `p-1` to `p-2` (8px) so the 2px ring at the 4px offset (6px total) fits inside the menu's padding box and is not clipped by `overflow-x-hidden overflow-y-auto`.
2. Keep the existing item classes, including the `focus:bg-accent` state, and do not suppress the focus ring.
3. Leave the menu's border, radius, shadow, and the separator as they are; no token, copy, or behavior changes.

## Acceptance criteria
- **Given** the language menu open in Arabic, **When** the checked option receives keyboard focus, **Then** the full 2px focus ring with its 4px offset is visible on all four sides inside the menu and no clipped straight border hugs the item.
- **Given** the language menu open with the pointer, **When** the user selects an option, **Then** the selection, persistence, and `lang`/`dir` change still work as in [TASK-010](TASK-010-i18n-rtl-and-language-switch.md).
- **Given** the original [TASK-010](TASK-010-i18n-rtl-and-language-switch.md) acceptance criteria, **When** this fix is verified, **Then** all four still pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Reviewed bug-triage finding 1 (visual defect, implementation) on the `/login` screen; light planning, no options were offered. The fix keeps [DS-017](../design-system/README.md#ds-017) focus geometry and only gives it room inside the menu.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/shared/ui/dropdown-menu.tsx` | Modified | Raised `DropdownMenuContent` inner padding from `p-1` to `p-2` so the [DS-017](../design-system/README.md#ds-017) focus ring fits inside the clipped menu (How steps 1-3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the language menu open in Arabic, When the checked option receives keyboard focus, Then the full 2px focus ring with its 4px offset is visible on all four sides inside the menu and no clipped straight border hugs the item. | Temporary Playwright/Chromium harness on `/login`: keyboard-opened menu focused the checked `العربية` radio item; computed `outline: 2px solid`, `outline-offset: 4px`, content `padding: 8px`, `overflow-x: hidden/overflow-y: auto`; ring box contained in the padding box with gaps 8/49/8/40 px and no scroll overflow. Repeated on a fresh Arabic reload. | Pass |
| 2 | Given the language menu open with the pointer, When the user selects an option, Then the selection, persistence, and `lang`/`dir` change still work as in [TASK-010](TASK-010-i18n-rtl-and-language-switch.md). | Same harness: pointer click on `العربية` produced `html lang=ar`, `dir=rtl`, `localStorage.geowathiq.language=ar`; keyboard selection of English earlier produced `en`/`ltr` and both values survived a reload. | Pass |
| 3 | Given the original [TASK-010](TASK-010-i18n-rtl-and-language-switch.md) acceptance criteria, When this fix is verified, Then all four still pass. | Same harness: (1) fresh context default `ar`/`rtl` with Arabic strings; (2) switch to English becomes `ltr`/`en` and a reload keeps it; (3) `formatNumber`, `formatDate`, and `formatAssetNumber` from `frontend/src/shared/i18n/formatters.ts` returned `1,234`, `11‏/12‏/2026`, `AST-000123` with no Arabic-Indic digits; (4) two `menuitemradio` options, current one `aria-checked=true`, each label carrying its own `lang`/`dir`. | Pass |

Commands run:
- `frontend`: `yarn typecheck` → pass.
- `frontend`: `yarn lint` → pass (0 errors/warnings).
- `frontend`: `yarn prettier --check src/shared/ui/dropdown-menu.tsx` → pass.
- `frontend`: `yarn build` → pass (`tsc -b && vite build`, 2703 modules; chunk-size warning only).
- `frontend`: `yarn format:check` → fails on 5 files created by concurrent in-flight work (`LoginPage.test.tsx`, `features/categories/*`), none touched by this task; the touched `dropdown-menu.tsx` passes its own Prettier check.
- Temporary Playwright/Chromium harness against the Vite dev server on `/login` → 9/9 checks passed; harness, logs, dev server, and generated `frontend/dist` removed after verification.

### Deviations
- None. The working tree contained unrelated uncommitted work from parallel threads during verification (for example the [TASK-044](TASK-044-language-switch-option-direction.md) language-switch label change and [TASK-018](TASK-018-test-foundations-and-auth-smoke.md) test foundations); the AC3 check read each option's `lang`/`dir` from the labelled element as currently rendered, without touching those files.

### Follow-ups
- None.
