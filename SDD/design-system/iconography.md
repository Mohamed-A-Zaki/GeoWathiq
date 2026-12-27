# Iconography

## Library ([DS-005](README.md#ds-005))

Icons come from **Lucide** (`lucide-react`); no inline SVG copies of standard icons ([ARCH-024](../ARCHITECTURE.md#arch-024)). Values are aligned to the prototype under [DS-040](README.md#ds-040): stroke width `icon.stroke.width` **1.8**, round caps and joins, inheriting `currentColor`. Do not mix icon libraries or hand-draw standard icons. The prototype's inline `<symbol>` set (`shield, pin, grid, box, map, layers, users, logout, plus, search, edit, trash, check, x, chev-r, chev-l, globe, lock, user, camera, alert, info, refresh, arrow, key, power, note, sort, filter, menu, eye, gps, flag`) maps to the Lucide equivalents below. The [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) UI/UX enhancement ([DS-056](README.md#ds-056) to [DS-067](README.md#ds-067), approved in writing by the business owner on 2026-12-27) adds only four Lucide icons: `panel-left-close`, `panel-left-open`, `chevron-down`, and `copy`; existing `filter`, `menu`, `user`, `log-out`, `x`, `check`, `sparkles`, `brain`, and `send-horizontal` are reused.

## Sizes

| Token / class | Size | Use |
|---|---|---|
| `icon.size.sm` / `.icon-sm` | 16px | Inside badges, inputs, compact buttons, alert leading icon, legend markers |
| `icon.size.md` / `.icon` | 18px | Default: buttons, navigation items, page header, quick cards, icon buttons, modal close |
| `icon.size.lg` / `.icon-lg` | 22px | Empty state icon, not-authorized icon, brand/logo mark in brand panels |

Icons inherit `currentColor` so contrast follows the text token of their context.

## Required icon set

| Meaning | Prototype symbol | Lucide icon | Notes |
|---|---|---|---|
| Brand shield / logo | `shield` | `shield-check` or `shield` | Brand mark; same footprint in topbar and sign-in panel |
| Dashboard | `grid` | `layout-grid` | Navigation and quick card |
| Assets / registry | `box` | `package` / `boxes` | Navigation, quick card, empty state |
| Map | `map` | `map` | Navigation and quick card |
| Categories | `layers` | `layers` / `tags` | Navigation and quick card |
| Accounts | `users` | `users` | Admin-only navigation and quick card |
| Sign-out | `logout` | `log-out` | Menu item inside the topbar user menu ([DS-057](README.md#ds-057)); the separate topbar logout icon button is superseded |
| Sign-in | `lock` | `log-in` / `lock` | Sign-in page |
| Language | `globe` | `languages` / `globe` | Language switch button |
| Search | `search` | `search` | Filter bar and input icon |
| Add / create | `plus` | `plus` | Direction-neutral |
| Save | `check` | `check` | Leading icon on save buttons ([DS-027](README.md#ds-027)) |
| Delete / close / remove | `trash`, `x` | `trash-2`, `x` | Delete confirm, dialog close, clear |
| Edit | `edit` | `pencil` | Row action |
| View details | `eye` | `eye` | Viewer row action and scope chip icon |
| Back | `arrow` | `arrow-left` / `arrow-right` | Back link; mirrors logically in RTL |
| Previous / next page | `chev-l`, `chev-r` | `chevron-left`, `chevron-right` | Logical previous/next; flip with reading direction |
| Status Good | `check` | `check` | Badge and legend; map marker renders glyph `✓` |
| Status Needs maintenance | `alert` | `triangle-alert` | Badge and legend; map marker renders glyph `!` |
| Status Out of service | `x` | `circle-x` | Badge and legend; map marker renders glyph `×` |
| Location pin / GPS | `pin`, `gps` | `map-pin`, `locate-fixed` | Asset form location picker and GPS shortcut |
| Photo upload / camera | `camera` | `camera` / `image-plus` | Optional photo field |
| Nearby warning | `alert` | `triangle-alert` | Non-blocking warning alert |
| Info | `info` | `info` | Informational alert |
| Error | `alert` | `circle-alert` | Inline error alert and toast |
| Password reset | `key` | `key-round` | Separate explicit reset action |
| Account status / toggle | `power` | `power` | Enable/disable account action; status badge uses good/inactive styles |
| Sort | `sort` | `arrow-up-down` | Sortable table header |
| Filter / menu / note / flag / layers / refresh | `filter`, `menu`, `note`, `flag`, `layers`, `refresh` | matching Lucide names | Secondary UI icons |
| AI assistant navigation/avatar | — | `sparkles` | Sidebar item after Dashboard, assistant avatar, assistant empty state ([DS-046](README.md#ds-046), [DS-048](README.md#ds-048), [DS-053](README.md#ds-053)); decorative when paired with text |
| Chat actions menu | — | `ellipsis-vertical` | Overflow menu trigger on each conversation list item ([DS-050](README.md#ds-050)); requires a localized `aria-label` |
| Memory | — | `brain` | Memory button in the chats page header ([DS-051](README.md#ds-051)) |
| Send message | — | `send-horizontal` | Composer send button ([DS-052](README.md#ds-052)); directional, mirrors in RTL |
| Retry failed turn | — | `refresh-cw` | Retry action in assistant error state ([DS-053](README.md#ds-053)); not mirrored |
| Sidebar collapse / expand and assistant list collapse / reopen | — | `panel-left-close`, `panel-left-open` | Collapse toggle in desktop sidebar and assistant list header; reopen button in collapsed sidebar/assistant rail ([DS-056](README.md#ds-056), [DS-066](README.md#ds-066)); directional, mirror in RTL; require localized tooltip and `aria-label` |
| User menu chevron | — | `chevron-down` | Decorative indicator inside the topbar user-menu trigger ([DS-057](README.md#ds-057)); not mirrored; rotates 180° while open (motion optional, reduced-motion instant) |
| Copy reply | — | `copy` | Copy action on completed assistant replies ([DS-067](README.md#ds-067)); not mirrored; success state swaps to `check` |
| Compact navigation drawer / My account | — | `menu`, `user`, `x`, `log-out`, `globe` | Topbar menu button opens the compact navigation drawer ([DS-056](README.md#ds-056)); "My account" uses `user`; existing icons, not mirrored |

## Map markers ([DS-032](README.md#ds-032))

Each map marker is a self-contained `divIcon` (no external marker image requests) using the status marker token color, white glyph (`✓` good, `!` needs maintenance, `×` out of service, rendered as text at 11px/700 inside the 28px circle) and a 2px white border (`shadow.marker`). Marker color is never the only cue: the glyph differs per status and a visible text legend explains all three. The selected marker receives a 3px outline in `color.secondary.600` with 2px offset and hover scales to 1.12. Clusters are 40px minimum circles with count text 12px/800, 3px white border, primary-700 fill, hover scale 1.08, expanded state secondary-700, focus outline 3px `color.secondary.600` with offset 3px.

## RTL mirroring

Mirror only directional icons (`arrow`, `chevron-left`/`chevron-right`, `panel-left-close`, `panel-left-open`, `log-in`/`log-out`, `undo`, `redo`, `list-ordered`, `send-horizontal`) using `.flip` (`html[dir="rtl"] .flip { transform: scaleX(-1) }`) or Tailwind `rtl:rotate-180`, never by swapping the semantic meaning. Do not mirror `search`, `filter`, `check`, `trash-2`, `plus`, `map-pin`, `x`, `menu`, `user`, `chevron-down`, `copy`, status glyphs, brand marks, `sparkles`, `brain`, `ellipsis-vertical`, or `refresh-cw`. For `panel-left-close`/`panel-left-open`, mirror the icon in RTL so "collapse" always points toward the inline-start edge where the sidebar/rail lives; labels and `aria-label`s still describe collapse/expand semantics. `log-out` keeps the approved directional mirroring rule.

## Accessibility

- Decorative icons beside a visible text label use `aria-hidden="true"`.
- Icon-only buttons (topbar menu button, sidebar/list collapse and reopen, user-menu trigger when name text is hidden at ≤640px, dialog/sheet close, field close, chip remove, row actions, back link, map details close, overlay filter controls) require a localized `aria-label` and a tooltip where the icon alone is visible; tooltips are never the only accessible name ([DS-056](README.md#ds-056) to [DS-067](README.md#ds-067)).
- Status is always readable as text; glyph+color are reinforcement. The `copy` icon carries a visible localized "Copy" label in the reply footer, so it is decorative next to the label; its success swap to `check` keeps the label change and live announcement ([DS-067](README.md#ds-067)).
