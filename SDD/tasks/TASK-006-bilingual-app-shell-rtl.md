# TASK-006: Build the responsive authenticated app shell with fixed navigation and persistent language switching

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-024](../ARCHITECTURE.md#arch-024), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-039](../ARCHITECTURE.md#arch-039), [DS-002](../design-system/README.md#ds-002), [DS-004](../design-system/README.md#ds-004), [DS-005](../design-system/README.md#ds-005), [DS-006](../design-system/README.md#ds-006), [DS-008](../design-system/README.md#ds-008), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-013](../design-system/README.md#ds-013), [DS-014](../design-system/README.md#ds-014), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-023](../design-system/README.md#ds-023), [DS-025](../design-system/README.md#ds-025), [DS-026](../design-system/README.md#ds-026), [DS-030](../design-system/README.md#ds-030), [DS-031](../design-system/README.md#ds-031), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040)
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

None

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

## Implementation record

- **Started:** 2026-12-17
- **Finished:** 2026-12-17
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/i18n/locales/ar/shell.json | Created | Arabic shell namespace for skip link, mobile menu, navigation labels, account menu, page-header back label, and language switch (How 5). |
| frontend/src/shared/i18n/locales/en/shell.json | Created | English shell namespace matching the Arabic keys (How 5). |
| frontend/src/shared/i18n/config.ts | Modified | Registered the ar/en `shell` namespace in resources and `ns` (How 5; approved out-of-Touches edit). |
| frontend/src/shared/hooks/useDirection.ts | Created | Exposes `Direction`, `getDirection`, `isRtlLanguage`, `useDirection`, and `useIsRtl`; subscribes to i18next `languageChanged` so direction consumers re-render (How 3; [DS-018](../design-system/README.md#ds-018), [DS-031](../design-system/README.md#ds-031)). |
| frontend/src/shared/components/layout/BidiText.tsx | Created | Canonical bidi isolation wrapper (`<bdi>` with `[unicode-bidi:isolate]`) for Latin data such as usernames and asset numbers without changing page direction (How 4; [DS-023](../design-system/README.md#ds-023), [DS-031](../design-system/README.md#ds-031)). |
| frontend/src/shared/components/layout/BidiText.test.tsx | Created | Verifies a Latin asset number renders inside `<bdi>` with isolation styling and no `dir` override under an RTL parent (How 4, 5; AC6). |
| frontend/src/shared/components/layout/LanguageSwitch.tsx | Created | Shared target-language toggle showing the target language in its own language/direction with localized accessible name; switches and persists `geowathiq.lang` via `setLanguage` (How 3, 5; AC1). |
| frontend/src/shared/components/layout/LanguageSwitch.test.tsx | Created | Covers Arabic default, immediate English `lang`/`dir`/title update, persistence across remount, toggle back to Arabic, and direction helpers/hook updates (How 3, 5; AC1). |
| frontend/src/shared/components/language-switch.tsx | Modified | Replaced the v1 dropdown with a one-line re-export of the new `layout/LanguageSwitch` so existing auth/Unauthorized page imports keep working (How 3; approved out-of-Touches compatibility shim). |
| frontend/src/app/layouts/navigation.ts | Modified | Updated the navigation model to v2: Dashboard `/`, Assets `/assets`, Map `/map` for both roles; Categories `/categories` and Accounts `/accounts` for `system_admin` only; removed Users (How 2; [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [ARCH-039](../ARCHITECTURE.md#arch-039)). |
| frontend/src/app/layouts/AppShell.tsx | Modified | Rewrote the shell with fixed header/sidebar and main-only scrolling, skip link, `PageHeader` slots via optional `pageHeader`, H-dvh clipped root, role-filtered responsive sidebar, direction-aware mobile sheet drawer with 44 px controls and focus return, `LanguageSwitch`, localized account menu with `<BidiText>` username, and `LogOut` mirroring in RTL; accepts optional `role`, `children`, and `pageHeader` with session/`Outlet` fallbacks (How 1-4; [DS-025](../design-system/README.md#ds-025), [DS-026](../design-system/README.md#ds-026), [DS-030](../design-system/README.md#ds-030), [DS-031](../design-system/README.md#ds-031), [DS-039](../design-system/README.md#ds-039)). |
| frontend/src/app/layouts/AppShell.test.tsx | Modified | Rewrote shell tests for default Arabic RTL and persisted English switch, v2 role navigation for System Admin and Viewer, main-only scroll container structure, page-header slots, mobile drawer accessibility/touch targets/focus return, Latin username isolation, and Outlet fallback (How 1-5; AC1-AC6). |
| frontend/src/features/dashboard/pages/DashboardPage.test.tsx | Modified | Updated the existing `visibleNavigation` expectation to the v2 role-filtered navigation (How 2; AC2, AC3; out-of-Touches test alignment required by the chosen v2 navigation model). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the application renders with no saved language, When the shell mounts, Then Arabic RTL is active; When the user switches to English, Then `lang='en' dir='ltr'` applies immediately and persists after remount. | `src/app/layouts/AppShell.test.tsx > AppShell > renders Arabic RTL by default with no saved language and persists an English switch after remount`; `src/shared/components/layout/LanguageSwitch.test.tsx > LanguageSwitch > shows the target language in its own language and switches to English with persistence`, `... toggles back to Arabic and persists it`, `... exposes direction helpers and updates useDirection when the language changes` | Pass |
| 2 | Given an authenticated Viewer, When navigation renders, Then Dashboard, Assets, and Map appear and Categories and Accounts do not. | `src/app/layouts/AppShell.test.tsx > AppShell > shows only Dashboard, Assets, and Map for an authenticated Viewer`; `... accepts an explicit role prop and keeps Assets active on nested routes` | Pass |
| 3 | Given an authenticated System Admin, When navigation renders, Then Dashboard, Assets, Map, Categories, and Accounts all appear with localized labels. | `src/app/layouts/AppShell.test.tsx > AppShell > shows all five navigation entries with localized labels for a System Admin` (English and Arabic labels, active state, no Users link) | Pass |
| 4 | Given a desktop viewport with long page content, When the page scrolls, Then the header and sidebar remain fixed and only `<main>` scrolls and clips content. | `src/app/layouts/AppShell.test.tsx > AppShell > keeps the main region as the only scroll and clipping container` (root `h-dvh overflow-hidden`, header `shrink-0` not sticky, aside `shrink-0`, single `overflow-y-auto custom-scrollbar` on `<main id="main-content" tabIndex=0>`, skip link target) | Pass |
| 5 | Given a 375 px viewport, When the menu opens, Then navigation is reachable through an accessible drawer with controls at least 44 px high and focus returns correctly on close. | `src/app/layouts/AppShell.test.tsx > AppShell > opens an accessible drawer with 44px controls and returns focus when closed` (Radix dialog named Navigation, all five links with 44 px min-height token and no desktop override, localized 44 px open/close buttons, Escape and close-button dismissal return focus to trigger). Real-browser 375 px rendering is covered by checkpoint E2E/accessibility per [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md). | Pass |
| 6 | Given Latin data such as a username or asset number inside Arabic text, When displayed, Then it remains legible without changing the page direction. | `src/app/layouts/AppShell.test.tsx > AppShell > isolates Latin usernames inside Arabic text without changing page direction` (username inside `<bdi>` with `[unicode-bidi:isolate]`, `<html dir="rtl">` unchanged); `src/shared/components/layout/BidiText.test.tsx > BidiText > isolates a Latin asset number inside Arabic text without changing page direction` | Pass |
| 7 | Given the frontend codebase, When type-check, lint, build, and Vitest tests run, Then all pass. | `yarn typecheck` -> passed (`tsc -b --noEmit`); `yarn lint` -> passed (`eslint .`); `yarn format:check` -> passed; `yarn test` -> 33 test files / 196 tests passed; `yarn build` -> passed (`tsc -b && vite build`, 3421 modules; only Vite's chunk-size warning above 500 kB) | Pass |

Commands run: `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> passed; `yarn test` -> 33 test files / 196 tests passed; `yarn build` -> passed with chunk-size warning only. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): changed scope is frontend behavior with shared shell/i18n code changed (highest applicable row); during editing ran affected Vitest/RTL tests plus typecheck and lint; before `Done` ran the full frontend unit suite, typecheck, lint, format check, and production build; cross-browser E2E, accessibility, and performance checks remain for checkpoints.

### Deviations
- **Q1 - Shell and navigation model.** The repository contained the v1 shell/navigation (Users link, `/users`, role-filtered differently from v2). Options offered: A) Update shell to v2 (Recommended) - update canonical `AppShell`, `navigation.ts`, and `AppShell.test.tsx` to v2 navigation (Dashboard both roles; Accounts `/accounts` admin-only; remove Users), keep the existing account menu with username bidi isolation, and leave `router.tsx` and v1 `/users` untouched for [TASK-007](TASK-007-signin-and-route-guards-frontend.md)/[TASK-020](TASK-020-accounts-administration-frontend.md); B) Keep v1 shell and add separate v2 shell; C) Not decided yet. **Choice:** A - "Update shell to v2" (answered in writing by the technical owner, 2026-12-17, OpenCode session chat). Implemented, plus the existing out-of-Touches `DashboardPage.test.tsx` expectation for `visibleNavigation` was aligned to the v2 navigation keys so the full suite passes; no dashboard page implementation was changed.
- **Q2 - Language switch compatibility.** Old `shared/components/language-switch.tsx` was a Radix dropdown imported by auth/Unauthorized pages. Options offered: A) New toggle + re-export (Recommended) - build target-language toggle at `shared/components/layout/LanguageSwitch.tsx` and make the old path a one-line re-export; B) Replace old file and edit all consumers; C) Not decided yet. **Choice:** A (answered in writing by the technical owner, 2026-12-17, OpenCode session chat). Recorded as an out-of-Touches modification.
- **Q3 - Shell namespace and page header.** Options offered: A) Edit config and reuse existing header (Recommended) - register ar/en `shell` namespace in `shared/i18n/config.ts` and reuse `shared/components/page-header.tsx` through an optional `pageHeader` prop on `AppShell`; B) Keep new keys in `common` and create a duplicate header component; C) Not decided yet. **Choice:** A (answered in writing by the technical owner, 2026-12-17, OpenCode session chat). `shared/i18n/config.ts` edit is outside Touches and recorded above; no duplicate header component was created.
- **Map direction opt-out (How step 4).** No map opt-out or hard-coded `dir` was added in this task: the approved [DS-031](../design-system/README.md#ds-031) rule is page-level direction and map containers follow the page direction, with map behavior owned by [TASK-017](TASK-017-map-foundation-markers-clustering.md)/map tasks (confirmed in the same pre-flight exchange, 2026-12-17).

### Follow-ups
- The account menu shows `session.user.name`; the session user model does not expose a username yet, so when auth/session work ([TASK-002](TASK-002-auth-and-session-backend.md), [TASK-007](TASK-007-signin-and-route-guards-frontend.md), [TASK-009](TASK-009-accounts-administration-backend.md)) surfaces the username, render it through `BidiText` in the shell/account menu.
- The v1 dashboard page still has hardcoded v1 admin quick-access items (including `/users`) and `common` `shell.nav.*` keys; reconcile the dashboard home with the v2 routes/labels in [TASK-027](TASK-027-dashboard-home-frontend.md) and wire `/accounts` routing in [TASK-007](TASK-007-signin-and-route-guards-frontend.md).
- The compatibility re-export at `shared/components/language-switch.tsx` and the duplicate v1 shell keys in `common.json` can be retired after the auth/Unauthorized pages migrate in [TASK-007](TASK-007-signin-and-route-guards-frontend.md).
- Cross-browser E2E verification of the 375 px drawer and accessibility checks are reserved for the feature-completion checkpoint ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)).
