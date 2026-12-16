# Product Design (v2) — approved visual package

- **Status:** Approved — client / business owner written approval recorded 2026-12-16
- **Stage:** Product Design (independent stage after Business Analysis approval)
- **Date:** 2026-12-16
- **Baseline:** v2; v1 design archived at tag `v1-baseline`
- **Business Analysis approval:** recorded 2026-12-16 in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md); the independent Product Design approval is recorded there separately.
- **Inputs:** approved [PRDs](../prds/README.md), [Business Analysis](../BUSINESS-ANALYSIS.md), the frozen v1 prototype at the repository root, and the approved [design system](../design-system/README.md).

## Purpose

This package is the independent Product Design deliverable for the v2 correction cycle. It reviews the existing visual identity and screens against the approved business rules, keeps what is healthy, updates only the affected parts, and provides an interactive HTML prototype for the owner's visual review. The package and prototype are approved as submitted; no application code has been changed by this stage.

## Design direction

The v1 visual identity is retained and evolved, not redesigned: Deep Saudi Green (`#176B52`) as the single primary action color, Slate Blue (`#36566F`) as secondary/focus, cool slate neutrals, IBM Plex Sans Arabic with IBM Plex Sans, sharp minimal radii, a border-first elevation style, and compact desktop density with comfortable touch targets. Arabic remains the default locale in RTL, English is a first-class LTR second locale, and the selected language persists. Every token value and component rule is recorded in the approved [design system](../design-system/README.md) (`DS-001` to `DS-039`, all `Approved`).

## Impact analysis (v1 → v2)

Classification uses the four required categories: **Reuse**, **Adjust**, **Remove**, **New**. The detailed area-by-area traceability is in [IMPACT-ANALYSIS.md](../engineering-plan/IMPACT-ANALYSIS.md).

| Area (v1 prototype / design system) | Classification | What changes in v2 | Visual impact |
|---|---|---|---|
| Brand identity, palette, typography, spacing, radii, motion, icons | Reuse | Token values retained; status contrast and map-marker tokens confirmed in the approved design system | None to low |
| App shell, fixed header/sidebar, `<main>`-only scroll, page header, language switch | Reuse | Same layout; language switch also shown on sign-in | Low |
| Save/delete button labels with leading `check` / `trash-2` icons, toasts, focus rings | Reuse | Same component behavior, updated token references | Low |
| Account screens | Adjust | Remove email and forced-password-change states; show full name, username, role, status; edit form has no password field; reset password is a separate dialog; add/edit/disable rules | Medium |
| Dashboard home | Adjust | Both roles land on `/` and see the same read-only dashboard; every category and all three statuses shown including zero counts; four compact KPI tiles (Total, Good, Needs maintenance, Out of service) | Medium |
| Login and unauthorized views | Adjust | Username + password only (no email, no self-registration); generic sign-in error; localized not-authorized view for Viewer admin-route attempts | Medium |
| Dashboard role redirect / role-specific landing | Remove | v1 role-based landing redirect removed; both roles land on the dashboard home | Low (navigation flow) |
| Email column/field, optional email, must-change-password prompt, account hard delete | Remove | No email data exists; no forced password change; accounts are retained and disabled instead of deleted | Medium |
| Required asset photo, address fields | Remove | Photo is optional (zero or one JPG/PNG ≤5 MB); location is coordinates on a map pin with optional GPS shortcut, no address text/geocoding | Medium |
| Account create/edit/reset dialogs | New | Three explicit dialogs with the shared validation limits and localized errors | Medium |
| Category form and list | New | Required Arabic and English names, optional description, uniqueness per language, duplicate errors, delete blocked when any asset row (including soft-deleted) uses the category | Medium |
| Asset form with optional photo, status defaults, notes counter | Adjust / New | Required name/category/status/location; status defaults to Good and is freely changeable; optional photo; notes up to 1,000 characters with counter; read-only asset number and registration date on edit | High |
| Map picker and 10 m nearby warning | New | Embedded pin picker with Saudi Arabia boundary validation, optional GPS shortcut, accessible coordinate inputs, and non-blocking warning listing same-category assets within 10 metres | High |
| Asset list search and filters | Adjust / New | Name/number partial case-insensitive search with Arabic normalization, category/status filters, inclusive Riyadh-date registration range with one-sided bounds; pagination ranges and newest-first default | Medium |
| Shared list pagination and sorting | Adjust | Fixed 10 rows per page on accounts, categories, and assets; range line, numbered pages with ellipses, previous/next, sortable headers; out-of-range page moves to last page | Medium |
| Interactive map and markers | Adjust / New | All non-deleted assets, three statuses distinguished by color plus glyph, text legend, clustering, read-only details panel for both roles, shared search/filter controls | High |
| Soft-delete confirmation and deleted-retention messaging | New | Confirm dialog explains the asset disappears from list/search/map/dashboard, is retained, and has no restore in scope | Medium |
| Loading, empty, error, and read-only states | New | Explicit skeleton, empty (with clear-filters action when filtered), error-with-retry, and Viewer read-only states on every list/panel | Medium |
| Role-based screen components (v1 account/category/asset forms) | Adjust | Keep healthy primitives; update only the forms, tables, filters, map, dashboard, and dialogs listed above | — |

## Screens in the interactive prototype

Open [geo-wathiq-v2-prototype.html](prototype/geo-wathiq-v2-prototype.html) directly in a browser (single self-contained file; no server or network required). It includes:

1. **Sign in** — username and password, Arabic default/RTL, language switch, generic error demo.
2. **Dashboard home** — welcome header with role, quick-access cards, four KPI tiles, category breakdown including zero-count categories (scrollable fixed-height card), status breakdown including all three statuses, and the same home for System Admin and Viewer.
3. **Asset registry** — 10-row table, search/filter bar, pagination with range line and page buttons, sorting, status badges, row actions, soft-delete confirmation dialog explaining retention and no restore, photo/notes markers.
4. **Asset form** — required fields, default Good status, optional single photo, optional notes up to 1,000 chars with counter, read-only asset number and registration date on edit, embedded map pin picker with optional GPS shortcut and coordinate fields, and the non-blocking 10 m same-category nearby warning.
5. **Interactive map** — status-colored and glyph-differentiated markers, clustering, text legend, search/filter controls, empty-filter state, and read-only asset details panel (including an asset without a photo).
6. **Categories** — bilingual required names, optional description, duplicate and in-use deletion messages, 10-row pagination.
7. **Accounts (System Admin only)** — create dialog with initial password, edit dialog with no password field, separate reset-password dialog, enable/disable status, role badges, last-active-admin protection message, and no delete action.
8. **Not-authorized state** — shown when the demo role is Viewer and an admin-only screen is requested.

The prototype is a visual-review artifact only: data are local demo samples, controls simulate behavior, and no API or database connection exists.

## Approved visual review checklist

The written stage approval covers the package as submitted, including every area below:

- [x] Brand identity and v2 token/typography choices (`DS-001` to `DS-024`).
- [x] Shell, RTL/LTR, language switch, and responsive layout (`DS-025`, `DS-030`, `DS-031`).
- [x] Dashboard home layout, KPI tiles, zero-count category and status breakdown (`DS-022`, `DS-028`, `DS-029`, `DS-033`).
- [x] Account create/edit/reset/status dialogs (`DS-034`) and removal of email/forced-change visuals.
- [x] Category form and bilingual validation presentation (`DS-035`).
- [x] Asset form, optional photo, map pin capture, nearby warning, soft-delete confirmation (`DS-036`, `DS-038`, `DS-039`).
- [x] Map markers, legend, clustering, details panel, and search/filter states (`DS-032`, `DS-037`, `DS-038`).
- [x] Shared pagination/sorting and loading/empty/error/read-only states (`DS-037`, `DS-038`).
- [x] Accessibility baseline (`DS-017`, `DS-024`, `accessibility.md`).

## Approval gate

This Product Design package is **Approved** by the client / business owner through the written direction recorded on 2026-12-16 in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md). All design-system decisions `DS-001` to `DS-039` are `Approved`. The approval was recorded separately from the technical owner's Engineering Planning approval; both stage approvals are now recorded and are not bypassed before any application code change. All 27 tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)); [TASK-001](../tasks/TASK-001-backend-app-foundation-and-security.md) and [TASK-003](../tasks/TASK-003-frontend-platform-foundation.md) are `Ready` and the other 25 tasks remain `Blocked` until their dependencies are `Done`. No application code has started and the features remain `Planning`.

## Related deliverables

- [Design system](../design-system/README.md)
- [Engineering plan package](../engineering-plan/README.md) (parallel engineering studies approved separately by the technical owner on 2026-12-16)
- [Features](../features/README.md) and [PRDs](../prds/README.md)
- [Business Analysis](../BUSINESS-ANALYSIS.md) and [stage approval record](../open-questions/APPROVALS-2026-12-16.md)
