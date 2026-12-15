# TASK-092: Role-based landing route and dashboard home layout

- **Status:** Done
- **Date:** 2026-12-15
- **Feature:** [FEAT-004](../features/FEAT-004-dashboard.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-037](../prds/PRD-037-role-based-landing-dashboard-home.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md), [DS-016](../design-system/README.md#ds-016), [DS-022](../design-system/README.md#ds-022), [DS-028](../design-system/README.md#ds-028), [DS-029](../design-system/README.md#ds-029), [DS-032](../design-system/README.md#ds-032), [ARCH-031](../ARCHITECTURE.md#arch-031), [ARCH-039](../ARCHITECTURE.md#arch-039)
- **Touches:** `frontend/src/shared/lib/roles.ts`, `frontend/src/app/layouts/navigation.ts`, `frontend/src/app/layouts/AppShell.test.tsx`, `frontend/src/app/router.tsx`, `frontend/src/app/router.test.tsx`, `frontend/src/app/pages/HomePage.tsx`, `frontend/src/features/dashboard/pages/DashboardPage.tsx`, `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`, `frontend/src/shared/i18n/locales/ar/common.json`, `frontend/src/shared/i18n/locales/en/common.json`, `frontend/src/shared/i18n/locales/ar/dashboard.json`, `frontend/src/shared/i18n/locales/en/dashboard.json`, `e2e/auth-smoke.spec.ts`, `e2e/dashboard.spec.ts`, `e2e/viewer-access.spec.ts`
- **Thread:** None
- **Issue:** [#99](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/99)

## What
The app's root route is a role-based landing: a System Admin lands on `/` and sees the dashboard home with welcome, role badge, quick-access cards, KPI tiles, and charts in that order, while a Viewer is sent to `/assets`; `/dashboard` redirects a System Admin to `/` and the Home navigation item is removed.

**Out of scope:** backend endpoints and dashboard indicator calculations, changing [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md), new roles, new design tokens or colors/fonts, and changes to the asset, map, user, or category pages.

## Why
[PRD-037](../prds/PRD-037-role-based-landing-dashboard-home.md) makes the dashboard the System Admin's landing page and moves the old home page's welcome, role, and section cards into it, while keeping the dashboard admin-only ([PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md)) and sending the Viewer to the assets list. [DS-032](../design-system/README.md#ds-032) fixes the dashboard home order and reuses the existing card-link styling and compact tokens. [ARCH-039](../ARCHITECTURE.md#arch-039) records the root landing and `/dashboard` redirect behavior.

## How
1. Create `frontend/src/shared/lib/roles.ts` with `SYSTEM_ADMIN_ROLE`, `isSystemAdmin(role)`, and `roleLabelKey(role)` returning `roles.systemAdmin` or `roles.viewer`. In `frontend/src/app/layouts/navigation.ts`, import these helpers and re-export them for existing app imports; remove the `home` key and item; order `APP_NAVIGATION` as Dashboard (`to: '/'`, admin-only), Assets, Map, Users, Categories. Keep `visibleNavigation` filtering by role so a Viewer sees only Assets and Map.
2. In `frontend/src/app/router.tsx`, export a `LandingRoute` component that reads the session role: when `isSystemAdmin(role)` render `<DashboardRoute />`, otherwise return `<Navigate to="/assets" replace />`. Use `<LandingRoute />` as the index route at `/`. Replace the `/dashboard` route element with `<SystemAdminRoute><Navigate to="/" replace /></SystemAdminRoute>` so a System Admin is redirected to `/` while a Viewer still reaches `/403`. Remove the `HomePage` import and delete `frontend/src/app/pages/HomePage.tsx`.
3. In `frontend/src/features/dashboard/pages/DashboardPage.tsx`, read the signed-in user from `useSessionStore` and the localized role key via `roleLabelKey` from `@/shared/lib/roles`. Render a header with the Dashboard `h1` title, a welcome line `t('welcome', { name })`, and a `Badge variant="secondary"` containing the localized role. Add a labelled quick-access section with cards linking to Assets (`/assets`), Map (`/map`), Users (`/users`), and Categories (`/categories`) using the existing Lucide icons and the old home card-link styling (icon tile, localized `shell.nav.<key>` label, directional `ArrowRight` that mirrors in RTL, responsive grid `sm:grid-cols-2 xl:grid-cols-4`). Render the header and quick-access section before the error/loading/summary states; keep KPI tiles, by-status/by-category charts, tables, loading, error/retry, and empty behavior unchanged below the cards.
4. In `frontend/src/shared/i18n/locales/en/dashboard.json` and `ar/dashboard.json`, add `welcome` and `quickLinksTitle` matching the old home welcome and a quick-access heading. In both `common.json` files remove `shell.nav.home` and the `home` block; keep roles and dashboard navigation labels.
5. Update unit tests:
   - `DashboardPage.test.tsx`: wrap renders in `MemoryRouter`; test that the header shows the welcome line with the user's name and the role badge, the four quick-access links point to their routes, the Dashboard card is absent, DOM order is header → quick-access section → KPI cards → breakdown cards, and the existing indicator/loading/error/table tests still pass. Update the navigation assertion so the admin dashboard item uses `/` and no `home` item exists.
   - `AppShell.test.tsx`: admin navigation shows Dashboard at `/`, Assets, Map, Users, Categories and no Home; Viewer navigation shows Assets and Map only.
   - `router.test.tsx`: `LandingRoute` renders the dashboard for a System Admin and redirects a Viewer to `/assets`.
6. Update browser e2e tests:
   - `e2e/dashboard.spec.ts`: admin visiting `/dashboard` ends at `/` with the Dashboard heading, welcome, role badge, and quick-access links.
   - `e2e/viewer-access.spec.ts`: after a Viewer signs in they land on `/assets`, navigation has Assets and Map only with no Home item, and `/dashboard` still ends on `/403`.
   - `e2e/auth-smoke.spec.ts`: the Viewer lands on `/assets` after sign-in and `/` redirects them to `/assets`; the admin lands on `/`.
7. Run the frontend type check, lint, format check, test suite, and build. Run the dashboard, viewer-access, and auth-smoke Playwright specs against the running app.

## Acceptance criteria
- **Given** a System Admin signs in, **When** sign-in succeeds, **Then** they land on `/` and see the Dashboard heading, a welcome line containing their name, their role badge, quick-access cards, KPI tiles, and charts.
- **Given** a Viewer signs in, **When** sign-in succeeds, **Then** they land on `/assets` and see only Assets and Map in navigation.
- **Given** an authenticated Viewer, **When** they open `/`, **Then** they are redirected to `/assets`.
- **Given** an authenticated Viewer, **When** they open `/dashboard`, **Then** they see the not-authorized page and stay signed in.
- **Given** a System Admin, **When** they open `/dashboard`, **Then** they are redirected to `/` and see the Dashboard.
- **Given** a System Admin, **When** the navigation renders, **Then** it shows Dashboard at `/`, Assets, Map, Users, Categories, and no Home item.
- **Given** the dashboard home renders, **When** the content appears, **Then** the header comes first, then the quick-access cards for Assets, Map, Users, and Categories (no Dashboard card), then the KPI tiles, then the by-status and by-category charts and tables.
- **Given** a quick-access card, **When** it is activated, **Then** it links to that section's route.
- **Given** Arabic or English, **When** the dashboard home renders, **Then** the heading, welcome line, role badge, and card labels follow the active locale and direction, and the layout remains responsive with existing tokens.
- **Given** the dashboard summary is loading, failed, or empty, **When** the dashboard renders, **Then** the existing loading status, error/retry, empty message, zero counts, top-N chart, and fixed-height table behavior still pass.
- **Given** the change is complete, **When** type check, lint, format check, unit tests, build, and the relevant Playwright specs run, **Then** they all pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** Should a Viewer land on `/assets`, keep a separate home page, or see the dashboard too?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | System Admin lands on `/` as the Dashboard; Viewer lands on `/assets` | | ✅ |
| B | System Admin lands on the Dashboard; Viewer keeps a separate home page with welcome and section cards | ✅ | |
| C | Dashboard becomes visible to both roles and `/` is the Dashboard for everyone | | |
| D | Not decided yet | | |

**Q2:** What order should the dashboard home use?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Header with welcome and role badge, then quick-access cards, then KPI tiles, then charts and tables | | ✅ |
| B | Header with welcome and role badge, then KPI tiles, then quick-access cards, then charts and tables | ✅ | |
| C | Header with welcome and role badge, then KPI tiles, then charts and tables, then quick-access cards | | |
| D | Not decided yet | | |

**Q3:** What happens to `/dashboard` and the Home navigation item?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | `/` shows the Dashboard for System Admin, `/dashboard` redirects to `/`, and the Home item is removed from navigation | ✅ | ✅ |
| B | `/` shows the Dashboard and `/dashboard` redirects to `/`, but both Home and Dashboard remain in navigation | | |
| C | The old home page stays separately at `/` and the Dashboard stays at `/dashboard` | | |
| D | Not decided yet | | |

**Q4:** Which old home cards should appear inside the dashboard?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | The other sections only: Assets, Map, Users, and Categories (never a Dashboard card) | ✅ | ✅ |
| B | The same cards as the old home page, including a Dashboard card | | |
| C | Assets and Map only | | |
| D | Not decided yet | | |

**Outcome:** Approved: options A, A, A, and A chosen for Q1–Q4.

## Spec changes
- Added [PRD-037](../prds/PRD-037-role-based-landing-dashboard-home.md) (role-based landing and dashboard home content).
- Added [DS-032](../design-system/README.md#ds-032) and updated `components.md` and `spacing-and-layout.md` for the dashboard home order and quick-access cards.
- Added [ARCH-039](../ARCHITECTURE.md#arch-039) and updated the routing rule and dashboard domain map in [`ARCHITECTURE.md`](../ARCHITECTURE.md).
- Reopened [FEAT-004](../features/FEAT-004-dashboard.md) to Building while this task is planned and built.

## Implementation record

- **Started:** 2026-12-15
- **Finished:** 2026-12-15
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/lib/roles.ts | Created | Shared `SYSTEM_ADMIN_ROLE`, `isSystemAdmin`, and `roleLabelKey` helpers used by app and dashboard (How step 1) |
| frontend/src/app/layouts/navigation.ts | Modified | Re-exported role helpers, removed Home, and ordered Dashboard at `/` first (How step 1) |
| frontend/src/app/router.tsx | Modified | Exported `LandingRoute` (admin dashboard, Viewer → `/assets`) and made `/dashboard` an admin-guarded redirect to `/` (How step 2) |
| frontend/src/app/pages/HomePage.tsx | Deleted | Standalone home page replaced by the dashboard home (How step 2) |
| frontend/src/features/dashboard/pages/DashboardPage.tsx | Modified | Added welcome + role header and quick-access cards above the existing error/loading/KPI/chart states (How step 3) |
| frontend/src/shared/i18n/locales/en/dashboard.json | Modified | Added `welcome` and `quickLinksTitle` (How step 4) |
| frontend/src/shared/i18n/locales/ar/dashboard.json | Modified | Added Arabic `welcome` and `quickLinksTitle` (How step 4) |
| frontend/src/shared/i18n/locales/en/common.json | Modified | Removed `shell.nav.home` and the unused `home` block (How step 4) |
| frontend/src/shared/i18n/locales/ar/common.json | Modified | Removed Arabic `shell.nav.home` and the unused `home` block (How step 4) |
| frontend/src/features/dashboard/pages/DashboardPage.test.tsx | Modified | Added header, badge, quick-access, order, Arabic/RTL, and updated navigation tests (How step 5) |
| frontend/src/app/layouts/AppShell.test.tsx | Modified | Added admin and Viewer navigation tests (How step 5) |
| frontend/src/app/router.test.tsx | Modified | Added `LandingRoute` tests for System Admin and Viewer (How step 5) |
| e2e/dashboard.spec.ts | Modified | Asserts `/dashboard` redirects to `/` and checks welcome, role badge, and quick-access cards (How step 6) |
| e2e/viewer-access.spec.ts | Modified | Asserts Viewer lands on `/assets`, `/` redirects to `/assets`, and no Home nav item (How step 6) |
| e2e/auth-smoke.spec.ts | Modified | Asserts admin lands on `/` and Viewer lands on `/assets` and stays there from `/` (How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a System Admin signs in, When sign-in succeeds, Then they land on `/` and see the Dashboard heading, a welcome line containing their name, their role badge, quick-access cards, KPI tiles, and charts. | `router.test.tsx > LandingRoute renders the dashboard home for a System Admin`; `DashboardPage.test.tsx > shows the welcome header, role badge, and quick-access cards before the indicators`; `auth-smoke.spec.ts` awaits admin URL `/`; `dashboard.spec.ts` checks `/dashboard` → `/` and header text. | Pass |
| 2 | Given a Viewer signs in, When sign-in succeeds, Then they land on `/assets` and see only Assets and Map in navigation. | `router.test.tsx > LandingRoute redirects a Viewer to the assets page`; `AppShell.test.tsx > shows only Assets and Map for a Viewer`; `viewer-access.spec.ts` and `auth-smoke.spec.ts` assert `/assets`. | Pass |
| 3 | Given an authenticated Viewer, When they open `/`, Then they are redirected to `/assets`. | `router.test.tsx > LandingRoute redirects a Viewer to the assets page`; `viewer-access.spec.ts` and `auth-smoke.spec.ts` visit `/` and expect `/assets`. | Pass |
| 4 | Given an authenticated Viewer, When they open `/dashboard`, Then they see the not-authorized page and stay signed in. | `DashboardPage.test.tsx > denies a Viewer the route and keeps the nav link hidden`; `viewer-access.spec.ts` loops `/dashboard` expecting `/403` and "Not authorized" while the Viewer session stays active. | Pass |
| 5 | Given a System Admin, When they open `/dashboard`, Then they are redirected to `/` and see the Dashboard. | `e2e/dashboard.spec.ts` navigates to `/dashboard`, waits for pathname `/`, and finds the Dashboard heading. | Pass |
| 6 | Given a System Admin, When the navigation renders, Then it shows Dashboard at `/`, Assets, Map, Users, Categories, and no Home item. | `AppShell.test.tsx > shows Dashboard at / plus the other admin sections and no Home item`; `DashboardPage.test.tsx` asserts admin key order and Dashboard `to: '/'`. | Pass |
| 7 | Given the dashboard home renders, When the content appears, Then the header comes first, then the quick-access cards for Assets, Map, Users, and Categories (no Dashboard card), then the KPI tiles, then the by-status and by-category charts and tables. | `DashboardPage.test.tsx > shows the welcome header, role badge, and quick-access cards before the indicators` checks link order/hrefs, absence of a Dashboard card, and DOM order with `compareDocumentPosition`. | Pass |
| 8 | Given a quick-access card, When it is activated, Then it links to that section's route. | `DashboardPage.test.tsx` asserts hrefs `/assets`, `/map`, `/users`, `/categories`; `e2e/dashboard.spec.ts` checks the same four visible links. | Pass |
| 9 | Given Arabic or English, When the dashboard home renders, Then the heading, welcome line, role badge, and card labels follow the active locale and direction, and the layout remains responsive with existing tokens. | `DashboardPage.test.tsx > follows the active locale and mirrors the quick-access arrows in Arabic` checks Arabic labels and `rtl:-scale-x-100`; quick-access grid uses `sm:grid-cols-2 xl:grid-cols-4` and existing card tokens. | Pass |
| 10 | Given the dashboard summary is loading, failed, or empty, When the dashboard renders, Then the existing loading status, error/retry, empty message, zero counts, top-N chart, and fixed-height table behavior still passes. | Existing `DashboardPage.test.tsx` indicator, empty, error/retry, loading, table toggle, and chart-builder tests all pass in the full suite. | Pass |
| 11 | Given the change is complete, When type check, lint, format check, unit tests, build, and the relevant Playwright specs run, Then they all pass. | Commands below. | Pass |

Commands run: `yarn typecheck` (pass), `yarn lint` (pass), `yarn format:check` (pass after Prettier), `yarn test` (21 files, 149 tests passed), `yarn build` (pass; pre-existing chunk-size warning only), `yarn test:e2e e2e/dashboard.spec.ts e2e/viewer-access.spec.ts e2e/auth-smoke.spec.ts` (3 tests passed).

### Deviations
- The existing dashboard subtitle remains in the header above the welcome line and role badge; the Approved header elements are all present.
- The quick-access card config is local to `DashboardPage.tsx` using shared role helpers, because features must not import `app/` (ARCH boundaries); the card labels still reuse the `common` `shell.nav.*` keys and old home styling.

### Follow-ups
- None.
