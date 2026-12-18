# TASK-030: Align the authenticated app shell with the approved prototype under DS-040

- **Status:** Blocked
- **Date:** 2026-12-18
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md)
- **Blocked by:** Q1 not approved: this task's Q1 is `Not decided yet` ([visual-parity answer](../open-questions/ANSWERS-2026-12-18-visual-parity.md)); dependencies not Done: [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md); clear when the technical owner records a written Q1 answer and [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md) is `Done`.
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-024](../ARCHITECTURE.md#arch-024), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-039](../ARCHITECTURE.md#arch-039), [DS-001](../design-system/README.md#ds-001), [DS-002](../design-system/README.md#ds-002), [DS-004](../design-system/README.md#ds-004), [DS-005](../design-system/README.md#ds-005), [DS-008](../design-system/README.md#ds-008), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-013](../design-system/README.md#ds-013), [DS-018](../design-system/README.md#ds-018), [DS-023](../design-system/README.md#ds-023), [DS-025](../design-system/README.md#ds-025), [DS-030](../design-system/README.md#ds-030), [DS-031](../design-system/README.md#ds-031), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/app/layouts, frontend/src/shared/components/layout, frontend/src/shared/i18n/locales/ar/shell.json, frontend/src/shared/i18n/locales/en/shell.json
- **Thread:** None
- **Issue:** [#136](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/136)

## What

Bring the authenticated app shell (topbar, brand, language switch, user chip, logout, sidebar navigation, main scroll region, breakpoints, and shell copy) to visual parity with the approved prototype under [DS-040](../design-system/README.md#ds-040).

**Out of scope:** Screen content inside each feature page ([TASK-031](TASK-031-signin-and-not-authorized-visual-parity.md) to [TASK-034](TASK-034-map-foundation-visual-parity.md)), authentication behavior or role permissions, and token/primitive internals ([TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md)).

## Why

[DS-040](../design-system/README.md#ds-040) makes the prototype's layout, ordering, colors, and components binding for all eight screens. The shell frames every authenticated screen, so its 56px topbar, 228px/64px sidebar, active navigation styling, main padding/max-width, and mobile rules must match before per-screen parity can hold.

## How

1. Restyle the topbar to 56px height, surface background, 1px bottom border, padding `0 16px` (`0 10px` at ≤640px), gap 12px, z-index 30: 34px brand logo (radius 6, primary-50 bg, primary-600 fg, primary-100 border), brand name 15px/700, sublabel 11px muted hidden ≤640px; end group gap 8px with language button (globe icon + target language label, 34px high), user chip (28px avatar, name 12px/600, role 10.5px muted, text hidden ≤640px), and logout icon button (34px, localized aria-label, 44px touch hit area).
2. Restyle the sidebar to 228px width (64px at ≤980px), surface, inline-end border, padding 12px (8px ≤980px), gap 2px, nav label 11px muted letter-spacing .02em hidden ≤980px; nav items 13.5px/500 with 18px icons, padding 9px 10px, radius 6px, hover neutral-100, active primary-50/primary-700/primary-100 border 600 weight; keep role-based visibility (Dashboard, Assets, Map, Categories and Accounts for System Admin only) and at ≤980px render centered icon-only items with localized labels/tooltip.
3. Keep the main-only scroll container (`<main>` containing block/clipping boundary, padding `20px 24px 40px`, smooth scroll removed under reduced motion) and `.main-inner` max-width 1240px centered; mobile ≤640px main padding `14px 12px 32px`; preserve shell RTL/LTR direction from [DS-023](../design-system/README.md#ds-023)/[DS-031](../design-system/README.md#ds-031) with `.flip`/logical properties as needed.
4. Remove any demo-only shell elements from the product UI if present (role switcher, demo footer/shell footer/sidebar footer buttons); confirm language switching still updates `<html lang dir>`, persists, and re-renders shell strings; keep product copy per approved PRDs/PRD copy over demo labels.
5. Update shell RTL/layout tests for active item, collapsed icon rail, language switch, user chip, logout accessible name, and responsive classes; run frontend typecheck, lint, format:check, tests, and build.

## Acceptance criteria

- **Given** a desktop viewport (>980px), **When** the authenticated shell renders in Arabic and English, **Then** the topbar is 56px with brand/language/user chip/logout in prototype order, the sidebar is 228px with active-state styling, and main content is constrained to 1240px with prototype padding.
- **Given** a compact viewport (≤980px), **When** the shell renders, **Then** the sidebar collapses to a 64px icon rail with centered icons and hidden labels/nav label, and navigation remains keyboard accessible with localized names.
- **Given** a mobile viewport (≤640px), **When** the shell renders, **Then** topbar padding reduces, brand sublabel and user chip text are hidden, and main padding is `14px 12px 32px` without horizontal clipping.
- **Given** a System Admin versus Viewer, **When** the sidebar renders, **Then** the System Admin sees Categories and Accounts entries and the Viewer does not; the language button, user chip, and logout remain available to both roles.
- **Given** the shell in RTL and LTR, **When** compared with the approved prototype under [DS-040](../design-system/README.md#ds-040), **Then** layout, ordering, colors, and components match the shell excluding demo-only elements and no forced input direction is introduced.
- **Given** the shell code, **When** typecheck, lint, format:check, tests, and build run, **Then** all pass.

## Blockers

- Q1 not approved: [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md) records the visual-parity route only; this task's Q1 awaits the technical owner's written answer.
- Dependency not Done: [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md).

## Open questions

- Should [TASK-030](TASK-030-app-shell-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? : recommended: option A (see Planning decisions)

## Planning decisions

**Q1:** Should [TASK-030](TASK-030-app-shell-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None. [DS-040](../design-system/README.md#ds-040) and the aligned design-system files were recorded through the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).
