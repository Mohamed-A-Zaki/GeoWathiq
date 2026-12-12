# TASK-057: Select menu placement and RTL direction

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [DS-016](../design-system/README.md#ds-016), [DS-018](../design-system/README.md#ds-018)
- **Touches:** `frontend/src/app/providers.tsx`, `frontend/src/shared/ui/select.tsx`
- **Thread:** None
- **Issue:** [#63](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/63)

## What
The Select dropdown opens below its trigger (not over/above the input) and follows the application language: aligned to the start edge and keyboard/animation direction reversed in Arabic, LTR in English.

**Out of scope:** every other Radix primitive's styling, the filter/list/map screens, and any label or option string.

## Why
Two visible defects break the Select on every screen. `SelectContent` defaults to `position="item-aligned"`, so the menu overlays the selected item and appears on top of the input (screenshot: asset list filters). Radix also defaults its direction to LTR when no `DirectionProvider`/`dir` is supplied; the app only sets `dir` on `<html>`, which Radix does not read, so in Arabic the menu and its animations are reversed. [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md) and [DS-018](../design-system/README.md#ds-018) require direction to follow the active language.

## How
1. In `frontend/src/app/providers.tsx`, add an inner component (rendered inside `I18nextProvider`) that reads the active language with `useTranslation`, derives `dir` (`rtl` for `ar`, else `ltr`) and wraps the app in `Direction.DirectionProvider` from `radix-ui` so every Radix primitive inherits the direction and re-renders on language change.
2. In `frontend/src/shared/ui/select.tsx`, default `SelectContent` to `position="popper"`, `align="start"`, and `sideOffset={4}` so the menu opens below the trigger aligned to the inline-start edge.
3. Keep the existing logical (`ps-`/`pe-`/`start`/`end`) classes; do not hard-code left/right.
4. Verify `tsc -b` and `vitest` for the assets, map, and users suites.

## Acceptance criteria
- **Given** any Select (asset filter, asset form, user role), **When** it opens, **Then** the menu renders below the trigger and does not cover the input.
- **Given** Arabic is active, **When** a Select opens, **Then** its content is `dir="rtl"` and aligned to the right (inline start).
- **Given** English is active, **When** a Select opens, **Then** its content is `dir="ltr"` and aligned to the left (inline start).
- **Given** the user switches language, **When** a Select opens afterwards, **Then** the direction reflects the new language without a reload.
- **Given** the frontend, **When** `tsc -b --noEmit` and `vitest run` execute, **Then** they pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** How should the dropdown be positioned?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Below the trigger, aligned to the inline start (popper) | ✅ | ✅ |
| B | Keep item-aligned | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A.

## Implementation record

### Result
`AppDirection` now wraps the app in `Direction.DirectionProvider`, deriving `rtl`/`ltr` from the active i18n language, and `SelectContent` defaults to popper placement aligned to the inline start.

### Verification
| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `vitest run` (frontend, 95 tests) | Pass |
| `npm run build` | Pass |

## Spec changes
None.
