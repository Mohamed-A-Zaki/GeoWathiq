# TASK-030: Align the authenticated app shell with the approved prototype under DS-040

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-006](TASK-006-bilingual-app-shell-rtl.md), [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md)
- **Blocked by:** None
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

None. [TASK-006](TASK-006-bilingual-app-shell-rtl.md) and [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md) are Done; Q1 approved 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

## Open questions

None

## Planning decisions

**Q1:** Should [TASK-030](TASK-030-app-shell-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

## Spec changes

None. [DS-040](../design-system/README.md#ds-040) and the aligned design-system files were recorded through the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/app/layouts/AppShell.tsx | Updated | [DS-040](../design-system/README.md#ds-040) topbar with brand, language button, user chip, and separate logout icon button; persistent sidebar and 64px icon rail; role-filtered active navigation; main scroll container and 1240px centered inner limit (How steps 1-4) |
| frontend/src/app/layouts/AppShell.test.tsx | Updated | Desktop/compact/mobile shell classes and ordering, active navigation, role visibility, language switch persistence, RTL/LTR isolation, and main scroll-container tests (How step 5) |
| frontend/src/shared/i18n/locales/ar/shell.json | Updated | Arabic brand sublabel copy `منصة إدارة الأصول الميدانية` (How step 1) |
| frontend/src/shared/i18n/locales/en/shell.json | Updated | English brand sublabel copy `Field Asset Registry` (How step 1) |
| frontend/src/app/router.test.tsx | Updated | Sign-out test clicks the separate topbar logout button instead of the removed account dropdown (How step 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a desktop viewport (>980px), When the authenticated shell renders in Arabic and English, Then the topbar is 56px with brand/language/user chip/logout in prototype order, the sidebar is 228px with active-state styling, and main content is constrained to 1240px with prototype padding. | `AppShell.test.tsx > restyles the desktop topbar, sidebar, and main limits with prototype order and tokens`; `AppShell.test.tsx > shows all five navigation entries with localized labels for a System Admin and active styling`. | Pass |
| 2 | Given a compact viewport (≤980px), When the shell renders, Then the sidebar collapses to a 64px icon rail with centered icons and hidden labels/nav label, and navigation remains keyboard accessible with localized names. | `AppShell.test.tsx > renders a compact icon rail with hidden labels, localized names, and tooltips` (checks `max-compact` rail classes, hidden label classes, `aria-label`/`title` in English and Arabic, and link `tabIndex`). | Pass |
| 3 | Given a mobile viewport (≤640px), When the shell renders, Then topbar padding reduces, brand sublabel and user chip text are hidden, and main padding is `14px 12px 32px` without horizontal clipping. | `AppShell.test.tsx > hides brand sublabel and user chip text on mobile without clipping the shell` (checks `max-mobile:px-[10px]`, hidden sublabel/chip text with avatar kept, main mobile padding token, and overflow/min-width classes). | Pass |
| 4 | Given a System Admin versus Viewer, When the sidebar renders, Then the System Admin sees Categories and Accounts entries and the Viewer does not; the language button, user chip, and logout remain available to both roles. | `AppShell.test.tsx > shows all five navigation entries...`; `AppShell.test.tsx > shows only Dashboard, Assets, and Map for an authenticated Viewer but keeps account controls`; `AppShell.test.tsx > accepts an explicit role prop and keeps Assets active on nested routes`. | Pass |
| 5 | Given the shell in RTL and LTR, When compared with the approved prototype under [DS-040](../design-system/README.md#ds-040), Then layout, ordering, colors, and components match the shell excluding demo-only elements and no forced input direction is introduced. | `AppShell.test.tsx > renders Arabic RTL by default with no saved language and persists an English switch after remount`; `AppShell.test.tsx > isolates Latin usernames inside Arabic text without forcing element direction`; class assertions use the [DS-040](../design-system/README.md#ds-040) shell tokens and logical properties. Visual check across all screens remains [TASK-035](TASK-035-global-visual-check.md). | Pass |
| 6 | Given the shell code, When typecheck, lint, format:check, tests, and build run, Then all pass. | `yarn typecheck`, `yarn lint`, `yarn format:check`, `yarn test`, `yarn build`. | Pass |

Commands run from `frontend/`: `yarn typecheck` : passed; `yarn lint` : passed; `yarn format:check` : passed; `yarn test` : 72 files / 574 tests passed; `yarn build` : passed (Vite built successfully, existing chunk-size warning only).

### Deviations
- `frontend/src/app/router.test.tsx` is outside the task `Touches` list, but its sign-out test drove the removed account dropdown; updated it to click the new topbar logout button so [DS-040](../design-system/README.md#ds-040) `components.md` (line 150: "logout is a separate icon button in the topbar; no dropdown demo menu") is covered end to end.
- The sidebar keeps `overflow-y-auto overscroll-contain` per the [DS-040](../design-system/README.md#ds-040) shell CSS (`spacing-and-layout.md` says the sidebar scrolls vertically). `<main>` remains the content scroll container and the only `.custom-scrollbar` element; the old "only one overflow-y-auto" assertion was updated accordingly.
- The prototype sidebar label reads "Main menu / القائمة الرئيسية" while existing approved product copy in `shell.json` is "Main navigation / التنقل الرئيسي"; the existing product copy was kept per How step 4.

### Follow-ups
- Existing E2E helpers/specs in `e2e/` that target the removed account dropdown (`e2e/support/auth.ts`) and mobile navigation sheet (`e2e/responsive.spec.ts`) need updating for the separate logout button and the 64px icon rail; `e2e/` is owned by in-progress [TASK-023](TASK-023-test-harness-and-measurement.md) and outside this task's `Touches`.
- [TASK-031](TASK-031-signin-and-not-authorized-visual-parity.md), [TASK-032](TASK-032-accounts-visual-parity.md), and [TASK-033](TASK-033-categories-visual-parity.md) now pass their execution gate and were moved to `Ready`.
