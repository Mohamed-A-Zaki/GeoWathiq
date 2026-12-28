# Product Design (v2) — approved visual package

- **Status:** Approved — client / business owner written approval recorded 2026-12-16; visual-parity decision [DS-040](../design-system/README.md#ds-040) recorded by the technical owner on 2026-12-18
- **Stage:** Product Design (independent stage after Business Analysis approval)
- **Date:** 2026-12-16; 2026-12-18 visual-parity addendum
- **Baseline:** v2; v1 design archived at tag `v1-baseline`
- **Business Analysis approval:** recorded 2026-12-16 in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md); the independent Product Design approval is recorded there separately.
- **Inputs:** approved [PRDs](../prds/README.md), [Business Analysis](../BUSINESS-ANALYSIS.md), the frozen v1 prototype at the repository root, the approved [design system](../design-system/README.md), and the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).

## Purpose

This package is the independent Product Design deliverable for the v2 correction cycle. It reviews the existing visual identity and screens against the approved business rules, keeps what is healthy, updates only the affected parts, and provides an interactive HTML prototype for the owner's visual review. The package and prototype are approved as submitted; no application code has been changed by this stage.

## Design direction

The v1 visual identity is retained and evolved, not redesigned: Deep Saudi Green (`#176B52`) as the single primary action color, Slate Blue (`#36566F`) as secondary/focus, cool slate neutrals, IBM Plex Sans Arabic with IBM Plex Sans, sharp minimal radii, a border-first elevation style, and compact desktop density with comfortable touch targets. Arabic remains the default locale in RTL, English is a first-class LTR second locale, and the selected language persists. Every token value and component rule is recorded in the approved [design system](../design-system/README.md) (`DS-001` to `DS-040`, all `Approved`; `DS-011` type scale is superseded by `DS-040`). The 2026-12-18 visual-parity decision [DS-040](../design-system/README.md#ds-040) makes this HTML prototype the binding visual reference for all eight screens, excluding demo-only elements (see the addendum below).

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
| Standalone asset details page (2026-12-20) | Adjust / Reuse | New read-only `/assets/:id` page for both roles reusing the approved asset-form layout, photo preview, read-only map with fixed pin, and details-panel typography; no new visual language, no filters/search, no editing controls; adds a "View on map" link to `/map?asset=<id>` ([DS-045](../design-system/README.md#ds-045), [PRD-049](../prds/PRD-049-standalone-asset-details-page.md)) | Medium |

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

## Visual parity addendum (2026-12-18)

On 2026-12-18 the technical owner chose Route A in writing ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)), recorded as [DS-040](../design-system/README.md#ds-040). Confirmed scope wording: "الشكل والترتيب والألوان والـ Components فقط مع استثناء عناصر الديمو، صح؟"

- **Binding visual reference:** the approved HTML prototype ([geo-wathiq-v2-prototype.html](prototype/geo-wathiq-v2-prototype.html)) defines layout, ordering, colors, and components for all eight screens (Sign in, Dashboard home, Asset registry list, Asset form, Interactive map, Categories, Accounts, Not-authorized) in Arabic and English at desktop (>980px), compact (≤980px), and mobile (≤640px) widths.
- **Not changed by parity:** product behavior, security, permissions, endpoints, validation, and product copy remain governed by the approved PRDs and TDRs; where a shorter demo label differs from approved PRD copy, the PRD copy wins.
- **Demo-only elements excluded:** role switcher, demo login buttons and demo error trigger, demo loading/error controls, prefilled demo credentials, demo state controls, demo footers (`login-foot`, `shell-foot`, `sidebar-footer`), `demo-note` alert, `display` demo toasts including the GPS demo toast, and the demo map hint (real Leaflet attribution replaces it).
- **Ambiguity resolutions:** retain invisible 44px touch hit areas; toasts stay at least 5s (prototype demo uses 2800ms); PRD copy wins over shorter demo labels; [DS-023](../design-system/README.md#ds-023)/[DS-031](../design-system/README.md#ds-031) direction rules replace prototype `dir="auto"`/`dir="ltr"`; real Leaflet map plus GPS replaces illustrative SVG map and GPS demo toast; unused `.map-filter-floating` is not required; pagination is hidden only when empty and visible for non-empty lists; create-mode registration date shows the prototype hint; `home_scope` chips and viewer alerts are product copy.
- **Design-system impact:** [DS-040](../design-system/README.md#ds-040) aligns token and component values in [tokens.md](../design-system/tokens.md) and the design-system files to the prototype; [DS-011](../design-system/README.md#ds-011) (1.25 scale on 16px base) is superseded by [DS-040](../design-system/README.md#ds-040); [DS-039](../design-system/README.md#ds-039) stays Approved (44px touch targets and non-blocking toasts; the prototype's centered full-width mobile dialog with 16px gutters is the visual reference). All other design decisions remain Approved.
- **Planning only:** parity tasks [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-035](../tasks/TASK-035-global-visual-check.md) were added and existing UI tasks received [DS-040](../design-system/README.md#ds-040) sources and parity acceptance criteria. They were initially `Blocked`; after the 2026-12-18 written answers ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)), [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) is `Ready`, [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md) to [TASK-035](../tasks/TASK-035-global-visual-check.md) remain `Blocked` on dependencies, and all four features are `Building`. No application code is changed, committed, or pushed by this addendum.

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

This Product Design package is **Approved** by the client / business owner through the written direction recorded on 2026-12-16 in [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md). All design-system decisions `DS-001` to `DS-040` are `Approved` (`DS-001` to `DS-039` on 2026-12-16; [DS-040](../design-system/README.md#ds-040) on 2026-12-18, superseding the [DS-011](../design-system/README.md#ds-011) type scale). The 2026-12-16 approval was recorded separately from the technical owner's Engineering Planning approval; both stage approvals are now recorded and are not bypassed before any application code change. All 27 original tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)); the 2026-12-18 visual-parity answer adds [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-035](../tasks/TASK-035-global-visual-check.md) as `Blocked` pending explicit Q1 approval and their dependency gates ([tasks README](../tasks/README.md)). The visual-parity planning answer alone made no task `Ready`; after the later 2026-12-18 written answers ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)), [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) is `Ready` while [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md) to [TASK-035](../tasks/TASK-035-global-visual-check.md) remain `Blocked` on dependencies, and all four features are `Building`.

## Related deliverables

- [Design system](../design-system/README.md)
- [Engineering plan package](../engineering-plan/README.md) (parallel engineering studies approved separately by the technical owner on 2026-12-16)
- [Features](../features/README.md) and [PRDs](../prds/README.md)
- [Business Analysis](../BUSINESS-ANALYSIS.md) and [stage approval record](../open-questions/APPROVALS-2026-12-16.md)

## [FEAT-006](../features/FEAT-006-account-category-search.md) visual review - 2026-12-27

**Status:** Approved on 2026-12-27 ([owner approval](../open-questions/ANSWERS-2026-12-27-account-category-search.md#design-and-engineering-approval)). [Interactive review with synthetic records](prototype/account-category-filters.html). The original approved prototype remains unchanged.

Reuse the asset search pattern, typography, colors, date picker, inputs, clear action, table and pager. Adjust the toolbar on both management lists. New controls cover count bounds, description presence and two labeled date groups. Remove nothing. Keep management actions outside the toolbar. No design token changes.

Review both directions and narrow widths. Keep input labels visible and tab order logical. Show search first, then list-specific controls, then dates. Stack on narrow screens. Announce totals politely and associate errors with the invalid group. Show clear filters in the empty state and keep it keyboard accessible. The review isolates the controls and uses native date inputs as stand-ins for the product date picker. Production dates follow [PRD-042](../prds/PRD-042-date-display-and-timezone.md). The approved layout covers both management lists.

## [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) visual review - approved (2026-12-27)

**Status:** Approved — written business owner approval recorded 2026-12-27 in [APPROVALS-2026-12-27-ui-ux-enhancement.md](../open-questions/APPROVALS-2026-12-27-ui-ux-enhancement.md) (question-panel answer: "أيوه، موافق على مرحلة الـ Product Design (موصى به)"); [DS-056](../design-system/README.md#ds-056) to [DS-067](../design-system/README.md#ds-067) are `Approved`. The approved baseline package and prototype above remain unchanged; this package covers the revised parts of [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md) to [FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md) ([PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md) to [PRD-071](../prds/PRD-071-first-release-scope-after-ui-ux-enhancement.md)).

- **Visual review package:** [EPIC-002-visual-review.md](EPIC-002-visual-review.md) (layouts, states, responsive/RTL/accessibility notes, Reuse/Adjust/Remove/New traceability, review checklist, approval gate).
- **Interactive prototype:** [epic-002-ui-ux-enhancement.html](prototype/epic-002-ui-ux-enhancement.html) (self-contained, no network, synthetic data, Arabic/English RTL/LTR, width preview, review toolbar).
- **Written answers:** Q1–Q16 and D1–D6 in [ANSWERS-2026-12-27-ui-ux-enhancement.md](../open-questions/ANSWERS-2026-12-27-ui-ux-enhancement.md); Business Analysis approved 2026-12-27 in [APPROVALS-2026-12-27-ui-ux-enhancement.md](../open-questions/APPROVALS-2026-12-27-ui-ux-enhancement.md).
- **Approved design-system decisions:** [DS-056](../design-system/README.md#ds-056) shell sidebar/drawer, [DS-057](../design-system/README.md#ds-057) user menu/My account, [DS-058](../design-system/README.md#ds-058) compact list toolbar, [DS-059](../design-system/README.md#ds-059) list filter panel surface, [DS-060](../design-system/README.md#ds-060) full-area map/filter panel, [DS-061](../design-system/README.md#ds-061) map details drawer/sheet, [DS-062](../design-system/README.md#ds-062) dashboard order (supersedes [DS-033](../design-system/README.md#ds-033)), [DS-063](../design-system/README.md#ds-063) dashboard charts/tables, [DS-064](../design-system/README.md#ds-064) dashboard filters, [DS-065](../design-system/README.md#ds-065) assistant thread width (supersedes [DS-048](../design-system/README.md#ds-048)), [DS-066](../design-system/README.md#ds-066) assistant list collapse, [DS-067](../design-system/README.md#ds-067) assistant safe Markdown and Copy.
- **Stops before Engineering Planning:** this approval is for Product Design only. No TDR, database, architecture, task, code, test, migration, commit, push, or deployment work is authorized; Engineering Planning & Technical Specifications is not started and needs its own written stage approval.
