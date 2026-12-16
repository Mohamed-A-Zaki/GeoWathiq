# Spacing and Layout

## Spacing scale ([DS-012](README.md#ds-012))

Base unit 4px: `space.1` 4px, `.2` 8px, `.3` 12px, `.4` 16px, `.5` 20px, `.6` 24px, `.8` 32px, `.10` 40px, `.12` 48px, `.16` 64px, `.20` 80px.

| Use | Token |
|---|---|
| Component inner gap | `space.2`–`space.3` |
| Form field vertical rhythm | `space.4` |
| Card padding (compact) | `space.4` |
| Section gap | `space.6` |
| Page padding small / desktop | `space.4` / `space.6` |
| KPI tile padding | `dashboard.kpi.padding` (`space.3`) |

## Breakpoints

Mobile-first; breakpoints `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px, `2xl` 1536px. Target browsers include current stable Chrome, Edge, Firefox, and Safari on desktop and mobile widths ([PRD-041](../prds/PRD-041-supported-browsers.md)).

## Shell layout ([DS-025](README.md#ds-025), [DS-030](README.md#ds-030))

| Area | Desktop (`lg+`) | Mobile / tablet |
|---|---|---|
| App header | Fixed, height `layout.header.height` (56px); language switch, role badge, account menu | Same header with menu button |
| Sidebar | Fixed at inline-start, width `layout.sidebar.width` (256px), collapsible to 64px | Off-canvas sheet opened from header |
| Main | Only scroll container; padding `space.6`; max content width `layout.content.max` (1120px) centered | Padding `space.4`; scrolls under fixed header |
| Scrollbar | Thin neutral custom scrollbar, always visible on main (`scrollbar.*`) | Native overlay scrollbar allowed |

`<main>` is the containing block and clipping boundary for its content, including absolutely positioned descendants, so the document scroll height equals the viewport height on shell routes ([DS-030](README.md#ds-030)). The map view isolates its own stacking context inside main.

## Page patterns

- **List page:** page header with title and primary action (create), filter bar (search, category, status, date range), table with sortable headers, range line and pagination; empty state when no rows match.
- **Detail / form page:** shared page header with icon-only back control (inline-start), title/subtitle, primary save action (inline-end); grouped fields in a single column on mobile and two columns up to `layout.content.max` on desktop.
- **Dashboard home:** welcome header with role, quick-access cards, four KPI tiles, category breakdown card and status breakdown card; both roles see the same home ([DS-033](README.md#ds-033)).
- **Map page:** shared filter bar above a map card; legend overlay; selected-asset details side panel on desktop and bottom sheet on mobile.
- **Auth page:** centered card on `color.surface.subtle`, max width 420px, language switch available before sign-in.

## Density ([DS-008](README.md#ds-008))

Compact on desktop (`table.row.height.compact` 32px, form controls 40px) and comfortable on touch (`layout.touch.target.min` 44px on pointer-coarse devices). Never shrink touch targets below 44px.

## RTL

Use CSS logical properties everywhere: `margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `border-inline-start`. Directional icons mirror automatically through `rtl:rotate-180` utilities. See [rtl-and-i18n.md](rtl-and-i18n.md).
