# Spacing and Layout

Values are aligned to the approved HTML prototype under [DS-040](README.md#ds-040). The [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) UI/UX enhancement decisions [DS-056](README.md#ds-056) to [DS-067](README.md#ds-067) (approved in writing by the business owner during the Product Design visual review on 2026-12-27 in [APPROVALS-2026-12-27-ui-ux-enhancement.md](../open-questions/APPROVALS-2026-12-27-ui-ux-enhancement.md) and [EPIC-002-visual-review.md](../product-design/EPIC-002-visual-review.md)) revise the shell, list toolbar, map page, dashboard order, and assistant workspace as described in [EPIC-002 spacing and layout](#epic-002-spacing-and-layout-ds-056-to-ds-067-approved) below; the existing scale, padding, and breakpoint tokens are reused.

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

- `breakpoint.compact` 980px (`@media (max-width: 980px)`): sign-in brand panel hidden and card layout becomes one column; desktop sidebar and assistant list rail are removed and replaced by a topbar navigation drawer and an assistant conversation `Sheet`; form and dashboard grids become one column; KPI row 2 columns; quick-access grid 1 column; map fills the content area with a filter Bottom Sheet and details Bottom Sheet (no persistent 320px column); assistant list is a `Sheet` that starts closed.
- `breakpoint.mobile` 640px (`@media (max-width: 640px)`): main padding `14px 12px 32px` (map page keeps no padding); topbar padding `0 10px`; brand sublabel hidden; user trigger shows avatar/chevron only; form grid 1 column; KPI row `1fr 1fr`; list filter Popover becomes a full-width Bottom Sheet; dashboard filter fields and actions stack full width; assistant thread/composer inline padding becomes 12px; `.hide-sm` hidden; filter fields stack vertically at full width.

Desktop is widths above 980px. Target browsers include current stable Chrome, Edge, Firefox, and Safari on desktop and mobile widths ([PRD-041](../prds/PRD-041-supported-browsers.md)).

## Shell layout ([DS-025](README.md#ds-025), [DS-030](README.md#ds-030))

| Area | Desktop (>980px) | Compact (≤980px) / mobile (≤640px) |
|---|---|---|
| App topbar | Fixed top, height 56px, surface, 1px bottom border, padding `0 16px`, gap 12px, `z-index: 30`; brand (logo 34px + name + optional sublabel), then language button, one user-menu trigger (replaces static user chip + separate logout under [DS-057](README.md#ds-057)) | At ≤980px a topbar menu button (`menu` icon) appears before the brand to open the navigation drawer; at ≤640px padding `0 10px`, brand sublabel hidden, user trigger shows avatar + chevron only |
| Sidebar | Fixed inline-start column, width 228px expanded / 64px collapsed via sidebar toggle, remembered in the browser ([DS-056](README.md#ds-056)); surface, 1px inline-end border, padding 12px (8px collapsed), gap 2px, scrolls vertically; nav label then nav items; collapsed shows centered icon-only items with tooltips/accessible names | At ≤980px the persistent sidebar/rail is removed; a temporary 280px drawer opens from the topbar menu button over a backdrop, always starts closed, overlays without resizing, closes on navigation/close/Escape/outside click and returns focus to the menu button |
| Main | Only scroll container; `flex: 1`, padding `20px 24px 40px`, `scroll-behavior: smooth`; inner `.main-inner` max-width 1240px centered; gain width automatically when the sidebar collapses | Padding `14px 12px 32px` at ≤640px; the map page is a scoped no-padding/no-scroll exception (below) |
| Scrollbar | Thin neutral custom scrollbar on main (`scrollbar.*`, [DS-025](README.md#ds-025)) | Native overlay scrollbar allowed |

The app root (`.app`) is a 100%-height flex column with `overflow: hidden`; the topbar is fixed height and the area below it holds the sidebar and main. `<main>` is the containing block and clipping boundary for its content, including absolutely positioned descendants, so the document scroll height equals the viewport height on shell routes ([DS-030](README.md#ds-030)). The map view isolates its own stacking context inside main.

## Page patterns

- **List page ([EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md), [DS-058](README.md#ds-058), [DS-059](README.md#ds-059)):** page header with title, subtitle, and primary action (create), card containing the compact toolbar (fixed search + "Filters" button with active count) directly above the table, optional removable active-filter chips row, table, and pagination; the remaining filters open in a 360px Popover (>640px) or full-width Bottom Sheet (≤640px); empty state with clear-filters action when no rows match.
- **Detail / form page:** back link above the page title, page actions (cancel secondary, save primary with `check` icon); asset form uses a `1.25fr .85fr` two-column layout (main column with basic/location/media cards, side column with nearby-warning/info cards) collapsing to one column at ≤980px; form fields use a 2-column `.form-grid` with `.span2` full-width fields collapsing to one column at ≤640px. "My account" ([DS-057](README.md#ds-057)) reuses the page header and a single read-only card (max-width 640px).
- **Dashboard home ([EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md), [DS-062](README.md#ds-062) to [DS-064](README.md#ds-064)):** order is welcome header with title/subtitle/scope chip → dashboard filter bar card (category, status, registration date From/To, Apply, Reset) → four KPI tiles in one row (`repeat(4, 1fr)`, 2 columns at ≤980px) → `.dash-grid` `1.25fr 1fr` with category horizontal bar chart card + always-visible scrolling exact table and status donut card + always-visible 3-row exact table, one column at ≤980px → quick-access section last (`repeat(auto-fit, minmax(210px, 1fr))`). [DS-033](README.md#ds-033) is superseded by [DS-062](README.md#ds-062).
- **Map page ([EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md), [DS-060](README.md#ds-060), [DS-061](README.md#ds-061)):** no persistent page header, full filter bar, or details column; the map fills the available content area beside the sidebar and below the topbar without page scrolling (`<main>` no padding/no scroll on this route) at every width. Overlay controls sit at top inline insets (Filters button with count, active-filter chips, legend); filters open in a 360px inline-start panel (>980px) or full-width Bottom Sheet (≤980px); marker details open in a 360px inline-end overlay drawer (>980px) or full-width Bottom Sheet (≤980px), or via `?asset=<id>`; URL state and focus return preserved.
- **AI assistant chats page ([DS-047](README.md#ds-047), [DS-055](README.md#ds-055), [DS-065](README.md#ds-065), [DS-066](README.md#ds-066)):** page header with title/subtitle and Memory + New chat actions (8px action gap, single 18px `page-head-margin-bottom` before the workspace), then a bounded two-pane workspace card that fills the remaining height of the shell main content below the header (`flex: 1`, min-height 480px; when less than 480px remains, `<main>` scrolls): desktop conversation list pane `280px` expanded (collapsible from its header to a `44px` inline-start reopen rail with remembered state; thread takes freed width) and thread `1fr` at inline-end; list and thread scroll independently while the composer stays pinned at the thread bottom (a scoped exception to the main-only scroll rule for this workspace); thread content has **no fixed max-width** and uses 24px inline padding (12px at ≤640px); at ≤980px the list moves into a Sheet (`assistant.list.sheet` width, starts closed, desktop preference ignored) and the thread takes the full workspace; at ≤640px bubbles max-width 92%, confirmation-card actions stack, and page padding follows the mobile shell rule.
- **Sign-in page:** `.login-wrap` two equal columns `1fr 1fr` on `color.surface.subtle`; brand panel hidden at ≤980px; form panel centered, `.login-card` max-width 400px, padding 28px, radius 8px, border 1px, `shadow.md`. Language switch available before sign-in (`.topline` above the card heading).
- **Not-authorized view:** centered in a min-height 420px area with 32px padding; code `403`, title, explanation, and a back-to-dashboard button.

## EPIC-002 spacing and layout (DS-056 to DS-067, approved)

- **Shell ([DS-056](README.md#ds-056), [DS-057](README.md#ds-057)):** sidebar 228px ↔ 64px on desktop >980px with a 30px toggle in its header; topbar height 56px unchanged; compact/mobile ≤980px shows a 34px topbar menu button and a temporary 280px (max `min(280px, 84vw)`) nav drawer with backdrop; one 34px topbar user trigger (avatar + chevron at ≤640px) opens a 260px dropdown aligned to the inline-end; main padding unchanged except the map route.
- **List toolbar and panel ([DS-058](README.md#ds-058), [DS-059](README.md#ds-059)):** toolbar padding 10px 14px, gap 8px; search flex 1 1 220px (min-width 200px, full row at ≤640px); Filters button 36px high with 20px count pill; chips row padding 8px 14px, gap 6px; panel width 360px on desktop >640px (max-height `min(70vh, 560px)`), full-width bottom sheet at ≤640px (max-height 85vh); header 12px 14px, body 12px 14px with 12px field gap, footer 10px 14px.
- **Map ([DS-060](README.md#ds-060), [DS-061](README.md#ds-061)):** map page `<main>` padding 0, no scroll; map fills remaining area; overlay controls inset-inline 10px top 10px; desktop filter panel 360px from inline-start and details drawer 360px from inline-end inside the map area; at ≤980px both become full-width bottom sheets (max-height 85vh) with handle, backdrop, sticky/scrollable content; details content padding 14px; no permanent side column.
- **Dashboard ([DS-062](README.md#ds-062) to [DS-064](README.md#ds-064)):** filter bar card padding 12px 14px, gap 10px, margin-bottom 16px, fields wrap ≤980px and stack ≤640px; KPI row margin-bottom 16px; `.dash-grid` `1.25fr 1fr`, gap 14px, align-items start, margin-bottom 16px, one column ≤980px; donut 180px centered with 3-row exact table below; category plot max-height 280px and category exact table max-height 220px scrolling inside the card; quick-access section follows with heading `text.md`/600 margin-bottom 8px and `.quick-grid` margin-bottom 0.
- **Assistant ([DS-065](README.md#ds-065), [DS-066](README.md#ds-066)):** workspace grid `280px 1fr` ↔ `44px 1fr`, transition 240ms, rail 44px at inline-start; thread body padding 16px block / 24px inline (12px inline at ≤640px); composer padding 10px 24px (10px 12px ≤640px); no thread max-width; bubbles keep max-width 88% desktop / 92% ≤640px; [DS-055](README.md#ds-055) height behavior (flex 1, min-height 480px, independent scroll, pinned composer) unchanged; compact Sheet unchanged and starts closed.
- **Density exceptions:** the map page's no-scroll full-area layout and the assistant workspace's independent thread scroll are deliberate scoped exceptions to main-only scroll ([DS-025](README.md#ds-025)); every other shell route keeps `<main>` as the only scroll container. No new spacing scale values are introduced.

## Density ([DS-008](README.md#ds-008))

Compact on desktop (input height 36px, button 36px, button-sm 30px, icon button 34px, table cell padding 10px 12px, table font 13px) and comfortable on touch: interactive controls keep at least a 44px invisible hit area on pointer-coarse devices (`layout.touch.target.min` 44px) without changing their visual size. Never shrink touch hit areas below 44px.

## RTL

Use CSS logical properties everywhere: `margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `border-inline-start`, `text-align: start/end`. Directional icons mirror automatically through `rtl:rotate-180` utilities or `.flip`. See [rtl-and-i18n.md](rtl-and-i18n.md).
