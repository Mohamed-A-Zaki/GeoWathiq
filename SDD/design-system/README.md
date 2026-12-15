# GeoWathiq Design System

The visual language for GeoWathiq (جيو واثق): a modern Saudi governmental
enterprise UI. This folder is the contract between design intent and code; it
contains Markdown only. The values live in [tokens.md](tokens.md).

## Inputs

- **Brief:** "Saudi Government Minimalism", primary Deep Saudi Green
  (`color.primary.600`), secondary Slate Blue (`color.secondary.600`),
  white/light-gray/charcoal neutrals, IBM Plex Sans Arabic + IBM Plex Sans,
  Arabic-first RTL with English LTR.
- **TDRs:** [TDR-003](../tdrs/TDR-003-tailwind-v4.md) (Tailwind v4),
  [TDR-004](../tdrs/TDR-004-shadcn-ui.md) (shadcn/ui),
  [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md) (react-i18next, ar/en, RTL),
  [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md) (Leaflet map).
- **PRDs:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md),
  [PRD-005](../prds/PRD-005-responsive-web-access.md),
  [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md), and
  [PRD-013](../prds/PRD-013-asset-core-data-fields.md)–[PRD-032](../prds/PRD-032-account-deletion-creator-protection.md)
  (asset list/form, map, dashboard, accounts, categories, statuses).

## Design principles

1. **Clarity over decoration.** Separation comes from space and thin borders,
   not shadows or ornament.
2. **Trust through restraint.** One brand green for primary action; status colors
   are reserved for status.
3. **Arabic-first, bilingual by design.** RTL is the default, not a retrofit;
   English is a first-class second locale.
4. **Accessible by construction.** Every color pair is calculated; focus and
   targets are specified, not left to chance.
5. **Dense but legible.** Compact on desktop, comfortable on touch.

## Files

| File | Contents |
|---|---|
| [tokens.md](tokens.md) | Every value: primitive, semantic, component tokens; type, spacing, shape, motion, icons. |
| [colors.md](colors.md) | Palette roles, status colors, focus, calculated contrast, do/don't. |
| [typography.md](typography.md) | IBM Plex families, scale, weights, Arabic/Latin rules. |
| [spacing-and-layout.md](spacing-and-layout.md) | `space.*` scale, grid, breakpoints, page patterns, density. |
| [shape-and-elevation.md](shape-and-elevation.md) | Sharp radius scale, borders, shadows, z-index. |
| [motion.md](motion.md) | Durations, easing, interaction map, reduced motion. |
| [iconography.md](iconography.md) | Lucide usage, sizes, status icons, RTL mirroring. |
| [components.md](components.md) | Specs for every required component (states, tokens, a11y, RTL). |
| [accessibility.md](accessibility.md) | WCAG 2.2 AA baseline, focus, keyboard, forms, screen reader. |
| [rtl-and-i18n.md](rtl-and-i18n.md) | Logical properties, mirroring, Arabic typography, numbers/dates, bidi. |
| [framework-mapping.md](framework-mapping.md) | Tokens → Tailwind v4 `@theme` and shadcn/ui CSS variables. |

Conditional files: `motion.md`, `iconography.md`, and `rtl-and-i18n.md` all
apply here (states need motion; icons are required; Arabic RTL is required), so
none were skipped.

## How to use

1. Start from [tokens.md](tokens.md); never hard-code a value in a component.
2. Use **semantic** tokens in UI code and **component** tokens inside component
   variants; primitives are for building the theme only.
3. Map the theme once per [framework-mapping.md](framework-mapping.md); keep
   shadcn variables as aliases of the semantic tokens.
4. Build with logical properties so one codebase serves RTL and LTR.
5. Adding a token or component: add a new `DS-` decision (next number), update
   `tokens.md` and the affected file, and record it below. Never renumber or edit
   a past decision.

## Decision log

⭐ = recommended, ✅ = chosen. Sources: **Stated** (from the brief), **Derived**
(from an Approved TDR/PRD), **Open** (asked as a choice), **Default** (confirmed
default).

| ID | Decision | Source | Status | Options offered | Related | Date |
|---|---|---|---|---|---|---|
| <a id="ds-001"></a>[DS-001](colors.md) | Primary color is `#176B52` (Deep Saudi Green) | Stated | Approved | Provided by the user; no options were offered | [TDR-003](../tdrs/TDR-003-tailwind-v4.md) | 2026-12-11 |
| <a id="ds-002"></a>[DS-002](colors.md) | Secondary color is `#36566F` (Slate Blue) | Stated | Approved | Provided by the user; no options were offered | [TDR-003](../tdrs/TDR-003-tailwind-v4.md) | 2026-12-11 |
| <a id="ds-003"></a>[DS-003](colors.md) | Neutral palette is cool (slate-tinted) | Open | Approved | A ⭐✅ Cool (slate-tinted); B Pure gray; C Warm gray; D Not decided yet | [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-11 |
| <a id="ds-004"></a>[DS-004](README.md) | Style direction is Saudi Government Minimalism | Stated | Approved | Provided by the user; no options were offered | [PRD-005](../prds/PRD-005-responsive-web-access.md) | 2026-12-11 |
| <a id="ds-005"></a>[DS-005](iconography.md) | Icon library is Lucide | Open | Approved | A ⭐✅ Lucide; B Heroicons; C Tabler Icons; D Not decided yet | [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-11 |
| <a id="ds-006"></a>[DS-006](README.md) | Light theme only for now | Open | Approved | A ⭐✅ Light only for now; B Support light + dark now; C Plan dark mode later; D Not decided yet | [TDR-003](../tdrs/TDR-003-tailwind-v4.md) | 2026-12-11 |
| <a id="ds-007"></a>[DS-007](colors.md) | Status uses a separate semantic color set | Open | Approved | A ⭐✅ Separate semantic set; B Reuse brand green for Good; C Monochrome + icon/label; D Not decided yet | [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md) | 2026-12-11 |
| <a id="ds-008"></a>[DS-008](spacing-and-layout.md) | UI density is compact | Open | Approved | A ⭐ Comfortable; B ✅ Compact; C Spacious; D Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md) | 2026-12-11 |
| <a id="ds-009"></a>[DS-009](shape-and-elevation.md) | Corner radius is sharp/minimal | Open | Approved | A ⭐ Medium / soft; B ✅ Sharp / minimal; C Rounded; D Not decided yet | [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-11 |
| <a id="ds-010"></a>[DS-010](typography.md) | Fonts are IBM Plex Sans Arabic (ar) and IBM Plex Sans (en) | Stated | Approved | Provided by the user; no options were offered | [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md) | 2026-12-11 |
| <a id="ds-011"></a>[DS-011](typography.md) | Type scale is 1.25 on a 16px base | Default | Approved | Assumed default, confirmed by the user | [TDR-003](../tdrs/TDR-003-tailwind-v4.md) | 2026-12-11 |
| <a id="ds-012"></a>[DS-012](spacing-and-layout.md) | Spacing base unit is 4px | Derived | Approved | Derived from [TDR-003](../tdrs/TDR-003-tailwind-v4.md) (Tailwind v4 default); no options were offered | [TDR-003](../tdrs/TDR-003-tailwind-v4.md) | 2026-12-11 |
| <a id="ds-013"></a>[DS-013](shape-and-elevation.md) | Elevation is border-first with minimal shadows | Default | Approved | Assumed default, confirmed by the user | [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-11 |
| <a id="ds-014"></a>[DS-014](motion.md) | Motion is minimal (120/180/240ms, ease-out) | Default | Approved | Assumed default, confirmed by the user | [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-11 |
| <a id="ds-015"></a>[DS-015](tokens.md) | Tokens use three tiers (primitive, semantic, component) | Derived | Approved | Derived from [TDR-003](../tdrs/TDR-003-tailwind-v4.md) / [TDR-004](../tdrs/TDR-004-shadcn-ui.md); no options were offered | [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-11 |
| <a id="ds-016"></a>[DS-016](components.md) | Component inventory is derived from the PRD screens | Derived | Approved | Derived from [PRD-013](../prds/PRD-013-asset-core-data-fields.md)–[PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) and [PRD-001](../prds/PRD-001-user-roles-and-permissions.md)–[PRD-012](../prds/PRD-012-account-core-fields.md); no options were offered | [PRD-001](../prds/PRD-001-user-roles-and-permissions.md)–[PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) | 2026-12-11 |
| <a id="ds-017"></a>[DS-017](accessibility.md) | Accessibility baseline is WCAG 2.2 AA | Default | Approved | Assumed default, confirmed by the user | [PRD-005](../prds/PRD-005-responsive-web-access.md) | 2026-12-11 |
| <a id="ds-018"></a>[DS-018](rtl-and-i18n.md) | RTL via logical properties; mirror directional icons only | Derived | Approved | Derived from [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md) and [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md); no options were offered | [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md) | 2026-12-11 |
| <a id="ds-019"></a>[DS-019](framework-mapping.md) | Tokens map to Tailwind v4 `@theme` + shadcn/ui CSS variables | Derived | Approved | Derived from [TDR-003](../tdrs/TDR-003-tailwind-v4.md) and [TDR-004](../tdrs/TDR-004-shadcn-ui.md); no options were offered | [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md) | 2026-12-11 |
| <a id="ds-020"></a>[DS-020](rtl-and-i18n.md) | Display numerals use Western digits (0–9) | Default | Approved | Assumed default, confirmed by the user | [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-017](../prds/PRD-017-asset-number-generation.md) | 2026-12-11 |
| <a id="ds-021"></a>[DS-021](typography.md) | Fonts load from the Google Fonts CDN | Open | Approved | A ⭐✅ Google Fonts CDN; B self-hosted `woff2` subsets; C Not decided yet | [DS-010](#ds-010), [TDR-003](../tdrs/TDR-003-tailwind-v4.md) | 2026-12-11 |
| <a id="ds-022"></a>[DS-022](components.md) | Dashboard charts use shadcn/ui Charts (Recharts) with the chart tokens | Open | Approved | A ⭐✅ shadcn/ui Charts (Recharts); B custom SVG; C Not decided yet | [PRD-029](../prds/PRD-029-dashboard-indicators.md)–[PRD-031](../prds/PRD-031-dashboard-total-scope.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [DS-007](#ds-007) | 2026-12-11 |
| <a id="ds-023"></a>[DS-023](rtl-and-i18n.md) | Editable text inputs (including email) follow the page direction; only non-input LTR tokens (asset numbers, coordinates, emails/URLs shown as data) are bidi-isolated | Open | Superseded by [DS-031](#ds-031) | A ⭐✅ All email inputs in the app follow the page direction; B Only the login email field; C Not decided yet | [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [DS-016](#ds-016), [DS-018](#ds-018) | 2026-12-11 |
| <a id="ds-024"></a>[DS-024](accessibility.md) | Focus indicator is a border/inset highlight, never an external halo; the visible-focus requirement of [DS-017](#ds-017) still holds | Open | Approved | A ⭐✅ Inset/border emphasis (no external halo), keeps focus visible; B Remove all focus feedback; C Keep the external halo | [DS-013](#ds-013), [DS-016](#ds-016), [DS-017](#ds-017) | 2026-12-12 |
| <a id="ds-025"></a>[DS-025](spacing-and-layout.md) | Header and sidebar stay fixed; only the main region scrolls, with a thin neutral custom scrollbar | Open | Approved | A ⭐✅ Thin neutral (8px, thumb `color.border.strong`, hover `color.neutral.700`); B Thin brand green; C Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md), [DS-008](#ds-008) | 2026-12-12 |
| <a id="ds-026"></a>[DS-026](components.md) | A shared page header carries an icon-only back control (inline-start), title/subtitle, and the primary action (inline-end); used on detail/form pages that have a parent | Open | Approved | A ⭐✅ Page header; B Text link above the title; C Global app header; D Not decided yet | [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md) | 2026-12-12 |
| <a id="ds-027"></a>[DS-027](iconography.md) | Action buttons keep their label and add a leading icon: save `check`, destructive confirm `trash-2`, back a directional arrow that mirrors | Open | Approved | A ⭐✅ Save + Delete + Back; B Delete + Back only; C Icon-only primary actions; D Not decided yet | [DS-005](#ds-005), [DS-016](#ds-016) | 2026-12-12 |
| <a id="ds-028"></a>[DS-028](components.md) | The dashboard breakdown shows the top N categories (default 8) plus "Other", and a collapsible exact-count table scrolls inside a fixed-height card | Open | Approved | A Fixed-height card + internal scroll; B ⭐✅ Top N + full table; C Compact row list; D Not decided yet | [PRD-029](../prds/PRD-029-dashboard-indicators.md), [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md), [DS-022](#ds-022) | 2026-12-12 |
| <a id="ds-029"></a>[DS-029](components.md) | Dashboard KPI tiles stay four but compact (`dashboard.kpi.padding`, `dashboard.kpi.value.font`) in one non-stretching row | Open | Approved | A ⭐✅ Four compact tiles; B Single summary strip; C Not decided yet | [PRD-029](../prds/PRD-029-dashboard-indicators.md) | 2026-12-12 |
| <a id="ds-030"></a>[DS-030](spacing-and-layout.md) | The `<main>` scroll container is also the containing block and clipping boundary for its content, including absolutely positioned descendants, so the document scroll height equals the viewport height on shell routes | Open | Approved | A ⭐✅ Main is the containing block and clipping boundary for absolutely positioned descendants, and the document scroll height equals the viewport on shell routes; B Fix only the shell root (`fixed inset-0`); C Lock `html`/`body` scroll while the shell is mounted; D Not decided yet | [DS-025](#ds-025), [PRD-005](../prds/PRD-005-responsive-web-access.md) | 2026-12-13 |
| <a id="ds-031"></a>[DS-031](rtl-and-i18n.md) | No forced LTR: text, data tokens, and the map container follow the page direction, and no element hard-codes `dir="ltr"`; supersedes [DS-023](#ds-023) | Open | Approved | A ⭐✅ Remove every hard-coded `dir="ltr"` (asset numbers, dashboard counts, selected file name, map container) while the language switch still sets `rtl`/`ltr` on `<html>`; B Remove it from data tokens only and keep the map container LTR; C Remove all direction values including the language switch; D Not decided yet | [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [DS-018](#ds-018), [DS-023](#ds-023) | 2026-12-13 |
| <a id="ds-032"></a>[DS-032](components.md) | The dashboard home orders its content as a welcome and role header, quick-access section cards, KPI tiles, then the breakdown charts and tables, reusing the existing compact tokens and card-link styling | Open | Approved | A ⭐✅ Header with welcome + role → quick-access cards → KPIs → charts/tables; B Header → KPIs → cards → charts/tables; C Header → KPIs → charts/tables → cards; D Not decided yet | [PRD-037](../prds/PRD-037-role-based-landing-dashboard-home.md), [DS-016](#ds-016), [DS-022](#ds-022), [DS-028](#ds-028), [DS-029](#ds-029) | 2026-12-15 |

## Not approved (pending)

None.

## Blocked

None.

## Unconfirmed defaults

None. Font delivery was confirmed as [DS-021](#ds-021); the dashboard top-N
(default 8) and the fixed breakdown height are recorded inside
[DS-028](#ds-028); the data-table engine (TanStack Table) is an implementation
choice recorded in the task plan, not a design decision.

## Governance

- Every change is a new `DS-` decision; the old row is marked `Superseded by
  DS-0XX`, and affected files and tokens are updated.
- `tokens.md` is the only place values are edited; other files reference names.
- Design changes that need a product or technical decision are blocked on the
  relevant PRD/TDR instead of being assumed.
