# TASK-006: Build the responsive authenticated app shell with fixed navigation and persistent language switching

- **Status:** Blocked
- **Date:** 2026-12-17
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md)
- **Blocked by:** Dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md); clear when each listed dependency is `Done` (see [tasks/README.md ?6](README.md#6-execution-gate)).
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-024](../ARCHITECTURE.md#arch-024), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-039](../ARCHITECTURE.md#arch-039), [DS-002](../design-system/README.md#ds-002), [DS-004](../design-system/README.md#ds-004), [DS-005](../design-system/README.md#ds-005), [DS-006](../design-system/README.md#ds-006), [DS-008](../design-system/README.md#ds-008), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-013](../design-system/README.md#ds-013), [DS-014](../design-system/README.md#ds-014), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-023](../design-system/README.md#ds-023), [DS-025](../design-system/README.md#ds-025), [DS-026](../design-system/README.md#ds-026), [DS-030](../design-system/README.md#ds-030), [DS-031](../design-system/README.md#ds-031), [DS-039](../design-system/README.md#ds-039)
- **Touches:** frontend/src/app/layouts, frontend/src/shared/components/layout, frontend/src/shared/hooks/useDirection.ts, frontend/src/shared/i18n/locales/ar/shell.json, frontend/src/shared/i18n/locales/en/shell.json
- **Thread:** None
- **Issue:** [#112](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/112)

## What

Create the responsive authenticated shell layout with fixed header and sidebar, main-only scrolling, role-aware navigation slots, a language switch, and logical RTL/LTR layout.

**Out of scope:** Sign-in page, session guards, and router wiring ([TASK-007](TASK-007-signin-and-route-guards-frontend.md)); feature page content ([FEAT-002](../features/FEAT-002-asset-registry.md) to [FEAT-004](../features/FEAT-004-dashboard.md) tasks).

## Why

[PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), and [PRD-041](../prds/PRD-041-supported-browsers.md) require Arabic-first bilingual RTL/LTR behavior and responsive access across supported browsers. [DS-025](../design-system/README.md#ds-025), [DS-030](../design-system/README.md#ds-030), and [DS-031](../design-system/README.md#ds-031) require fixed header/sidebar with only main scrolling and direction-aware layout; [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md) and [ARCH-039](../ARCHITECTURE.md#arch-039) define the navigation entries each role may see.

## How

1. Create `AppShell` in `frontend/src/app/layouts/` accepting the current role and children/Outlet: fixed header and sidebar, `<main>` as the only scroll and clipping container, skip-to-content link, page-header slots (back, title/subtitle, primary action), and scrollbar styling using design tokens ([DS-025](../design-system/README.md#ds-025), [DS-026](../design-system/README.md#ds-026), [DS-030](../design-system/README.md#ds-030)).
2. Render navigation entries with logical properties and active state: Dashboard (`/`), Assets (`/assets`), and Map (`/map`) for both roles; Categories (`/categories`) and Accounts (`/accounts`) only for `system_admin`; include a mobile drawer mode with at least 44 px touch targets and focus management ([DS-017](../design-system/README.md#ds-017), [DS-039](../design-system/README.md#ds-039)).
3. Build the shared `LanguageSwitch` in `shared/components/layout/` toggling `ar` and `en`, persisting `geowathiq.lang`, updating `<html lang dir>` and localized document title; expose direction helpers in `shared/hooks/useDirection.ts`.
4. Apply RTL/LTR rules: logical spacing and alignment, mirror only directional icons, isolate Latin data such as usernames and asset numbers for bidi safety, and let map containers opt out of mirroring where [DS-031](../design-system/README.md#ds-031) requires.
5. Add shell locale namespace files for Arabic and English covering navigation, page header, language switch, skip link, and mobile menu; add Vitest/RTL tests for default RTL, persisted language switch and `dir` update, role-based navigation visibility, main-only scroll container structure, and mobile drawer focus behavior.

## Acceptance criteria

- **Given** the application renders with no saved language, **When** the shell mounts, **Then** Arabic RTL is active; **When** the user switches to English, **Then** `lang='en' dir='ltr'` applies immediately and persists after remount.
- **Given** an authenticated Viewer, **When** navigation renders, **Then** Dashboard, Assets, and Map appear and Categories and Accounts do not.
- **Given** an authenticated System Admin, **When** navigation renders, **Then** Dashboard, Assets, Map, Categories, and Accounts all appear with localized labels.
- **Given** a desktop viewport with long page content, **When** the page scrolls, **Then** the header and sidebar remain fixed and only `<main>` scrolls and clips content.
- **Given** a 375 px viewport, **When** the menu opens, **Then** navigation is reachable through an accessible drawer with controls at least 44 px high and focus returns correctly on close.
- **Given** Latin data such as a username or asset number inside Arabic text, **When** displayed, **Then** it remains legible without changing the page direction.
- **Given** the frontend codebase, **When** type-check, lint, build, and Vitest tests run, **Then** all pass.

## Blockers

- Dependencies not Done: [TASK-003](TASK-003-frontend-platform-foundation.md); each must become `Done` before this task can start (see [tasks/README.md ?6](README.md#6-execution-gate)).

## Open questions

None

## Planning decisions

**Q1:** Should TASK-006 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None
