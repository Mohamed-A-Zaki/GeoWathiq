# TASK-044: Language switch options keep one consistent indicator and text direction

- **Status:** Done
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** [TASK-010](TASK-010-i18n-rtl-and-language-switch.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [DS-016](../design-system/README.md#ds-016), [DS-018](../design-system/README.md#ds-018)
- **Touches:** `frontend/src/shared/components/language-switch.tsx`
- **Thread:** None
- **Issue:** [#48](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/48)

## What
Both language options keep the radio indicator and text alignment on the page's start side, while only the option label itself follows its own language direction.

**Out of scope:** changing the language list, the persistence key, or the menu trigger's variant and size.

## Why
[DS-018](../design-system/README.md#ds-018) switches direction once at the document root and mirrors layout with logical properties, and [DS-016](../design-system/README.md#ds-016) says the language switch labels each option in its own language. `frontend/src/shared/components/language-switch.tsx` puts `dir` on the whole `DropdownMenuRadioItem`; because the item uses the logical `ps-8 pe-2 start-2` classes, each option flips its radio dot and text alignment to the opposite side (Arabic right, English left). Found in the bug triage of the `/login` screen built by [TASK-010](TASK-010-i18n-rtl-and-language-switch.md).

## How
1. In `frontend/src/shared/components/language-switch.tsx`, remove `dir` from `DropdownMenuRadioItem` so the item keeps the document direction and a single indicator side.
2. Move the per-language direction onto the label text only, for example `<span lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}>`, keeping `lang` for correct pronunciation.
3. Apply the same isolation to the trigger's label span so the current language name keeps its own direction on either page direction.
4. Keep the radio selection, `setLanguage`, `localStorage` persistence, and keyboard behavior unchanged.

## Acceptance criteria
- **Given** Arabic is active and the switch menu is open, **When** it renders, **Then** both option indicators are on the right (inline-start) and both labels are readable in their own language.
- **Given** English is active and the switch menu is open, **When** it renders, **Then** both option indicators are on the left (inline-start) and both labels are readable in their own language.
- **Given** the menu, **When** the user selects the other language by pointer or keyboard, **Then** the interface direction, strings, and saved preference change exactly as in [TASK-010](TASK-010-i18n-rtl-and-language-switch.md).
- **Given** the original [TASK-010](TASK-010-i18n-rtl-and-language-switch.md) acceptance criteria, **When** this fix is verified, **Then** all four still pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Reviewed bug-triage finding 2 (direction defect, implementation) on the `/login` screen; light planning, no options were offered. The fix keeps logical properties and [DS-018](../design-system/README.md#ds-018)'s single root direction, and moves language direction to the text run only.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-11
- **Finished:** 2026-12-11
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `frontend/src/shared/components/language-switch.tsx` | Modified | Removed `dir` from `DropdownMenuRadioItem`; moved each option's direction onto its label span, applied the same isolation to the trigger label, passed the active direction to the menu root, and opted the component out of React Compiler memoization so the singleton language is re-read after switching (How steps 1-4) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given Arabic is active and the switch menu is open, When it renders, Then both option indicators are on the right (inline-start) and both labels are readable in their own language. | Browser harness (Chromium 1259 via Playwright): both indicators at x 129-143 inside items at x 9-151 (8 px from the right edge for both); label spans `lang=ar dir=rtl` and `lang=en dir=ltr`, computed directions `rtl`/`ltr`, no clipping. | Pass |
| 2 | Given English is active and the switch menu is open, When it renders, Then both option indicators are on the left (inline-start) and both labels are readable in their own language. | Browser harness: both indicators at x 881-895 inside items at x 873-1015 (8 px from the left edge for both); same label spans and directions as above. | Pass |
| 3 | Given the menu, When the user selects the other language by pointer or keyboard, Then the interface direction, strings, and saved preference change exactly as in [TASK-010](TASK-010-i18n-rtl-and-language-switch.md). | Pointer to English: `lang=en`, `dir=ltr`, stored `en`, submit "Sign in". Keyboard (ArrowDown + Enter) to Arabic: `lang=ar`, `dir=rtl`, stored `ar`, submit "تسجيل الدخول". | Pass |
| 4 | Given the original [TASK-010](TASK-010-i18n-rtl-and-language-switch.md) acceptance criteria, When this fix is verified, Then all four still pass. | Harness re-ran [TASK-010](TASK-010-i18n-rtl-and-language-switch.md) checks: fresh visit Arabic/RTL with Arabic strings; reload keeps the choice; Western digits (`1,234`, `2026`, `AST-000123`); two `menuitemradio` options, the current one checked, each label carrying its own `lang`/`dir`, reachable by keyboard. | Pass |

Commands run:
- `frontend`: `yarn prettier --check src/shared/components/language-switch.tsx` → pass.
- `frontend`: `yarn lint` → pass (0 errors/warnings).
- `frontend`: `yarn typecheck` → pass.
- `frontend`: `yarn build` → pass (`tsc -b && vite build`, 2703 modules).
- Temporary Playwright harness against the Vite dev server → 10/10 checks passed; harness and dev server removed after verification.

### Deviations
- How step 1 says the item should keep the document direction, but Radix `DropdownMenu` defaults to LTR regardless of `<html dir>`. Added `dir` to the `DropdownMenu` root so the menu inherits the active page direction; no spec change.
- The React Compiler memoized `getCurrentLanguage()` and kept the trigger label and menu direction stale after a switch. Added the `'use no memo'` directive so the singleton is re-read on each render; this is what makes AC3 hold without a reload.

### Follow-ups
- Add a permanent Vitest/React Testing Library regression test for the indicator side, the per-label `lang`/`dir`, and the live trigger label after switching, when [TASK-018](TASK-018-test-foundations-and-auth-smoke.md) brings the test foundations.
