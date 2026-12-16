# GeoWathiq Design System (v2, proposed)

- **Status:** Proposed — submitted with the independent Product Design package for visual review; visual approval not yet recorded
- **Date:** 2026-12-16
- **Baseline:** v2; evolves the v1 design system archived at tag `v1-baseline`
- **Inputs:** approved [PRDs](../prds/README.md), proposed [TDRs](../tdrs/README.md), the frozen v1 visual identity (`#176B52`, `#36566F`, IBM Plex fonts, sharp radii, RTL-first), and the [Product Design impact analysis](../product-design/README.md).

This folder is the contract between design intent and code. It contains Markdown only; values live in [tokens.md](tokens.md) and the runtime mapping lives in [framework-mapping.md](framework-mapping.md). Every design decision [DS-001](#ds-001) to [DS-039](#ds-039) is `Not approved` until the business owner records visual approval of the Product Design stage; no visual implementation change is made before that approval and the Engineering Planning approval.

## Design principles

1. **Clarity over decoration.** Separation comes from space and thin borders, not shadows or ornament.
2. **Trust through restraint.** One brand green for primary action; status colors are reserved for asset status.
3. **Arabic-first, bilingual by design.** RTL is the default, not a retrofit; English is a first-class second locale; no email or forced-LTR input fields exist.
4. **Accessible by construction.** Every color pair is calculated; focus, keyboard, targets, and non-color status cues are specified.
5. **Dense but legible.** Compact on desktop, comfortable on touch; only `<main>` scrolls.
6. **Evolve, do not rebuild.** Keep the healthy v1 visual language, primitives, shell, and components; adjust only affected screens and components listed in the Product Design impact analysis.

## Files

| File | Contents |
|---|---|
| [tokens.md](tokens.md) | Every value: primitive, semantic, and component tokens; type, spacing, shape, motion, icons. |
| [colors.md](colors.md) | Palette roles, status colors, focus, calculated contrast, do/don't. |
| [typography.md](typography.md) | IBM Plex families, scale, weights, Arabic/Latin rules, digits and dates. |
| [spacing-and-layout.md](spacing-and-layout.md) | 4px scale, grid, breakpoints, shell, page patterns, density, scrollbar. |
| [shape-and-elevation.md](shape-and-elevation.md) | Radius scale, borders, shadows, z-index. |
| [motion.md](motion.md) | Durations, easing, interaction map, reduced motion. |
| [iconography.md](iconography.md) | Lucide usage, sizes, status glyphs, RTL mirroring. |
| [components.md](components.md) | Specs for every required component: states, tokens, accessibility, RTL. |
| [accessibility.md](accessibility.md) | WCAG 2.2 AA baseline, focus, keyboard, forms, dialogs, tables, charts. |
| [rtl-and-i18n.md](rtl-and-i18n.md) | Logical properties, mirroring, Arabic typography, numbers/dates, bidi. |
| [framework-mapping.md](framework-mapping.md) | Tokens to Tailwind v4 `@theme` and shadcn/ui CSS variables. |

Conditional files: `motion.md`, `iconography.md`, and `rtl-and-i18n.md` all apply, so none were skipped.

## How to use

1. Start from [tokens.md](tokens.md); never hard-code a value in a component.
2. Use **semantic** tokens in UI code and **component** tokens inside component variants; primitives build the theme only.
3. Map the theme once per [framework-mapping.md](framework-mapping.md); keep shadcn variables as aliases of semantic tokens.
4. Build with logical properties so one codebase serves RTL and LTR.
5. Adding a token or component: add a new `DS-` decision (next number), update `tokens.md` and the affected file, and record it in the decision log. Never edit a decided record in place: a change is a new decision that supersedes the old one.

## Decision log

Status is `Not approved` for every row until the business owner records written visual approval of the Product Design stage. Options list the alternatives offered for review; no option is recorded as chosen. ⭐ marks a proposal only when written in the options text.

| ID | Decision | Source | Status | Options offered | Related | Date |
|---|---|---|---|---|---|---|
| <a id="ds-001"></a>DS-001 | Primary color is `#176B52` (Deep Saudi Green) | Stated | Not approved | Provided in the brief (v1 brand retained); no options offered | [PRD-005](../prds/PRD-005-responsive-web-access.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md) | 2026-12-16 |
| <a id="ds-002"></a>DS-002 | Secondary color is `#36566F` (Slate Blue) | Stated | Not approved | Provided in the brief (v1 brand retained); no options offered | [PRD-005](../prds/PRD-005-responsive-web-access.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md) | 2026-12-16 |
| <a id="ds-003"></a>DS-003 | Neutral palette is cool (slate-tinted) | Default | Not approved | A Cool slate-tinted neutrals (proposed); B pure gray; C warm gray; D Not decided yet | [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-16 |
| <a id="ds-004"></a>DS-004 | Style direction is Saudi Government Minimalism, evolved from the v1 identity | Stated | Not approved | Provided in the brief; evolve the v1 identity without redesign (owner BQ-032); no options offered | [PRD-005](../prds/PRD-005-responsive-web-access.md) | 2026-12-16 |
| <a id="ds-005"></a>DS-005 | Icon library is Lucide | Default | Not approved | A Lucide (proposed); B Heroicons; C Tabler Icons; D Not decided yet | [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-16 |
| <a id="ds-006"></a>DS-006 | Light theme only in the current scope | Default | Not approved | A Light only (proposed); B light and dark in this release; C plan dark mode later; D Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md) | 2026-12-16 |
| <a id="ds-007"></a>DS-007 | Statuses use a separate semantic color set: Good green, Needs maintenance amber, Out of service red, always paired with text or glyph | Derived | Not approved | A Separate semantic status set with text/glyph (proposed); B reuse brand green for Good; C monochrome plus icon/label; D Not decided yet | [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md) | 2026-12-16 |
| <a id="ds-008"></a>DS-008 | UI density is compact on desktop and comfortable on touch | Default | Not approved | A Compact desktop and comfortable touch (proposed); B comfortable everywhere; C spacious; D Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) | 2026-12-16 |
| <a id="ds-009"></a>DS-009 | Corner radius is sharp and minimal (2/4/6/8px scale) | Default | Not approved | A Sharp minimal radius scale (proposed); B medium/soft; C rounded; D Not decided yet | [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-16 |
| <a id="ds-010"></a>DS-010 | Fonts are IBM Plex Sans Arabic (Arabic) and IBM Plex Sans (Latin) | Stated | Not approved | Provided in the brief (v1 typography retained); no options offered | [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md) | 2026-12-16 |
| <a id="ds-011"></a>DS-011 | Type scale is 1.25 on a 16px base with Arabic line-height lifts | Default | Not approved | A 1.25 scale on 16px with Arabic line-height lifts (proposed); B 1.333 scale; C fixed pixel sizes; D Not decided yet | [TDR-003](../tdrs/TDR-003-tailwind-v4.md) | 2026-12-16 |
| <a id="ds-012"></a>DS-012 | Spacing base unit is 4px | Default | Not approved | A 4px base unit (proposed); B 8px base unit; C rem-based ad hoc spacing; D Not decided yet | [TDR-003](../tdrs/TDR-003-tailwind-v4.md) | 2026-12-16 |
| <a id="ds-013"></a>DS-013 | Elevation is border-first with minimal shadows | Default | Not approved | A Border-first with minimal shadows (proposed); B shadow-heavy cards; C flat with no separation; D Not decided yet | [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-16 |
| <a id="ds-014"></a>DS-014 | Motion is minimal: 120 ms fast, 180 ms base, 240 ms slow, ease-out, respecting reduced motion | Default | Not approved | A Minimal durations and reduced-motion support (proposed); B longer decorative motion; C no transitions; D Not decided yet | [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-16 |
| <a id="ds-015"></a>DS-015 | Tokens use three tiers: primitive, semantic, component | Derived | Not approved | A Three-tier tokens (proposed); B one flat palette; C per-component hard-coded values; D Not decided yet | [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-16 |
| <a id="ds-016"></a>DS-016 | Component inventory is derived from the approved PRD screens | Derived | Not approved | A Inventory derived from the v2 PRDs (proposed); B use a fixed kit only; C build only screen-specific one-off components; D Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="ds-017"></a>DS-017 | Accessibility baseline is WCAG 2.2 AA | Default | Not approved | A WCAG 2.2 AA (proposed); B WCAG 2.1 A; C no explicit baseline; D Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md) | 2026-12-16 |
| <a id="ds-018"></a>DS-018 | RTL uses CSS logical properties; only directional icons are mirrored | Derived | Not approved | A Logical properties plus mirrored directional icons (proposed); B separate RTL stylesheet; C forced LTR layout; D Not decided yet | [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md) | 2026-12-16 |
| <a id="ds-019"></a>DS-019 | Tokens map to Tailwind v4 `@theme` and shadcn/ui CSS variables in one runtime file | Derived | Not approved | A One runtime mapping to `@theme` and shadcn variables (proposed); B duplicate token definitions per component; C CSS-in-JS theme; D Not decided yet | [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-16 |
| <a id="ds-020"></a>DS-020 | Displayed numerals use Western digits (0–9); dates display Gregorian DD/MM/YYYY in Riyadh timezone | Derived | Not approved | A Western digits and Gregorian DD/MM/YYYY Riyadh time (proposed); B Arabic-Indic digits; C browser local timezone; D Not decided yet | [PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-023](../prds/PRD-023-asset-registration-date.md) | 2026-12-16 |
| <a id="ds-021"></a>DS-021 | Fonts load from the Google Fonts CDN with local system fallbacks; self-hosting is an optional deployment improvement | Default | Not approved | A Google Fonts CDN with fallbacks (proposed); B self-hosted woff2 subsets; C system fonts only; D Not decided yet | [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md) | 2026-12-16 |
| <a id="ds-022"></a>DS-022 | Dashboard breakdown uses accessible simple charts and full tables; no chart is the only way to read a value | Default | Not approved | A shadcn/ui Charts (Recharts) plus exact tables (proposed); B custom SVG charts only; C tables only with no chart; D Not decided yet | [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md) | 2026-12-16 |
| <a id="ds-023"></a>DS-023 | Every editable text input (username, names, search, description) follows the page direction; no element hard-codes `dir=ltr`; directional data may use Unicode bidi isolation only when needed | Derived | Not approved | A Page direction for all inputs and content, no forced LTR (proposed); B force LTR for data fields; C force RTL everywhere including English mode; D Not decided yet | [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-042](../prds/PRD-042-date-display-and-timezone.md) | 2026-12-16 |
| <a id="ds-024"></a>DS-024 | Focus indicator is an inset/border emphasis with a visible ring and offset; no visible focus is removed | Default | Not approved | A Visible inset/border emphasis (proposed); B browser default only; C remove focus outline; D Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md) | 2026-12-16 |
| <a id="ds-025"></a>DS-025 | Header and sidebar stay fixed; only the main region scrolls, with a thin neutral scrollbar | Default | Not approved | A Fixed shell and main-only scroll with neutral scrollbar (proposed); B whole-page scroll; C hidden scrollbars; D Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md) | 2026-12-16 |
| <a id="ds-026"></a>DS-026 | A shared page header carries a back control (inline-start), title/subtitle, and the primary action (inline-end) on detail and form pages | Default | Not approved | A Shared page header with back/title/action (proposed); B text link above the title; C no shared header; D Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md) | 2026-12-16 |
| <a id="ds-027"></a>DS-027 | Save and destructive confirm buttons keep their labels and add a leading icon: save `check`, delete `trash-2` | Default | Not approved | A Label plus leading check/trash-2 icons (proposed); B labels only; C icon-only actions; D Not decided yet | [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="ds-028"></a>DS-028 | Dashboard shows every category and all three statuses, including zero counts; long category lists scroll inside a fixed-height card | Derived | Not approved | A Full zero-inclusive category/status breakdown in a fixed-height scrolling card (proposed); B top-N categories plus Other; C hide zero rows; D Not decided yet | [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](../prds/PRD-031-dashboard-total-scope.md) | 2026-12-16 |
| <a id="ds-029"></a>DS-029 | Dashboard KPI tiles stay four compact tiles: Total assets plus one tile per status, in one non-stretching row | Default | Not approved | A Four compact KPI tiles (proposed); B single summary strip; C separate totals table only; D Not decided yet | [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md) | 2026-12-16 |
| <a id="ds-030"></a>DS-030 | `<main>` is the scroll container, containing block, and clipping boundary for its content so the document scroll height equals the viewport on shell routes | Derived | Not approved | A Main is the containing block and clipping boundary (proposed); B fix only the shell root; C lock html/body scroll; D Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md) | 2026-12-16 |
| <a id="ds-031"></a>DS-031 | All content, data tokens, and map containers follow the page direction; no element hard-codes `dir=ltr`, and the language switch sets `rtl`/`ltr` on `<html>` | Derived | Not approved | A Page-level direction only (proposed); B force LTR on data tokens and map; C force RTL even in English; D Not decided yet | [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md) | 2026-12-16 |
| <a id="ds-032"></a>DS-032 | Map markers use a distinct color and glyph per status, a text legend, self-contained `divIcon` markers, and an isolated stacking context | Derived | Not approved | A Color + glyph markers with legend and isolated map stacking context (proposed); B colored dots without glyphs; C cluster-only markers; D Not decided yet | [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-033](../prds/PRD-033-map-location-capture.md) | 2026-12-16 |
| <a id="ds-033"></a>DS-033 | Dashboard home layout is welcome header with role, quick-access cards, KPI tiles, then category and status breakdowns; both roles see this home | Derived | Not approved | A Welcome header → quick-access cards → KPI tiles → breakdowns (proposed); B KPI tiles first; C role-specific pages; D Not decided yet | [PRD-008](../prds/PRD-008-dashboard-visibility.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md) | 2026-12-16 |
| <a id="ds-034"></a>DS-034 | Account forms show full name, username, role, and status; no email field exists; create includes an initial password; edit contains no password field; reset password is a separate dialog | Derived | Not approved | A Separate create/edit/reset dialogs as described (proposed); B optional password field on edit; C combined edit/reset form; D Not decided yet | [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md), [PRD-003](../prds/PRD-003-account-management.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="ds-035"></a>DS-035 | Category forms show required Arabic name, required English name, and optional description, with character limits and duplicate error messages in the active language | Derived | Not approved | A Bilingual category form with required names and optional description (proposed); B single name field; C free-text category on asset form; D Not decided yet | [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md) | 2026-12-16 |
| <a id="ds-036"></a>DS-036 | Asset form shows required name, category, status (default Good), location pin picker with optional GPS shortcut, optional single photo, optional notes; asset number and registration date are read-only when editing | Derived | Not approved | A Form as described with map pin picker and optional photo (proposed); B mandatory photo and no map picker; C address text fields; D Not decided yet | [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md) | 2026-12-16 |
| <a id="ds-037"></a>DS-037 | Shared list pattern: fixed 10-row pages, range line, numbered page buttons with ellipses, previous/next, and sortable column headers; controls follow reading direction | Derived | Not approved | A Shared 10-row pagination and sorting pattern (proposed); B page-size selector; C load-more without page numbers; D Not decided yet | [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) | 2026-12-16 |
| <a id="ds-038"></a>DS-038 | Each list and panel has explicit loading (skeleton), empty, and error states; errors use inline alerts with a retry action and Viewer read-only messaging where relevant | Derived | Not approved | A Explicit skeleton, empty, and error states with retry (proposed); B blank panel on empty/error; C toast-only errors; D Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md) | 2026-12-16 |
| <a id="ds-039"></a>DS-039 | Dialogs are centered on desktop and full-width sheets on small screens; touch targets are at least 44px; toasts appear bottom-end without blocking actions | Default | Not approved | A Centered desktop dialogs, mobile sheets, 44px targets, non-blocking toasts (proposed); B side drawers only; C browser confirm/alert dialogs; D Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md) | 2026-12-16 |

## Not approved (pending)

All 39 design decisions are proposed and `Not approved`; they await the owner's written visual approval and the technical owner's Engineering Planning approval.

## Blocked

None.

## Unconfirmed defaults

None beyond the pending decisions above. Proposed values that need explicit confirmation: status palette contrast pairs (calculated in [colors.md](colors.md)), the 44px touch target, the 10-row page size pattern, and the dashboard fixed-height breakdown card.

## v1 traceability and reuse

| Area | v1 decision | v2 classification |
|---|---|---|
| Brand colors, slate neutrals, typography, 4px spacing, sharp radii, motion, Lucide icons | v1 [DS-001](#ds-001) to [DS-014](#ds-014), [DS-020](#ds-020), [DS-021](#ds-021) | Reuse as proposed (same visual identity, owner direction BQ-032) |
| Token tiers and Tailwind/shadcn mapping | v1 [DS-015](#ds-015), [DS-019](#ds-019) | Reuse |
| Focus ring, main-only scroll, page header, save/delete icons, shared pagination | v1 [DS-024](#ds-024), [DS-025](#ds-025), [DS-026](#ds-026), [DS-027](#ds-027), [DS-030](#ds-030) | Reuse/Adjust: pagination now covers accounts, categories, and assets with 10 rows |
| Account and category forms | v1 [DS-032](#ds-032), [DS-034](#ds-034) era screens | Adjust: no email, no password on edit, separate reset, bilingual category names, account status |
| Dashboard breakdown and KPI tiles | v1 [DS-028](#ds-028), [DS-029](#ds-029) | Adjust: every category and status shown including zeros; four KPI tiles kept |
| Role landing redirects | v1 dashboard/role-specific landing | Remove: both roles land on dashboard home ([DS-033](#ds-033)) |
| Asset form and map markers | v1 asset photo required, map direction handling | Adjust/New: optional photo, map pin picker with optional GPS, status glyph markers, 10 m warning alert ([DS-032](#ds-032), [DS-036](#ds-036)) |
| Lists and states | v1 table and empty state | New/Adjust: explicit loading, empty, error, and read-only states for every list ([DS-037](#ds-037), [DS-038](#ds-038)) |

## Governance

- Every change is a new `DS-` decision; the old row is marked `Superseded by DS-0XX`, and affected files and tokens are updated.
- `tokens.md` is the only place values are edited; other files reference names.
- Design changes that need a product or technical decision are blocked on the relevant PRD/TDR instead of being assumed.
