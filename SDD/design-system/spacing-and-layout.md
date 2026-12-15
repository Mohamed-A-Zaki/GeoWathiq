# Spacing and layout

Values live in [tokens.md](tokens.md). The UI is **compact** (chosen) and
responsive ([PRD-005](../prds/PRD-005-responsive-web-access.md)).

## Spacing

- Base unit is **`space.1`** (derived from [TDR-003](../tdrs/TDR-003-tailwind-v4.md)).
- Use the `space.*` scale only; never arbitrary pixel values.
- Common rhythm: `space.2` inside controls, `space.4` between related fields,
  `space.6` between sections, `space.8`–`space.12` around page blocks.

## Grid

- 12 columns, gutter `layout.grid.gutter`.
- Container `layout.container.max`; readable content `layout.content.max`.
- Breakpoints: `layout.breakpoint.sm/md/lg/xl/2xl`.

| Range | Layout |
|---|---|
| < `sm` | Single column; sidebar becomes a drawer; tables scroll horizontally or switch to stacked cards. |
| `sm`–`lg` | Single column content, collapsible sidebar. |
| ≥ `lg` | Persistent sidebar (`layout.sidebar.width`) + content. |
| ≥ `xl` | Content capped at `layout.content.max`, centered. |

## App shell

- Fixed header `layout.header.height` for brand, language switch, account menu.
- Sidebar `layout.sidebar.width`, collapsible to `layout.sidebar.width.collapsed`.
- Header and sidebar stay fixed; the **main region scrolls independently** inside
  a single scroll container ([DS-025](README.md#ds-025)). The document body does
  not scroll the app shell.
- The scroll container is the `<main>` landmark; each page renders a
  [Page header](components.md#page-header) (optional back control, title,
  subtitle, primary action) then its content.
- `<main>` is also the containing block and clipping boundary for its content,
  including absolutely positioned descendants such as visually hidden labels
  ([DS-030](README.md#ds-030)). No descendant may extend the document scroll
  area: on shell routes the document scroll height equals the viewport height.
  This keeps the document body from scrolling the app shell even when a page's
  content, pagination, or overlays are taller than the viewport.
- The main region uses the thin neutral custom scrollbar (`scrollbar.*`); the
  track and thumb are always visible, hover only increases thumb contrast.
- Navigation is hidden or disabled by role: Viewers do not see admin-only items
  (accounts, dashboard — [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md)).

## Page patterns

| Pattern | Structure |
|---|---|
| **List + filters** (assets) | Title + primary action; filter bar row; data table; pagination footer. |
| **Form** (asset, account, category) | Single column, `layout.content.max`; grouped fields; sticky action bar on mobile. |
| **Map** | Full-bleed map region + collapsible filter panel; marker detail as a side panel/drawer. |
| **Auth** | Centered card on `color.surface.subtle`, max one column. |
| **Dashboard** | Welcome + role page header, then a responsive quick-access card grid (Assets, Map, Users, Categories), then a compact KPI row (total + by-status, four tiles) above a fixed-height by-category breakdown with an internal scroll; the chart shows the top N (default 8) with the rest in "Other", and a collapsible exact-count table lists every category. Gaps are `space.4` and cards never stretch ([DS-028](README.md#ds-028), [DS-029](README.md#ds-029), [DS-032](README.md#ds-032)). |

## Density and touch

- Compact is the default: table rows `table.row.height.compact`, control height
  `button.height.md` / `input.height.md`.
- **Touch exception:** on pointer-coarse devices (mobile/tablet), interactive
  targets must reach `layout.touch.target.min`. Increase row/control
  height on touch rather than shrinking targets. This is the accepted trade-off
  of compact density: dense on desktop, comfortable on touch.
- Increase density only through tokens; never override per screen.

## Page spacing rules

- Page padding: `space.4` on mobile, `space.6` on desktop.
- Vertical section gap: `space.6`; card inner padding: `space.4`.
- Form field gap: `space.4`; label-to-input gap: `space.1`.
- Sticky headers/sidebars use `z.sticky`.
- Only the main content region scrolls; the header and sidebar never move. Long
  lists inside a dashboard card scroll within the card
  (`dashboard.breakdown.height`), never the whole page.

## Do / Don't

- **Do** keep paddings on the `space.*` grid.
- **Do** let the map and tables use available width; cap forms and long text.
- **Don't** mix compact controls with spacious page padding on the same screen.
- **Don't** hide required actions behind horizontal scroll on mobile; use a
  sticky action bar.
