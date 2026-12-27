# Spacing and Layout

Values are aligned to the approved HTML prototype under [DS-040](README.md#ds-040).

## Spacing scale ([DS-012](README.md#ds-012))

Base unit 4px: `space.1` 4px, `.2` 8px, `.3` 12px, `.4` 16px, `.5` 20px, `.6` 24px, `.8` 32px, `.10` 40px, `.12` 48px, `.16` 64px, `.20` 80px.

| Use | Token / value |
|---|---|
| Component inner gap | `space.2`–`space.3` (7px–12px in prototype components) |
| Form field vertical rhythm | 14px between fields (`field.margin-bottom`), 5px label gap, 16px form grid column gap |
| Card padding (compact) | `.card-pad` 16px; card head 14px 16px |
| Section gap | `space.4`/`space.6` |
| Main padding | `20px 24px 40px` desktop; `14px 12px 32px` at ≤640px |
| Dashboard KPI padding | 14px 16px |

## Breakpoints

Desktop-first, matching the prototype `max-width` queries ([DS-040](README.md#ds-040)):

- `breakpoint.compact` 980px (`@media (max-width: 980px)`): sign-in brand panel hidden and card layout becomes one column; sidebar collapses to 64px icon rail; form, map, and dashboard grids become one column; KPI row 2 columns; quick-access grid 1 column; map card min-height 400px.
- `breakpoint.mobile` 640px (`@media (max-width: 640px)`): main padding `14px 12px 32px`; topbar padding `0 10px`; brand sublabel hidden; form grid 1 column; KPI row `1fr 1fr`; user chip name/role hidden; `.hide-sm` hidden; filters stack vertically with fields at full width.

Desktop is widths above 980px. Target browsers include current stable Chrome, Edge, Firefox, and Safari on desktop and mobile widths ([PRD-041](../prds/PRD-041-supported-browsers.md)).

## Shell layout ([DS-025](README.md#ds-025), [DS-030](README.md#ds-030))

| Area | Desktop (>980px) | Compact (≤980px) / mobile (≤640px) |
|---|---|---|
| App topbar | Fixed top, height 56px, surface, 1px bottom border, padding `0 16px`, gap 12px, `z-index: 30`; brand (logo 34px + name + optional sublabel), then language button, user chip, logout icon button | At ≤640px padding `0 10px`, brand sublabel hidden, user chip text hidden (avatar only) |
| Sidebar | Fixed inline-start column, width 228px, surface, 1px inline-end border, padding 12px, gap 2px, scrolls vertically; nav label then nav items | At ≤980px width 64px, padding 8px; nav label and item labels hidden, items centered icon-only |
| Main | Only scroll container; `flex: 1`, padding `20px 24px 40px`, `scroll-behavior: smooth`; inner `.main-inner` max-width 1240px centered | Padding `14px 12px 32px` at ≤640px |
| Scrollbar | Thin neutral custom scrollbar on main (`scrollbar.*`, [DS-025](README.md#ds-025)) | Native overlay scrollbar allowed |

The app root (`.app`) is a 100%-height flex column with `overflow: hidden`; the topbar is fixed height and the area below it holds the sidebar and main. `<main>` is the containing block and clipping boundary for its content, including absolutely positioned descendants, so the document scroll height equals the viewport height on shell routes ([DS-030](README.md#ds-030)). The map view isolates its own stacking context inside main.

## Page patterns

- **List page:** page header with title, subtitle, and primary action (create), card containing filter bar, table, and pagination; empty state with clear-filters action when no rows match.
- **Detail / form page:** back link above the page title, page actions (cancel secondary, save primary with `check` icon); asset form uses a `1.25fr .85fr` two-column layout (main column with basic/location/media cards, side column with nearby-warning/info cards) collapsing to one column at ≤980px; form fields use a 2-column `.form-grid` with `.span2` full-width fields collapsing to one column at ≤640px.
- **Dashboard home:** welcome header with title, subtitle, and scope chip; quick-access grid (`repeat(auto-fit, minmax(210px, 1fr))`), four KPI tiles in one row (`repeat(4, 1fr)`, 2 columns at ≤980px), then `.dash-grid` `1.25fr 1fr` with category breakdown card and status breakdown card collapsing to one column at ≤980px ([DS-033](README.md#ds-033)).
- **Map page:** page header with scope chip, filter bar card, then `.map-layout` `1fr 320px` with map card (min-height 540px) and details side panel, collapsing to one column at ≤980px.
- **AI assistant chats page ([DS-047](README.md#ds-047), [DS-055](README.md#ds-055)):** page header with title/subtitle and Memory + New chat actions (8px action gap, single 18px `page-head-margin-bottom` before the workspace), then a bounded two-pane workspace card that fills the remaining height of the shell main content below the header (`flex: 1`, min-height 480px; when less than 480px remains, `<main>` scrolls): conversation list pane `assistant.list.width` at inline-start and thread `1fr` at inline-end; list and thread scroll independently while the composer stays pinned at the thread bottom (a scoped exception to the main-only scroll rule for this workspace); at ≤980px the list moves into a Sheet (`assistant.list.sheet` width) and the thread takes the full workspace; at ≤640px bubbles max-width 92%, confirmation-card actions stack, and page padding follows the mobile shell rule. Chat thread content is centered with max-width `assistant.thread.max-width`.
- **Sign-in page:** `.login-wrap` two equal columns `1fr 1fr` on `color.surface.subtle`; brand panel hidden at ≤980px; form panel centered, `.login-card` max-width 400px, padding 28px, radius 8px, border 1px, `shadow.md`. Language switch available before sign-in (`.topline` above the card heading).
- **Not-authorized view:** centered in a min-height 420px area with 32px padding; code `403`, title, explanation, and a back-to-dashboard button.

## Density ([DS-008](README.md#ds-008))

Compact on desktop (input height 36px, button 36px, button-sm 30px, icon button 34px, table cell padding 10px 12px, table font 13px) and comfortable on touch: interactive controls keep at least a 44px invisible hit area on pointer-coarse devices (`layout.touch.target.min` 44px) without changing their visual size. Never shrink touch hit areas below 44px.

## RTL

Use CSS logical properties everywhere: `margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `border-inline-start`, `text-align: start/end`. Directional icons mirror automatically through `rtl:rotate-180` utilities or `.flip`. See [rtl-and-i18n.md](rtl-and-i18n.md).
