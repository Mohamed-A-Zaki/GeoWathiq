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
- Main region scrolls independently; page title row then content.
- Navigation is hidden or disabled by role: Viewers do not see admin-only items
  (accounts, dashboard — [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md)).

## Page patterns

| Pattern | Structure |
|---|---|
| **List + filters** (assets) | Title + primary action; filter bar row; data table; pagination footer. |
| **Form** (asset, account, category) | Single column, `layout.content.max`; grouped fields; sticky action bar on mobile. |
| **Map** | Full-bleed map region + collapsible filter panel; marker detail as a side panel/drawer. |
| **Auth** | Centered card on `color.surface.subtle`, max one column. |
| **Dashboard** | KPI row (total + by-status) above a by-category breakdown; cards use `space.6` gaps. |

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

## Do / Don't

- **Do** keep paddings on the `space.*` grid.
- **Do** let the map and tables use available width; cap forms and long text.
- **Don't** mix compact controls with spacious page padding on the same screen.
- **Don't** hide required actions behind horizontal scroll on mobile; use a
  sticky action bar.
