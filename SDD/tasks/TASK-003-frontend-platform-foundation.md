# TASK-003: Scaffold the React SPA platform with shared UI primitives, API client, i18n, formatters, and design tokens

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** Q1 task-planning approval not recorded; Product Design / linked DS visual approval not recorded (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [TDR-001](../tdrs/TDR-001-typescript.md), [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-010](../tdrs/TDR-010-repo-layout-separate-folders.md), [TDR-011](../tdrs/TDR-011-scaffolding-clis.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [ARCH-001](../ARCHITECTURE.md#arch-001), [ARCH-004](../ARCHITECTURE.md#arch-004), [ARCH-006](../ARCHITECTURE.md#arch-006), [ARCH-007](../ARCHITECTURE.md#arch-007), [ARCH-008](../ARCHITECTURE.md#arch-008), [ARCH-019](../ARCHITECTURE.md#arch-019), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-021](../ARCHITECTURE.md#arch-021), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-024](../ARCHITECTURE.md#arch-024), [ARCH-025](../ARCHITECTURE.md#arch-025), [ARCH-026](../ARCHITECTURE.md#arch-026), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-030](../ARCHITECTURE.md#arch-030), [ARCH-032](../ARCHITECTURE.md#arch-032), [ARCH-034](../ARCHITECTURE.md#arch-034), [DS-001](../design-system/README.md#ds-001), [DS-007](../design-system/README.md#ds-007), [DS-010](../design-system/README.md#ds-010), [DS-015](../design-system/README.md#ds-015), [DS-017](../design-system/README.md#ds-017), [DS-019](../design-system/README.md#ds-019), [DS-020](../design-system/README.md#ds-020), [DS-031](../design-system/README.md#ds-031)
- **Touches:** frontend/package.json, frontend/index.html, frontend/vite.config.ts, frontend/tsconfig.json, frontend/eslint.config.js, frontend/prettier.config.mjs, frontend/src/main.tsx, frontend/src/app/providers.tsx, frontend/src/shared/ui, frontend/src/shared/components/list, frontend/src/shared/components/StatusBadge.tsx, frontend/src/shared/lib, frontend/src/shared/config, frontend/src/shared/i18n/config.ts, frontend/src/shared/i18n/formatters.ts, frontend/src/shared/i18n/locales/ar/common.json, frontend/src/shared/i18n/locales/en/common.json, frontend/src/shared/types, frontend/src/styles, frontend/src/test
- **Thread:** None

## What

Create the React and Vite TypeScript SPA foundation with Tailwind v4 design tokens, shared shadcn/ui primitives, the API and query layer, i18n setup, and Riyadh date formatters.

**Out of scope:** Authenticated shell layout ([TASK-006](TASK-006-bilingual-app-shell-rtl.md)), sign-in and route guards ([TASK-007](TASK-007-signin-and-route-guards-frontend.md)), and feature pages ([FEAT-002](../features/FEAT-002-asset-registry.md) to [FEAT-004](../features/FEAT-004-dashboard.md) tasks).

## Why

[PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), and [PRD-042](../prds/PRD-042-date-display-and-timezone.md) require Arabic-first bilingual behavior, responsive access, and Riyadh Gregorian date display; [PRD-041](../prds/PRD-041-supported-browsers.md) lists supported browsers. [TDR-002](../tdrs/TDR-002-react-vite-spa.md) to [TDR-006](../tdrs/TDR-006-tanstack-query.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), and [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md) select the frontend stack and tooling, while [ARCH-020](../ARCHITECTURE.md#arch-020) and [ARCH-025](../ARCHITECTURE.md#arch-025) require tokens in `styles/` and i18n in `shared/i18n/`.

## How

1. Scaffold `frontend/` with Vite React TypeScript strict config and scripts (`dev`, `build`, `preview`, `typecheck`, `lint`, `format:check`, `test`); configure Vitest, jsdom, and Testing Library in `frontend/src/test/setup.ts`.
2. Map the design-system tokens ([DS-001](../design-system/README.md#ds-001) to [DS-024](../design-system/README.md#ds-024); submitted, pending client visual approval) into `frontend/src/styles/` using Tailwind v4 `@theme` and shadcn/ui CSS variables: colors, status semantic colors, typography (IBM Plex Sans Arabic and IBM Plex Sans with fallbacks), spacing, radii, elevation, motion, and focus ring.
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

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Product Design visual approval not recorded: the linked design-system decisions remain `Not approved` until the client records written visual approval ([product-design/README.md](../product-design/README.md)).

## Open questions

- Should TASK-003 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-003 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
