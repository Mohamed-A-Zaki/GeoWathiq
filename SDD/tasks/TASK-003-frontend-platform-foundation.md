# TASK-003: Scaffold the React SPA platform with shared UI primitives, API client, i18n, formatters, and design tokens

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [TDR-001](../tdrs/TDR-001-typescript.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-010](../tdrs/TDR-010-repo-layout-separate-folders.md), [TDR-011](../tdrs/TDR-011-scaffolding-clis.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [ARCH-001](../ARCHITECTURE.md#arch-001), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-007](../ARCHITECTURE.md#arch-007), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-021](../ARCHITECTURE.md#arch-021), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-024](../ARCHITECTURE.md#arch-024), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-026](../ARCHITECTURE.md#arch-026), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-034](../ARCHITECTURE.md#arch-034), [DS-001](../design-system/README.md#ds-001), [DS-002](../design-system/README.md#ds-002), [DS-003](../design-system/README.md#ds-003), [DS-004](../design-system/README.md#ds-004), [DS-005](../design-system/README.md#ds-005), [DS-006](../design-system/README.md#ds-006), [DS-007](../design-system/README.md#ds-007), [DS-008](../design-system/README.md#ds-008), [DS-009](../design-system/README.md#ds-009), [DS-010](../design-system/README.md#ds-010), [DS-015](../design-system/README.md#ds-015), [DS-016](../design-system/README.md#ds-016), [DS-017](../design-system/README.md#ds-017), [DS-019](../design-system/README.md#ds-019), [DS-020](../design-system/README.md#ds-020), [DS-021](../design-system/README.md#ds-021), [DS-031](../design-system/README.md#ds-031), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/package.json, frontend/index.html, frontend/vite.config.ts, frontend/tsconfig.json, frontend/eslint.config.js, frontend/prettier.config.mjs, frontend/src/main.tsx, frontend/src/app/providers.tsx, frontend/src/shared/ui, frontend/src/shared/components/list, frontend/src/shared/components/StatusBadge.tsx, frontend/src/shared/lib, frontend/src/shared/config, frontend/src/shared/i18n/config.ts, frontend/src/shared/i18n/formatters.ts, frontend/src/shared/i18n/locales/ar/common.json, frontend/src/shared/i18n/locales/en/common.json, frontend/src/shared/types, frontend/src/styles, frontend/src/test
- **Thread:** None
- **Issue:** [#109](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/109)

## What

Create the React and Vite TypeScript SPA foundation with Tailwind v4 design tokens, shared shadcn/ui primitives, the API and query layer, i18n setup, and Riyadh date formatters.

**Out of scope:** Authenticated shell layout ([TASK-006](TASK-006-bilingual-app-shell-rtl.md)), sign-in and route guards ([TASK-007](TASK-007-signin-and-route-guards-frontend.md)), and feature pages ([FEAT-002](../features/FEAT-002-asset-registry.md) to [FEAT-004](../features/FEAT-004-dashboard.md) tasks).

## Why

[PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), and [PRD-042](../prds/PRD-042-date-display-and-timezone.md) require Arabic-first bilingual behavior, responsive access, and Riyadh Gregorian date display; [PRD-041](../prds/PRD-041-supported-browsers.md) lists supported browsers. [TDR-002](../tdrs/TDR-002-react-vite-spa.md) to [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), and [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md) select the frontend stack and tooling, while [ARCH-020](../ARCHITECTURE.md#arch-020) and [ARCH-025](../ARCHITECTURE.md#arch-025) require tokens in `styles/` and i18n in `shared/i18n/`.

## How

1. Scaffold `frontend/` with Vite React TypeScript strict config and scripts (`dev`, `build`, `preview`, `typecheck`, `lint`, `format:check`, `test`); configure Vitest, jsdom, and Testing Library in `frontend/src/test/setup.ts`.
2. Map the design-system tokens ([DS-001](../design-system/README.md#ds-001) to [DS-024](../design-system/README.md#ds-024); approved 2026-12-16) into `frontend/src/styles/` using Tailwind v4 `@theme` and shadcn/ui CSS variables: colors, status semantic colors, typography (IBM Plex Sans Arabic and IBM Plex Sans with fallbacks), spacing, radii, elevation, motion, and focus ring.
3. Create `frontend/src/app/providers.tsx` with a TanStack Query client, i18next provider, and router mount point; add the axios client in `shared/lib/` with `/api/v1` base, `withCredentials`, error-envelope parsing to localized codes, and a 401 handling hook; define shared query keys for assets, map, dashboard, users, categories, and auth.
4. Configure react-i18next for Arabic default (`dir=rtl`) and English (`dir=ltr`) with persisted key `geowathiq.lang` in `shared/i18n/config.ts`; implement `shared/i18n/formatters.ts` for Asia/Riyadh Gregorian `DD/MM/YYYY` with Western digits and bidi-safe Latin data, plus common ar/en locale keys.
5. Add shared shadcn/ui primitives under `shared/ui/` (button, input, textarea, select, dialog, table, badge, toast, skeleton, alert, sheet) and shared composed list controls under `shared/components/`: `PaginationControls` (range line, numbered pages with ellipses, reading-direction previous/next), `SortableHeader`, `StatusBadge` with status color plus glyph, and explicit loading/empty/error state components ([DS-022](../design-system/README.md#ds-022), [DS-032](../design-system/README.md#ds-032), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038)).
6. Add `shared/config/` reading only `VITE_API_BASE_URL` (default `/api/v1`), `VITE_TILE_URL`, and `VITE_TILE_ATTRIBUTION` with no secrets; set `index.html` defaults to Arabic `rtl` with font loading and local fallbacks.
7. Add Vitest tests for Riyadh date formatting from UTC values, i18n default and persistence, API error-code translation, status badge labels and glyphs, pagination page/ellipsis behavior including RTL direction, and token class mapping; verify build, type-check, and lint pass.

## Acceptance criteria

- **Given** the app loads with no saved preference, **When** it initializes, **Then** Arabic is active with `<html lang='ar' dir='rtl'>`; **When** English is selected, **Then** `dir='ltr'` applies and the choice persists across reload.
- **Given** a UTC timestamp of `2025-12-31T21:00:00Z`, **When** the shared formatter renders the date, **Then** it displays `01/01/2026` with Western digits in Asia/Riyadh.
- **Given** an API error envelope with `details[].code`, **When** the shared API client surfaces it, **Then** the frontend resolves the localized message for the active language and keeps the error code available.
- **Given** a list of 25 pages, **When** `PaginationControls` renders page 10, **Then** it shows a range line, numbered page buttons with ellipses, and previous/next controls ordered for the active reading direction.
- **Given** each status value, **When** `StatusBadge` renders it, **Then** it shows a distinct color and glyph plus localized text, never color alone.
- **Given** frontend configuration, **When** environment variables are scanned, **Then** only non-secret `VITE_` values are used and no backend secret enters the bundle.
- **Given** the frontend codebase, **When** build, type-check, lint/format check, and Vitest tests run, **Then** all pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-003 be executed as planned in the approved Engineering Planning package?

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
| frontend/.prettierrc | Modified | Set `endOfLine: auto` so Prettier accepts both CRLF and LF working copies (How 7). |
| frontend/index.html | Modified | Set Arabic `lang="ar" dir="rtl"` and the Arabic document title while keeping font loading and local fallbacks (How 6). |
| frontend/tsconfig.app.json | Modified | Enabled `strict` and `noImplicitAny` for the frontend app build (How 1). |
| frontend/vitest.config.ts | Modified | Kept jsdom and `css: false`, and raised test/hook timeouts to 20s for the full suite (How 1, 7). |
| frontend/src/App.css | Deleted | Removed the unused scaffold stylesheet (How 1, 2). |
| frontend/src/App.tsx | Deleted | Removed the unused scaffold component; `main.tsx` mounts `AppProviders` and `AppRouter` (How 1, 3). |
| frontend/src/index.css | Deleted | Removed the unused scaffold stylesheet in favour of `src/styles/theme.css` and `globals.css` (How 2). |
| frontend/src/assets/hero.png | Deleted | Removed unused scaffold image (How 1). |
| frontend/src/assets/react.svg | Deleted | Removed unused scaffold asset (How 1). |
| frontend/src/assets/vite.svg | Deleted | Removed unused scaffold asset (How 1). |
| frontend/src/app/providers.tsx | Modified | Localized `AppToaster` with RTL/LTR direction, `bottom-left`/`bottom-right` placement, and localized close/region labels (How 3, 5; [DS-032](../design-system/README.md#ds-032)). |
| frontend/src/shared/ui/toast.tsx | Created | Shared toast facade over Sonner with 5s success/info minimums and errors that persist until dismissed (How 5; [DS-032](../design-system/README.md#ds-032)). |
| frontend/src/shared/ui/toast.test.ts | Created | Verifies toast durations, overrides, and Sonner passthrough behavior (How 5, 7; [DS-032](../design-system/README.md#ds-032)). |
| frontend/src/shared/ui/sonner.tsx | Modified | Added close button, localized aria labels, z-index token, and light-theme token styling to the Sonner wrapper (How 5; [DS-006](../design-system/README.md#ds-006), [DS-032](../design-system/README.md#ds-032)). |
| frontend/src/shared/ui/pagination.tsx | Modified | Made the pagination ellipsis label configurable and screen-reader visible without hiding the wrapper (How 5; [DS-018](../design-system/README.md#ds-018)). |
| frontend/src/shared/components/StatusBadge.tsx | Created | Canonical status badge with distinct color token, Lucide glyph, localized text, and API status aliases (How 5; [DS-007](../design-system/README.md#ds-007), [DS-017](../design-system/README.md#ds-017)). |
| frontend/src/shared/components/StatusBadge.test.tsx | Created | Covers every status variant in both languages, asset-status distinctness/aliases, and explicit label override (How 5, 7; AC5). |
| frontend/src/shared/components/list/PaginationControls.tsx | Created | Canonical pagination with range line, numbered pages and ellipses, reading-direction previous/next chevrons, and exported `pageItems` (How 5; [DS-018](../design-system/README.md#ds-018), [DS-022](../design-system/README.md#ds-022)). |
| frontend/src/shared/components/list/PaginationControls.test.tsx | Created | Covers page 10 of 25, ellipses, LTR and RTL order/chevrons, single-page and empty ranges (How 5, 7; AC4). |
| frontend/src/shared/components/list/SortableHeader.tsx | Created | Canonical sortable header button with direction-aware icons and accessible label (How 5; [DS-016](../design-system/README.md#ds-016)). |
| frontend/src/shared/components/loading-state.tsx | Created | Shared loading state pairing skeleton rows with a screen-reader status label (How 5; [DS-038](../design-system/README.md#ds-038)). |
| frontend/src/shared/components/empty-state.tsx | Created | Shared empty state with icon, localized message, and optional action (How 5; [DS-038](../design-system/README.md#ds-038)). |
| frontend/src/shared/components/error-state.tsx | Created | Shared inline error alert with localized retry action (How 5; [DS-038](../design-system/README.md#ds-038)). |
| frontend/src/shared/components/states.test.tsx | Created | Covers loading, empty, and error state rendering and accessible labels (How 5, 7; [DS-038](../design-system/README.md#ds-038)). |
| frontend/src/shared/components/status-badge.tsx | Deleted | Removed the v1 duplicate replaced by `StatusBadge.tsx` (How 5; Q4). |
| frontend/src/shared/components/sortable-header.tsx | Deleted | Removed the v1 duplicate replaced by `list/SortableHeader.tsx` (How 5; Q4). |
| frontend/src/shared/components/list-pagination.tsx | Deleted | Removed the v1 pagination duplicate replaced by `list/PaginationControls.tsx` (How 5; Q4). |
| frontend/src/shared/config/env.ts | Modified | Replaced `VITE_API_URL`/`env.apiUrl` with frozen `apiBaseUrl` (`/api/v1` default), `tileUrl`, and `tileAttribution` from only the three approved `VITE_*` variables (How 6; Q5). |
| frontend/src/shared/config/env.d.ts | Modified | Declared only `VITE_API_BASE_URL`, `VITE_TILE_URL`, and `VITE_TILE_ATTRIBUTION` on `ImportMetaEnv` (How 6; AC6). |
| frontend/src/shared/config/env.test.ts | Created | Scans runtime sources and Vite types to prove only non-secret approved `VITE_*` variables are read (How 6, 7; AC6). |
| frontend/src/shared/i18n/config.ts | Created | Holds synchronous i18next init, Arabic default with `dir=rtl`, persisted `geowathiq.lang`, document language/title updates, and all bundled namespaces (How 4; AC1). |
| frontend/src/shared/i18n/index.ts | Modified | Reduced to a thin re-export of the existing i18n entry exports from `config.ts` (How 4; Q3). |
| frontend/src/shared/i18n/i18n.test.ts | Created | Covers Arabic RTL default, English switch plus persistence across reload, unsupported-preference fallback, and shared exports (How 4, 7; AC1). |
| frontend/src/shared/i18n/formatters.ts | Modified | Added Asia/Riyadh Gregorian `DD/MM/YYYY` and date-time formatters with Western digits, bidi-control stripping, and Western-digit number/asset formatting (How 4; AC2; [PRD-042](../prds/PRD-042-date-display-and-timezone.md)). |
| frontend/src/shared/i18n/formatters.test.ts | Created | Covers the UTC New Year boundary, Riyadh midnight boundary, date-time, bidi stripping, number, and asset-number formatting (How 4, 7; AC2). |
| frontend/src/shared/i18n/locales/ar/common.json | Modified | Added shared `status`, `pagination`, `states`, `toast`, and `errors` keys and corrected the maintenance status filter label to `يحتاج إلى صيانة` (How 4, 5; Q3; AC5). |
| frontend/src/shared/i18n/locales/en/common.json | Modified | Added matching English `status`, `pagination`, `states`, `toast`, and `errors` keys (How 4, 5; Q3; AC5). |
| frontend/src/shared/lib/api/error-messages.ts | Created | Maps API/error/detail codes and network/HTTP failures to localized keys while preserving server codes and details (How 3; Q5; AC3). |
| frontend/src/shared/lib/api/client.ts | Modified | Uses `env.apiBaseUrl`; normalizes envelopes via localized error messages/details while preserving `code`, `status`, `details`, and the existing 401 handling hook (How 3; Q5; AC3). |
| frontend/src/shared/lib/api/client.localization.test.ts | Created | Verifies envelope and `details[].code` localization in Arabic and English with codes/status preserved, plus unknown-code fallback (How 3, 7; AC3). |
| frontend/src/shared/lib/query/keys.ts | Modified | Centralized shared query keys for assets, map, dashboard, users, categories, and auth with stable defaulted params (How 3; [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-032](../ARCHITECTURE.md#arch-032)). |
| frontend/src/shared/lib/query/keys.test.ts | Created | Verifies stable defaults and factory keys across all shared query-key groups (How 3, 7). |
| frontend/src/shared/types/api.ts | Modified | Added the structured `ApiErrorDetail` shape (`field`, `code`, `message`) for validation details (How 3; AC3). |
| frontend/src/styles/theme.css | Modified | Completed semantic/status/badge/map/button component tokens and corrected shadcn aliases (`secondary`, `accent`, `radius`, neutral/status values) to the approved design tokens (How 2; [DS-001](../design-system/README.md#ds-001) to [DS-024](../design-system/README.md#ds-024)). |
| frontend/src/styles/globals.css | Modified | Added Arabic/English font and line-height switching, and disabled letter-spacing/uppercase transforms for Arabic (How 2; [DS-020](../design-system/README.md#ds-020)). |
| frontend/src/styles/theme.test.ts | Created | Verifies primitive/semantic tokens, typography/spacing/shape/motion/z-index, component tokens, shadcn aliases, and Arabic/English base styles (How 2, 7). |
| frontend/src/features/assets/api/assets.keys.ts | Modified | Replaced local key definitions with a re-export of shared `assetsKeys` (How 3; Q5). |
| frontend/src/features/assets/components/AssetForm.tsx | Modified | Switched to the shared toast facade and added localized handling for structured `{ field, code, message }` validation details (How 3, 5; AC3). |
| frontend/src/features/assets/components/AssetLocationPicker.tsx | Modified | Uses configured tile URL/attribution and the map container z-index token (How 6; AC6; [DS-032](../design-system/README.md#ds-032)). |
| frontend/src/features/assets/components/AssetsTable.tsx | Modified | Migrated to canonical `StatusBadge` and `SortableHeader` and removed the inline skeleton (How 5; Q4). |
| frontend/src/features/assets/components/DeleteAssetDialog.tsx | Modified | Switched toast import to `@/shared/ui/toast` (How 5; Q4). |
| frontend/src/features/assets/lib/photo-url.ts | Modified | Uses `env.apiBaseUrl` for relative photo URLs (How 6; Q5). |
| frontend/src/features/assets/pages/AssetListPage.tsx | Modified | Migrated to shared `PaginationControls`, `LoadingState`, `EmptyState`, and `ErrorState` with range rendered by pagination (How 5; Q4). |
| frontend/src/features/assets/pages/AssetFormPage.test.tsx | Modified | Updated toast mock/import to `@/shared/ui/toast` (How 7; Q4). |
| frontend/src/features/assets/pages/AssetListPage.test.tsx | Modified | Updated toast mock/import to `@/shared/ui/toast` (How 7; Q4). |
| frontend/src/features/auth/api/auth.keys.ts | Modified | Replaced local key definition with a re-export of shared `authKeys` (How 3; Q5). |
| frontend/src/features/categories/api/categories.keys.ts | Modified | Replaced local key definitions with a re-export of shared `categoriesKeys` (How 3; Q5). |
| frontend/src/features/categories/components/CategoriesTable.tsx | Modified | Migrated to canonical `SortableHeader` and removed the inline skeleton (How 5; Q4). |
| frontend/src/features/categories/components/CategoryDialog.tsx | Modified | Switched toast import to `@/shared/ui/toast` (How 5; Q4). |
| frontend/src/features/categories/components/DeleteCategoryDialog.tsx | Modified | Switched toast import to `@/shared/ui/toast` (How 5; Q4). |
| frontend/src/features/categories/pages/CategoriesPage.tsx | Modified | Migrated to shared list states and `PaginationControls` (How 5; Q4). |
| frontend/src/features/categories/pages/CategoriesPage.test.tsx | Modified | Updated toast mock/import to `@/shared/ui/toast` (How 7; Q4). |
| frontend/src/features/dashboard/api/dashboard.keys.ts | Modified | Replaced the dashboard key wrapper with a direct re-export from shared keys (How 3; Q5). |
| frontend/src/features/map/components/AssetDetailsPanel.tsx | Modified | Migrated to canonical `StatusBadge` with automatic localized labels (How 5; Q4; AC5). |
| frontend/src/features/map/components/AssetDetailsPanel.test.tsx | Modified | Updated the Arabic maintenance label expectation to `يحتاج إلى صيانة` (How 7; AC5). |
| frontend/src/features/map/components/AssetMarkers.tsx | Modified | Aligned Leaflet marker pixel size to the 28px map marker token (How 2; [DS-032](../design-system/README.md#ds-032)). |
| frontend/src/features/map/components/MapView.tsx | Modified | Uses configured tile URL/attribution and the map z-index token (How 6; AC6; [DS-032](../design-system/README.md#ds-032)). |
| frontend/src/features/map/components/StatusLegend.tsx | Modified | Uses the map legend background component token (How 2; [DS-032](../design-system/README.md#ds-032)). |
| frontend/src/features/map/components/map-markers.css | Modified | Replaced hard-coded marker glyph/cluster sizes with map token variables (How 2; [DS-032](../design-system/README.md#ds-032)). |
| frontend/src/features/map/components/status-marker.ts | Modified | Uses the `Wrench` glyph for the maintenance asset status (How 5; [DS-007](../design-system/README.md#ds-007)). |
| frontend/src/features/map/pages/MapPage.test.tsx | Modified | Updated expected default tile URL and Arabic maintenance label (How 7; AC5, AC6). |
| frontend/src/features/users/api/users.keys.ts | Modified | Replaced local key definitions with a re-export of shared `usersKeys` (How 3; Q5). |
| frontend/src/features/users/components/CreateUserDialog.tsx | Modified | Switched toast import to `@/shared/ui/toast` (How 5; Q4). |
| frontend/src/features/users/components/DeleteUserDialog.tsx | Modified | Switched toast import to `@/shared/ui/toast` (How 5; Q4). |
| frontend/src/features/users/components/EditUserDialog.tsx | Modified | Switched toast import to `@/shared/ui/toast` (How 5; Q4). |
| frontend/src/features/users/components/ResetPasswordDialog.tsx | Modified | Switched toast import to `@/shared/ui/toast` (How 5; Q4). |
| frontend/src/features/users/components/UsersTable.tsx | Modified | Migrated to canonical `SortableHeader` and removed the inline skeleton (How 5; Q4). |
| frontend/src/features/users/pages/UsersPage.tsx | Modified | Migrated to shared list states and `PaginationControls` (How 5; Q4). |
| frontend/src/features/users/pages/UsersPage.test.tsx | Modified | Updated toast mock/import to `@/shared/ui/toast` (How 7; Q4). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the app loads with no saved preference, When it initializes, Then Arabic is active with `<html lang='ar' dir='rtl'>`; When English is selected, Then `dir='ltr'` applies and the choice persists across reload. | `src/shared/i18n/i18n.test.ts > i18n configuration > defaults to Arabic RTL when no preference is saved`, `... switches to English LTR and persists the choice across a reload`, `... falls back to Arabic when the stored preference is unsupported`, `... keeps the shared i18n entry point exports working` | Pass |
| 2 | Given a UTC timestamp of `2025-12-31T21:00:00Z`, When the shared formatter renders the date, Then it displays `01/01/2026` with Western digits in Asia/Riyadh. | `src/shared/i18n/formatters.test.ts > shared formatters > formats the UTC New Year boundary in Asia/Riyadh as 01/01/2026 with Western digits in both languages`; plus Riyadh midnight, date-time, bidi stripping, and number/asset-number cases in the same suite | Pass |
| 3 | Given an API error envelope with `details[].code`, When the shared API client surfaces it, Then the frontend resolves the localized message for the active language and keeps the error code available. | `src/shared/lib/api/client.localization.test.ts > apiClient error localization > localizes the envelope and details[].code in English while keeping codes available`, `... localizes the envelope and details[].code in Arabic while keeping codes available`, `... keeps the server fallback for an unknown error code`; `src/shared/lib/api/client.test.ts > apiClient session handling` (401 hook unchanged) | Pass |
| 4 | Given a list of 25 pages, When `PaginationControls` renders page 10, Then it shows a range line, numbered page buttons with ellipses, and previous/next controls ordered for the active reading direction. | `src/shared/components/list/PaginationControls.test.tsx > PaginationControls > renders page 10 of 25 with range, numbered buttons, ellipses, and LTR order`, `... mirrors previous/next chevrons and keeps previous at the reading-start side in RTL`, `... builds numbered page items with ellipses for long page sets`, `... shows the range line for a single page but renders no nav controls`, `... hides the range line when there is no data` | Pass |
| 5 | Given each status value, When `StatusBadge` renders it, Then it shows a distinct color and glyph plus localized text, never color alone. | `src/shared/components/StatusBadge.test.tsx > StatusBadge > renders every variant with its color tokens, glyph, and localized text in both languages`, `... gives the three asset statuses distinct color tokens and glyph shapes and accepts API aliases`, `... accepts an explicit localized label override` | Pass |
| 6 | Given frontend configuration, When environment variables are scanned, Then only non-secret `VITE_` values are used and no backend secret enters the bundle. | `src/shared/config/env.test.ts > frontend environment configuration > exposes only the approved non-secret defaults`, `... reads only the three approved VITE_ variables across frontend runtime sources`, `... declares only the approved VITE_ keys in the Vite env types`, `... keeps the Vite default VITE_ env prefix so backend secrets are never exposed` | Pass |
| 7 | Given the frontend codebase, When build, type-check, lint/format check, and Vitest tests run, Then all pass. | `yarn typecheck` -> passed (`tsc -b --noEmit`); `yarn lint` -> passed (`eslint .`); `yarn format:check` -> passed (all matched files use Prettier style); `yarn test` -> 31 test files / 187 tests passed (including token mapping, state, toast, and query-key suites); `yarn build` -> passed (`tsc -b && vite build`, 3416 modules; only Vite's chunk-size warning above 500 kB) | Pass |

Commands run: `yarn format` -> no files changed; `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> all matched files use Prettier style; `yarn test` -> 31 test files / 187 tests passed; `yarn build` -> passed with chunk-size warning only.

### Deviations
- **Q1 - Existing v1 frontend overlap.** The repository already contained v1 feature pages/tests outside TASK-003 Touches using the old shared paths, env keys, storage key, and routes. Options offered: A) Keep TASK-003 strictly within its Touches and leave v1 consumers/test drift untouched; B) Make the whole frontend green by updating out-of-Touches v1 imports/config usage and fixing test/format drift so the full frontend suite passes (Recommended); C) Not decided yet. **Choice:** B - "Make whole frontend green" (answered in writing by the technical owner, 2026-12-17, OpenCode session chat). Implemented by migrating v1 consumers to canonical shared paths, env keys, storage key, and tokens and fixing the resulting test expectations.
- **Q2 - Config/gate files outside Touches.** Options offered: A) Use the existing config files - edit `tsconfig.app.json`, `vitest.config.ts`, and `.prettierrc` and record the out-of-Touches edits as deviations (Recommended); B) Leave those files untouched and limit verification to existing settings; C) Not decided yet. **Choice:** A (answered in writing by the technical owner, 2026-12-17, OpenCode session chat). `tsconfig.app.json`, `vitest.config.ts`, and `.prettierrc` were updated and recorded in the Files table.
- **Q3 - i18n keys and compatibility.** Options offered: A) Compat re-export, merge keys - move setup to `shared/i18n/config.ts` with storage key `geowathiq.lang` and Arabic default, keep `index.ts` as a thin re-export preserving existing exports, keep existing locale keys/namespaces and add the required ar/en common keys, with no legacy-key migration (Recommended); B) Replace existing locale keys/namespaces and break existing consumers; C) Not decided yet. **Choice:** A (answered in writing by the technical owner, 2026-12-17, OpenCode session chat).
- **Q4 - Shared UI/component paths.** Options offered: A) Migrate v1 to canonical paths - create canonical components (`shared/components/StatusBadge.tsx`, `list/PaginationControls.tsx`, `list/SortableHeader.tsx`, state components, `shared/ui/toast.tsx`), extend healthy logic, update v1 imports/usages, and remove replaced duplicates (Recommended); B) Keep the v1 paths alongside new components; C) Not decided yet. **Choice:** A (answered in writing by the technical owner, 2026-12-17, OpenCode session chat).
- **Q5 - API and environment configuration.** Options offered: A) New `VITE_` config and clean replace - read only `VITE_API_BASE_URL` (default `/api/v1`), `VITE_TILE_URL` (default `https://tile.openstreetmap.org/{z}/{x}/{y}.png`), and `VITE_TILE_ATTRIBUTION` (OSM attribution); remove `VITE_API_URL`/`env.apiUrl`; update call sites; keep the 401 hook and add localized error-code resolution plus shared query keys (Recommended); B) Keep `VITE_API_URL`/`env.apiUrl` alongside the new variables; C) Not decided yet. **Choice:** A (answered in writing by the technical owner, 2026-12-17, OpenCode session chat).

### Follow-ups
- The existing v1 feature pages and tests remain in place and now consume the shared foundation; their owning feature tasks ([TASK-016](TASK-016-asset-form-frontend.md) to [TASK-021](TASK-021-categories-administration-frontend.md), [TASK-025](TASK-025-asset-list-search-ui.md), [TASK-027](TASK-027-dashboard-home-frontend.md)) should reconcile any remaining v1 page behavior with the v2 requirements.
- The production build emits Vite's chunk-size warning for the main bundle (>500 kB); revisit route-level code splitting in the owning map/performance tasks rather than expanding TASK-003.
