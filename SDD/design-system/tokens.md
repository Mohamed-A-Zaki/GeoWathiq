# Design Tokens

[DS-070](README.md#ds-070) binds `assistant.composer.send.size` to `assistant.composer.textarea.min-height` (44px).

All values live here and are owned by the approved design system. Components reference tokens, never raw hex values or pixel numbers. Tokens exist in three tiers ([DS-015](README.md#ds-015) in the decision log): **primitive** → **semantic** → **component**. All values below are aligned to the approved HTML prototype under [DS-040](README.md#ds-040) (approved 2026-12-18); [DS-011](README.md#ds-011) (1.25 type scale on a 16px base) is superseded by [DS-040](README.md#ds-040) and replaced by the fixed prototype type scale below. Every other design-system decision remains Approved. The AI assistant addition ([DS-046](README.md#ds-046) to [DS-054](README.md#ds-054), 2026-12-24) adds only component tokens in the `Assistant` row; it introduces no new primitive or semantic colors and no new font families. [DS-055](README.md#ds-055) (approved 2026-12-25) revises the assistant workspace sizing: the workspace fills the remaining height of the shell main content with `flex: 1` and a 480px minimum height, and the fixed viewport `calc()` height tokens are removed; no new colors or fonts are added. The [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) UI/UX enhancement decisions [DS-056](README.md#ds-056) to [DS-067](README.md#ds-067) (drafted 2026-12-27 from written owner answers and approved PRDs, approved in writing by the business owner during the Product Design visual review on 2026-12-27) add only layout and component tokens for adaptive shell navigation, list filter access, the full-area map, dashboard charts/filters, and the assistant workspace; they add no new primitive or semantic colors, no new font families, no new radii, and no dark-mode variant.

## Primitive colors

The prototype defines exactly these steps; intermediate ramp steps from the earlier token set are retired under [DS-040](README.md#ds-040).

### Primary — Deep Saudi Green
| Token | Value |
|---|---|
| `color.primary.50` | `#EAF5F0` |
| `color.primary.100` | `#CFE9DE` |
| `color.primary.600` | `#176B52` |
| `color.primary.700` | `#135A45` |
| `color.primary.800` | `#0F4736` |

### Secondary — Slate Blue
| Token | Value |
|---|---|
| `color.secondary.50` | `#EDF1F5` |
| `color.secondary.200` | `#B0C0D0` |
| `color.secondary.600` | `#36566F` |
| `color.secondary.700` | `#2C475C` |

### Neutral — cool slate
| Token | Value | Token | Value |
|---|---|---|---|
| `color.neutral.0` | `#FFFFFF` | `color.neutral.400` | `#A8B0BB` |
| `color.neutral.50` | `#F7F9FB` | `color.neutral.500` | `#8A93A0` |
| `color.neutral.100` | `#F1F4F7` | `color.neutral.700` | `#55606E` |
| `color.neutral.200` | `#E4E9EF` | `color.neutral.800` | `#3C4757` |
| `color.neutral.300` | `#D5DBE3` | `color.neutral.900` | `#0F1B2A` |

### Supporting families
| Token | Value | Token | Value |
|---|---|---|---|
| `color.success.50` | `#EAF7EF` | `color.warning.50` | `#FFF7E6` |
| `color.success.700` | `#15803D` | `color.warning.500` | `#D97706` |
| `color.danger.50` | `#FDECEC` | `color.warning.700` | `#B45309` |
| `color.danger.500` | `#DC2626` | `color.danger.700` | `#B91C1C` |

### Prototype component literals (tokens derived from them)
| Token | Value | Use |
|---|---|---|
| `color.badge.good.border` | `#C7EBD3` | Good badge and success alert border |
| `color.badge.maintenance.border` | `#F7DDA6` | Needs-maintenance badge and warning alert border |
| `color.badge.out.border` | `#F6C6C6` | Out-of-service badge and danger alert border |
| `color.badge.role.border` | `#D3DEE8` | Role badge and info alert border |
| `color.action.danger.hover` | `#991B1B` | Dangerous button hover |
| `color.toast.success` | `#115E3B` | Success toast background |
| `color.toast.error` | `#8E1B1B` | Error toast background |
| `color.login.brand.gradient` | `linear-gradient(150deg, #0F4736, #176B52 65%, #1E8164)` | Sign-in brand panel |
| `color.map.canvas` | `#EAF0F3` | Map canvas and location picker background |
| `color.photo.placeholder.gradient` | `linear-gradient(135deg, #DCE7E1, #B7D0C4)` | Photo placeholder and details photo gradient |

## Semantic colors

### Text
| Token | Alias |
|---|---|
| `color.text.primary` | `color.neutral.900` (`#0F1B2A`) |
| `color.text.secondary` | `color.neutral.800` (`#3C4757`) |
| `color.text.muted` | `color.neutral.700` (`#55606E`) |
| `color.text.disabled` | `color.neutral.500` |
| `color.text.inverse` | `color.neutral.0` |
| `color.text.link` | `color.primary.600` |
| `color.text.link.hover` | `color.primary.700` |
| `color.text.on-primary.panel` | `rgba(255,255,255,.82)` | Sign-in brand paragraph |
| `color.text.on-primary.points` | `rgba(255,255,255,.9)` | Sign-in brand list |
| `color.text.on-primary.foot` | `rgba(255,255,255,.65)` | Sign-in brand foot |

### Actions
| Token | Alias |
|---|---|
| `color.action.primary` | `color.primary.600` |
| `color.action.primary.hover` | `color.primary.700` |
| `color.action.primary.active` | `color.primary.800` |
| `color.action.primary.disabled` | `color.neutral.300` |
| `color.action.secondary` | `color.secondary.700` with `color.secondary.200` border on `color.surface.default` |
| `color.action.destructive` | `color.danger.700` |
| `color.action.destructive.hover` | `#991B1B` |
| `color.action.ghost` | `color.text.secondary`, hover `color.neutral.100` |

### Surfaces, borders, focus
| Token | Alias |
|---|---|
| `color.surface.default` | `color.neutral.0` (`#FFFFFF`) |
| `color.surface.subtle` | `color.neutral.50` (`#F7F9FB`) |
| `color.surface.muted` | `color.neutral.100` (`#F1F4F7`) |
| `color.surface.raised` | `color.neutral.0` |
| `color.surface.overlay` | `rgba(15,27,42,.45)` |
| `color.border.default` | `color.neutral.300` (`#D5DBE3`) |
| `color.border.strong` | `color.neutral.700` (`#55606E`) |
| `color.border.subtle` | `color.neutral.200` (`#E4E9EF`) |
| `color.focus.ring` | `color.secondary.600` (`#36566F`) |
| `color.focus.shadow` | `0 0 0 3px rgba(54,86,111,.18)` |

### Status and map
| Token | Alias |
|---|---|
| `color.status.good.bg` | `color.success.50` |
| `color.status.good.fg` | `color.success.700` |
| `color.status.good.border` | `#C7EBD3` |
| `color.status.maintenance.bg` | `color.warning.50` |
| `color.status.maintenance.fg` | `color.warning.700` |
| `color.status.maintenance.border` | `#F7DDA6` |
| `color.status.out.bg` | `color.danger.50` |
| `color.status.out.fg` | `color.danger.700` |
| `color.status.out.border` | `#F6C6C6` |
| `color.status.info.bg` | `color.secondary.50` |
| `color.status.info.fg` | `color.secondary.700` |
| `color.status.info.border` | `#D3DEE8` |
| `color.map.marker.good` | `color.success.700` |
| `color.map.marker.maintenance` | `color.warning.500` |
| `color.map.marker.out` | `color.danger.500` |
| `color.map.marker.glyph` | `color.neutral.0` |
| `color.map.marker.border` | `color.neutral.0` |
| `color.map.cluster.bg` | `color.primary.700` |
| `color.map.cluster.expanded.bg` | `color.secondary.700` |
| `color.map.cluster.fg` | `color.neutral.0` |
| `color.map.legend.bg` | `rgba(255,255,255,.94)` |
| `color.map.attrib.bg` | `rgba(255,255,255,.88)` |
| `color.map.selected.outline` | `color.secondary.600` |

### Charts
| Token | Alias |
|---|---|
| `color.chart.1` | `color.primary.600` | Category bar fill |
| `color.chart.2` | `color.secondary.600` |
| `color.chart.3` | `color.neutral.400` |
| `color.chart.4` | `color.success.700` |
| `color.chart.5` | `color.warning.500` |
| `color.chart.6` | `color.danger.500` |

## Typography tokens

- `font.arabic`: `'IBM Plex Sans Arabic', 'IBM Plex Sans', 'Segoe UI', Tahoma, sans-serif`
- `font.latin`: `'IBM Plex Sans', 'Segoe UI', Tahoma, sans-serif`
- `font.mono`: `'IBM Plex Mono', ui-monospace, 'SFMono-Regular', monospace`
- `font.weight.regular` 400, `.medium` 500, `.semibold` 600, `.bold` 700, `.extrabold` 800
- Body: 14px / 1.5; Arabic body uses `font.arabic`, English body uses `font.latin` via `html[lang="en"] body`; both keep the same fixed pixel scale ([DS-040](README.md#ds-040) supersedes [DS-011](README.md#ds-011)).
- Headings use line-height 1.35 for page `h1`, 1.1 for the 403 code, 1.25 for the KPI value, 1.2 for compact chip/avatar/nav metadata, 1.3 for the sign-in brand `h1`.

| Token | Size | Typical use |
|---|---|---|
| `text.2xs` | 10.5px | User chip role, map attribution |
| `text.xs` | 11px | Brand sublabel, nav label, counter, KPI note, picker hint, detail `dt` |
| `text.xs.plus` | 11.5px | Badges, help/error text, chip, legend, cell sub, sidebar footer |
| `text.sm` | 12px | Table header, range text, page buttons, `.num`, KPI label, avatar, user name, login foot, coord box, cluster count |
| `text.sm.plus` | 12.5px | Form label, alert, lang button, button-sm, pagination, detail list, field flash, back link |
| `text.md` | 13px | Body compact text, buttons, inputs, table cells, nav item, alerts body, page subtitle, card meta, quick card title |
| `text.md.plus` | 13.5px | Input value, nav item, login points, table cell |
| `text.base` | 14px | Base body, card head `h3`, empty strong, alert base |
| `text.lg` | 15px | Topbar brand |
| `text.xl` | 16px | Dialog title |
| `text.2xl` | 18px | Not-authorized title, sign-in brand mark |
| `text.3xl` | 22px | Page title, login card heading |
| `text.kpi` | 28px | KPI value |
| `text.display` | 32px | Sign-in brand headline |
| `text.code` | 52px | Not-authorized code |

No letter-spacing on Arabic. `.nav-label` uses `letter-spacing: .02em`.

## Spacing and layout tokens

- Spacing (4px base, [DS-012](README.md#ds-012)): `space.0` 0, `.1` 4px, `.2` 8px, `.3` 12px, `.4` 16px, `.5` 20px, `.6` 24px, `.8` 32px, `.10` 40px, `.12` 48px, `.16` 64px. Component tokens below carry the prototype's exact intermediate values (for example 10px, 14px, 18px).
- Layout: `layout.content.max` 1240px (`.main-inner`), `layout.sidebar.width` 228px, `layout.sidebar.width.collapsed` 64px, `layout.header.height` 56px, `layout.grid.gutter` 16px, `layout.touch.target.min` 44px, `layout.login.card.max` 400px, `layout.modal.max` 460px, `layout.toast.max` 380px, `layout.page.padding` 20px 24px 40px, `layout.page.padding.mobile` 14px 12px 32px.
- [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) layout additions ([DS-056](README.md#ds-056) to [DS-067](README.md#ds-067), approved 2026-12-27): `shell.nav.drawer.width` 280px (`max-width: min(280px, 84vw)`), `user.menu.width` 260px, `list.filter.popover.width` 360px, `list.filter.popover.max-height` `min(70vh, 560px)`, `bottom.sheet.max-height` 85vh, `map.panel.width` 360px, `map.drawer.width` 360px, `dashboard.chart.donut.size` 180px, `dashboard.chart.plot.max-height` 280px, `dashboard.chart.table.max-height` 220px, `assistant.list.width.collapsed` 44px, `assistant.thread.padding-inline` 24px, `assistant.rail.width` 44px. The previous `assistant.thread.max-width` 820px cap is removed by [DS-065](README.md#ds-065).
- Breakpoints (prototype desktop-first `max-width` queries, [DS-040](README.md#ds-040); shell, list panel, map, and assistant behavior adjusted by [DS-056](README.md#ds-056) to [DS-066](README.md#ds-066), approved 2026-12-27): `breakpoint.compact` 980px (desktop sidebar and assistant list rail are replaced by a topbar navigation drawer and assistant Sheet; login brand hidden; form, dashboard grids single column; KPI 2 columns; quick cards 1 column; map details switch to a Bottom Sheet; map canvas keeps the full content area); `breakpoint.mobile` 640px (main/topbar padding reduced, brand sublabel hidden, form grid 1 column, KPI 2 columns, list filter Popover switches to a full-width Bottom Sheet, `.hide-sm` hidden, stacked filter fields; map filter panel becomes a Bottom Sheet at ≤980px too).
- Focus: `focus.outline.width` 2px, `focus.outline.style` solid, `focus.outline.color` `color.focus.ring`, `focus.outline.offset` 2px, `focus.outline.radius` `radius.sm`; input focus uses `input.border.focus` plus `color.focus.shadow`.

## Shape, elevation and motion tokens

- Radius ([DS-009](README.md#ds-009), values [DS-040](README.md#ds-040)): `radius.sm` 4px, `radius.md` 6px, `radius.lg` 8px, `radius.full` 9999px. The prototype uses 4px (chips, page buttons, photo thumb, skeleton, picker hint), 6px (buttons, inputs, cards, alerts, quick cards, legends, toast, detail photo), 8px (cards, login card, map card, modal), and full (badges, dots, avatar, cluster).
- Border widths: `border.width.default` 1px; `border.width.emphasis` 2px; `border.width.photo.drop` 1.5px dashed; `border.width.marker` 2px; `border.width.cluster` 3px; `border.width.kpi.top` 3px; `border.width.selected` 3px; `border.width.focus` 2px.
- Shadows: `shadow.none` none (cards, tables); `shadow.md` `0 2px 8px -2px rgba(15,27,42,.12)` (login card, legend); `shadow.lg` `0 8px 24px -6px rgba(15,27,42,.18)` (modal, toast, list filter popover, user menu, compact navigation drawer, map filter panel, map details drawer, bottom sheets); `shadow.marker` `0 1px 4px rgba(15,27,42,.35)`; `shadow.cluster` `0 2px 8px rgba(15,27,42,.4)`; `shadow.legend.dot` `0 0 0 1px rgba(15,27,42,.25)`. No new shadow values are added by [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md).
- Z-index: `z.base` 0, `z.map.marker` 3, `z.map.attrib` 4, `z.map.overlay` 5 (inside the isolated map stacking context), `z.map.panel` 6 and `z.map.drawer` 7 (inside the same isolated map context, above map overlays), `z.sticky` 30 (topbar), `z.nav.backdrop` 35 and `z.nav.drawer` 40 (compact navigation drawer, above topbar so the drawer overlays the page without resizing it), `z.popover` 80 (list filter popover, user menu, date pickers, select menus), `z.overlay` 90 (modal and bottom-sheet backdrop), `z.toast` 120. Markers and legends that sit on the map use positions inside the map card's own context. The full-area map keeps its stacking context isolated below the topbar; desktop map filter panel and details drawer remain inside it, while compact/mobile map bottom sheets use the global `z.overlay` sheet layer.
- Motion ([DS-014](README.md#ds-014)): `duration.fast` 120ms, `.base` 180ms, `.slow` 240ms; `duration.skeleton` 1.2s; `ease.standard` `cubic-bezier(0.2, 0, 0, 1)`, `ease.entrance` `cubic-bezier(0.16, 1, 0.3, 1)`, `ease.exit` `cubic-bezier(0.4, 0, 1, 1)`. The prototype uses 120ms ease-out for button background/border, input border/shadow, marker and cluster transform, and 1.2s infinite shimmer for skeletons. `scroll-behavior: smooth` on `.main`; removed under reduced motion.
- Icons ([DS-005](README.md#ds-005)): `icon.size.sm` 16px, `icon.size.md` 18px, `icon.size.lg` 22px; `icon.stroke.width` 1.8.

## Component tokens

| Group | Tokens |
|---|---|
| Button | `button.height.md` 36px, `.sm` 30px; `button.padding.inline.md` 14px, `.sm` 10px; `button.gap` 7px; `button.font.md` 13px, `.sm` 12.5px; `button.radius` `radius.md`; `button.border` 1px `color.border.default`; primary bg `color.primary.600` / hover `color.primary.700` / fg `color.neutral.0`; secondary bg `color.surface.default` / border `color.secondary.200` / fg `color.secondary.700`; danger bg `color.danger.700` / hover `#991B1B` / fg `color.neutral.0`; ghost bg transparent / fg `color.text.secondary` / hover `color.neutral.100`; disabled opacity `.55` |
| Icon button | 34×34px, `radius.md`, transparent, `color.text.secondary`, hover bg `color.neutral.100`, color `color.text.primary`, border 1px transparent |
| Input | `input.height` 36px; padding 8px 10px; font 13.5px; `radius.md`; border 1px `color.border.default`; bg `color.surface.default`; focus border `color.secondary.600` plus `color.focus.shadow`; disabled/readonly bg `color.neutral.100`, color `color.text.muted`, border `color.neutral.200`; textarea min-height 82px; `input.icon.inset` 10px; `input.icon.padding` 34px |
| Field | gap 5px; margin-bottom 14px; label 12.5px/600 `color.text.secondary`; required `color.danger.700`; help 11.5px `color.text.muted`; error 11.5px `color.danger.700`; counter 11px `color.text.muted`, text-end; over-limit `color.danger.700` 600 |
| Table | font 13px; `table.row.height.compact` 32px minimum; th bg `color.neutral.50`, color `color.text.secondary`, 600 12px, padding 10px 12px, border-bottom `color.border.default`, nowrap; td padding 10px 12px, border-bottom `color.neutral.200`; last row no border; hover bg `color.neutral.50`; `.num` 12px `color.text.muted`, tabular-nums |
| Badge | padding 2px 8px; `radius.full`; 11.5px/600; line-height 1.7; border 1px; gap 5px; good bg `color.success.50` fg `color.success.700` border `#C7EBD3`; maintenance bg `color.warning.50` fg `color.warning.700` border `#F7DDA6`; out bg `color.danger.50` fg `color.danger.700` border `#F6C6C6`; neutral bg `color.neutral.100` fg `color.text.secondary` border `color.neutral.200`; role bg `color.secondary.50` fg `color.secondary.700` border `#D3DEE8`; roleAdmin bg `color.secondary.700` fg `color.neutral.0` border `color.secondary.700`; active = good; inactive bg `color.neutral.100` fg `color.text.muted` border `color.neutral.200`; `.dot` 7px circle |
| Alert | gap 10px; padding 10px 12px; `radius.md`; 12.5px; border 1px; line-height 1.6; danger bg `color.danger.50` border `#F6C6C6` fg `color.danger.700`; warning bg `color.warning.50` border `#F7DDA6` fg `color.warning.700`; info bg `color.secondary.50` border `#D3DEE8` fg `color.secondary.700`; success bg `color.success.50` border `#C7EBD3` fg `color.success.700`; leading icon margin-top 1px |
| Card | bg `color.surface.default`; border 1px `color.border.default`; `radius.lg`; `shadow.none`; `.card-pad` 16px; `.card-head` padding 14px 16px, border-bottom, gap 10px, h3 14px/600, meta 12px `color.text.muted`; `.page-head` gap 16px, margin-bottom 18px; h1 22px/700 line-height 1.35; sub 13px `color.text.muted`, margin-top 3px, max-width 720px; `.page-actions` gap 8px; `.back-link` gap 5px, 12.5px, `color.text.muted`, margin-bottom 6px, hover `color.primary.700` |
| Dialog | backdrop `rgba(15,27,42,.45)`, padding 16px, z 90; modal bg `color.surface.default`, `radius.lg`, `shadow.lg`, border 1px, width 100%, max-width 460px, max-height 90vh; head padding 16px 18px 10px, h3 16px/700; body padding 4px 18px 14px; foot padding 12px 18px, border-top, gap 8px, bg `color.neutral.50`, bottom radius 8px |
| Toast | fixed inset-inline-end 20px, bottom 20px; bg `color.neutral.900`; fg white; padding 10px 14px with 34px inline-end reserve for the close button; `radius.md`; 13px; `shadow.lg`; z 120; gap 8px; max-width 380px; success bg `#115E3B`; error bg `#8E1B1B`; close button 22px circle, 8px inline-end inset, vertically centered, bg transparent (hover/focus `rgba(255,255,255,.16)`), icon white at 72% opacity (hover/focus white), focus ring `rgba(255,255,255,.55)` |
| Pagination | padding 10px 14px; border-top `color.border.default`; gap 10px; flex-wrap; range 12px `color.text.muted`; `.pages` gap 4px; page button min-width 30px, height 30px, padding 0 7px, `radius.sm`, 12.5px, `color.text.secondary`, hover `color.neutral.100`; active bg/border `color.primary.600`, fg white, 600 |
| Filters | padding 12px 14px; gap 10px; border-bottom `color.border.default`; bg `color.surface.default`; field margin 0, min-width 140px, flex 1; search flex 2, min-width 210px; date min-width 132px, flex 0 1 150px; button height 36px; on list pages the compact toolbar and filter panel tokens in the "List toolbar and filter panel" row apply ([DS-058](README.md#ds-058), [DS-059](README.md#ds-059)); these field styles remain for the map filter panel and dashboard filter bar |
| Dashboard | quick-grid repeat(auto-fit, minmax(210px, 1fr)), gap 10px, margin-bottom 16px; quick-card gap 10px, padding 11px 12px, `radius.md`, hover border `color.primary.600` bg `color.primary.50`; quick-icon 34px `radius.md` bg `color.primary.50` fg `color.primary.700`; quick title 13px/600; quick subtitle 11.5px muted; KPI row 4 columns, gap 12px, margin-bottom 16px; KPI bg surface, border 1px, `radius.lg`, padding 14px 16px, border-top 3px `color.primary.600` (good `color.success.700`, maintenance `color.warning.500`, out `color.danger.500`); label 12px muted gap 6px; value 28px/700 line-height 1.25, margin-top 4px, tabular-nums; note 11px muted margin-top 2px; dash-grid `1.25fr 1fr`, gap 14px; category list max-height 260px; bar row padding 9px 16px, border-bottom `color.neutral.200`, grid `1fr auto`, gap `4px 12px`; bar name 13px/500; bar count 13px/700 tabular; bar track grid-column 1/-1, height 6px, bg `color.neutral.100`, full radius; bar fill `color.primary.600`; status row padding 11px 16px, border-bottom `color.neutral.200`; status-left gap 8px, 13px/500; status count 700 tabular; the [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) dashboard order, charts, exact tables, quick-access placement, and filter bar tokens are in the "Dashboard filters and charts" row ([DS-062](README.md#ds-062) to [DS-064](README.md#ds-064)) |
| Asset form | form-layout `1.25fr .85fr`, gap 14px; section-title 13px/600, margin-bottom 12px, gap 7px; photo-drop dashed 1.5px `color.neutral.300`, `radius.md`, padding 14px, bg `color.neutral.50`, hover border `color.primary.600` bg `color.primary.50`; photo-preview gap 10px, border 1px, `radius.md`, padding 8px, bg `color.neutral.50`; photo-thumb 52×52px, `radius.sm`, gradient `color.photo.placeholder.gradient`, fg `color.primary.700`; map-picker height 230px, bg `color.map.canvas`, border `color.border.default`, `radius.md`, cursor crosshair; picker-hint inset-inline-start 8px, top 8px, bg `rgba(255,255,255,.92)`, border 1px, `radius.sm`, 11px, padding 3px 7px, `color.text.secondary`, pointer-events none; pin-marker translate(-50%,-100%), `color.primary.700`; coord-grid 2 columns, gap 10px, margin-top 10px; coord-box bg `color.neutral.50`, border 1px, `radius.md`, padding 8px 10px, 12px muted, strong 13px `color.text.primary` tabular |
| Map | map-layout `1fr 320px`, gap 14px, min-height 560px; map-card relative, bg `color.map.canvas`, border 1px, `radius.lg`, overflow hidden, min-height 540px (400px at ≤980px); map-view absolute inset 0; map-overlay-top inset-inline 10px, top 10px, gap 8px, z 5 (inside map context), pointer-events none, wrap; legend gap 10px, bg `rgba(255,255,255,.94)`, border 1px, `radius.md`, padding 6px 10px, 11.5px, `shadow.md`, pointer-events auto, wrap; legend-item gap 5px, `color.text.secondary`; legend-dot 9px circle, border 1.5px white, `shadow.legend.dot`; map-attrib inset-inline-end 8px, bottom 6px, bg `rgba(255,255,255,.88)`, 10.5px muted, padding 2px 6px, `radius.sm`, z 4; map-details gap 10px; detail-photo height 140px, `radius.md`, gradient `color.photo.placeholder.gradient`, fg `color.primary.700`, border 1px; detail-list gap 8px, 12.5px; dt 11.5px muted; dd margin 0, 500; row flex space-between, gap 10px, border-bottom `color.neutral.200`, padding-bottom 7px; the [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) full-area map, filter panel, overlay controls, and details drawer/sheet layout tokens are in the "Map full-area, filter panel, and details drawer" row ([DS-060](README.md#ds-060), [DS-061](README.md#ds-061)) while the marker, legend, attribution, and details-content styles here are reused |
| Map markers and clusters | marker 28×28px, circle, border 2px white, `shadow.marker`, fg white, 11px/700, z 3, transition transform 120ms, hover scale 1.12; good bg `color.success.700`, maintenance bg `color.warning.500`, out bg `color.danger.500`; selected outline 3px `color.secondary.600`, offset 2px; cluster min-width 40px, height 40px, padding 0 6px, full radius, border 3px white, bg `color.primary.700`, fg white, 12px/800, z 5, `shadow.cluster`, hover scale 1.08, expanded bg `color.secondary.700`, focus outline 3px `color.secondary.600`, offset 3px |
| Auth | login-wrap `1fr 1fr`, bg `color.surface.subtle`; login-brand gradient `color.login.brand.gradient`, fg white, padding 48px, decorative circles 380px at `rgba(255,255,255,.08)` and 260px at `rgba(255,255,255,.06)`; brand-mark gap 12px, 18px/700; brand-logo 40px, `radius.md`, bg `rgba(255,255,255,.14)`, border 1px `rgba(255,255,255,.28)`; brand h1 32px/700, line-height 1.3, max-width 420px; brand p max-width 400px, margin-top 8px, `color.text.on-primary.panel`; login-points gap 10px, margin-top 24px, item gap 8px, 13px, `color.text.on-primary.points`; login-foot 12px `color.text.on-primary.foot`; login-panel padding 32px; login-card max-width 400px, padding 28px, `radius.lg`, border 1px, `shadow.md`; login-card h2 22px/700; sub 13px muted, margin 4px 0 20px; topline margin-bottom 18px |
| Shell | topbar height 56px, bg `color.surface.default`, border-bottom `color.border.default`, padding 0 16px, gap 12px, z 30; groups gap 8px; brand gap 10px, 15px/700; shell brand-logo 34px, bg `color.primary.50`, fg `color.primary.600`, border 1px `color.primary.100`, `radius.md`; brand small 11px/400 muted, line-height 1.2; sidebar width 228px, bg `color.surface.default`, border-inline-end 1px `color.border.default`, padding 12px, gap 2px; nav-label 11px muted, padding 8px 10px 4px, letter-spacing .02em; nav-item gap 10px, padding 9px 10px, `radius.md`, `color.text.secondary`, 500 13.5px, border 1px transparent, hover bg `color.neutral.100` fg `color.text.primary`, active bg `color.primary.50` fg `color.primary.700` border `color.primary.100` 600; main flex 1, padding 20px 24px 40px, scroll-behavior smooth; main-inner max-width 1240px; lang-btn inline-flex, gap 6px, height 34px, padding 0 10px, border 1px, `radius.md`, bg surface, 12.5px/500, hover bg `color.neutral.50`; user-chip gap 8px, padding 4px 8px 4px 4px, border 1px, full radius, bg surface; avatar 28px circle, bg `color.secondary.50`, fg `color.secondary.700`, 12px/700; u-name 12px/600 line-height 1.2; u-role 10.5px muted line-height 1.2; on shell navigation, topbar user menu, and the "My account" page the [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) "Shell navigation and account menu" row applies ([DS-056](README.md#ds-056), [DS-057](README.md#ds-057)) |
| States | skeleton gradient `90deg, n100 25%, n50 37%, n100 63%`, background-size 400% 100%, animation `sh 1.2s infinite`, `radius.sm`, height 12px; empty padding 36px 20px, center, muted; empty-icon 44px circle, bg `color.neutral.100`, fg `color.neutral.500`, margin 0 auto 10px; empty strong 14px `color.text.primary`, margin-bottom 3px; empty p 12.5px, max-width 340px; unauthorized min-height 420px, padding 32px; code 52px/700 `color.secondary.200`, line-height 1.1; h2 18px, margin-top 8px; p 13px muted, max-width 380px, margin 6px auto 16px |
| Assistant ([DS-046](README.md#ds-046) to [DS-054](README.md#ds-054), [DS-055](README.md#ds-055)) | Workspace: fills the remaining height of the shell main content below the page header (`flex: 1`) with min-height 480px (no fixed viewport height); when the remaining height is below 480px `<main>` scrolls, border 1px `color.border.default`, `radius.lg`, bg `color.surface.default`, overflow hidden; grid `assistant.list.width` 280px + `1fr`. List pane: bg `color.surface.default`, border-inline-end 1px `color.border.default`; list head padding 12px, border-bottom 1px `color.border.subtle`; list item gap 8px, padding 9px 10px, `radius.md`, border 1px transparent, title `text.md`/600 `color.text.primary` single-line ellipsis, meta `text.xs.plus` `color.text.muted`, hover bg `color.neutral.100`, active bg `color.primary.50` border `color.primary.100` title `color.primary.700`; overflow button 30px icon button. Thread: bg `color.surface.subtle`, padding 16px, gap 12px, content max-width 820px centered; thread header min-height 52px, padding 0 14px, border-bottom 1px `color.border.default`, bg `color.surface.default`, title `text.base`/600, meta `text.xs.plus` `color.text.muted`. Bubbles: max-width 88% desktop / 92% at ≤640px, padding 10px 12px, `radius.lg`, gap 8px; assistant bg `color.surface.default`, border 1px `color.border.default`, fg `color.text.primary`; user bg `color.primary.50`, border 1px `color.primary.100`, fg `color.text.primary`, aligned inline-end; role meta `text.xs.plus` `color.text.muted`; assistant avatar 26px circle bg `color.primary.50` fg `color.primary.700`. Confirmation card: bg `color.status.maintenance.bg`, border 1px `color.status.maintenance.border`, `radius.md`, padding 12px, gap 8px; heading `text.md`/600 `color.status.maintenance.fg`; body `text.sm.plus` `color.text.secondary`; actions gap 8px; status badge uses Badge good/maintenance/neutral/out tokens. Composer: bg `color.surface.default`, border-top 1px `color.border.default`, padding 10px 12px, gap 8px; textarea min-height 44px, max-height 160px, padding 9px 10px, `radius.md`, border 1px `color.border.default`, bg `color.surface.default`, font `text.md.plus` 13.5px, disabled bg `color.neutral.100`; send button 36px primary; hint `text.xs` `color.text.muted`. Memory dialog: max-width 520px; summary box bg `color.surface.subtle`, border 1px `color.border.subtle`, `radius.md`, padding 12px, max-height 260px, font `text.md` 13px, line-height 1.65; empty padding 20px `color.text.muted`. Streaming/typing: dots 6px circle `color.text.muted`, gap 4px; text cursor 2px × 1em `color.primary.600`; motion `duration.skeleton` pulse, static under reduced motion. Mobile list sheet: width 320px, max-width 88vw, bg `color.surface.default`, border-inline-end 1px `color.border.default`; the [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) "Assistant workspace enhancement" row replaces the 820px thread cap and adds the 44px collapse rail, rail reopen control, safe Markdown, and Copy action ([DS-065](README.md#ds-065) to [DS-067](README.md#ds-067)) |
| Shell navigation and account menu ([DS-056](README.md#ds-056), [DS-057](README.md#ds-057), approved) | Sidebar toggle: 30px icon button in sidebar header, `panel-left-close` when expanded / `panel-left-open` when collapsed, localized tooltip and `aria-label`; collapsed sidebar 64px shows centered icon-only items with active background/border and localized tooltip/`aria-label`; sidebar width transition `duration.slow` `ease.standard`; compact navigation drawer width `shell.nav.drawer.width` 280px, max-width `min(280px, 84vw)`, bg `color.surface.default`, border-inline-end 1px `color.border.default`, `shadow.lg`, z 40, header with brand/title and close icon button, backdrop `color.surface.overlay` z 35. Topbar user trigger: one 34px-high button at every width, padding 4px 8px 4px 4px, border 1px `color.border.default`, radius full, bg surface, avatar 28px circle as baseline, name/role stack hidden at ≤640px while the avatar and `chevron-down` (16px) stay visible, accessible name includes signed-in name, `aria-haspopup="menu"`, `aria-expanded`. User menu: width `user.menu.width` 260px, bg `color.surface.default`, border 1px `color.border.default`, radius `radius.lg`, `shadow.lg`, z 80, padding 6px, aligned to the inline-end edge under the trigger; identity block padding 10px, name `text.md`/600, username `text.sm` `color.text.muted`, role badge as Badge; separator 1px `color.border.subtle`; menu items height 36px, padding 0 10px, radius `radius.md`, gap 8px, `text.md` `color.text.secondary`, hover bg `color.neutral.100` fg `color.text.primary`. My account page reuses `.page-head` and `.card`; details use rows of `dt` 11.5px `color.text.muted` and `dd` 13px/500 `color.text.primary`, padding 10px 16px, border-bottom `color.neutral.200`, no inputs |
| List toolbar and filter panel ([DS-058](README.md#ds-058), [DS-059](README.md#ds-059), approved) | Toolbar: padding 10px 14px, gap 8px, flex wrap, align-center, bg `color.surface.default`, border-bottom 1px `color.border.default`, directly above the table; search field wrapper flex 1 1 220px, min-width 200px, height 36px with leading search icon; Filters button secondary height 36px, gap 6px, `filter` icon 16px + localized label + count badge; count badge min-width 20px, height 20px, padding 0 6px, radius full, `text.xs` 11px/700, bg `color.primary.600`, fg `color.neutral.0`, hidden when count is 0. Chips row: padding 8px 14px, gap 6px, flex wrap, align-center, border-bottom 1px `color.border.subtle`, hidden when no non-search filter is active; chip height 26px, padding 2px 4px 2px 8px, radius `radius.sm`, border 1px `color.border.default`, bg `color.neutral.50`, `text.xs.plus` 11.5px `color.text.secondary`, label 600, remove icon button 20px with `x` 14px and localized `aria-label`; clear-all text button height 26px, padding 0 6px, `text.sm` 12px/600, `color.primary.700`. Filter panel: desktop Popover width `list.filter.popover.width` 360px, max-height `list.filter.popover.max-height` `min(70vh, 560px)`, anchored under the Filters button aligned to the inline-end of the toolbar, bg `color.surface.default`, border 1px `color.border.default`, radius `radius.lg`, `shadow.lg`, z 80, flex column, overflow hidden; ≤640px full-width Bottom Sheet, max-height `bottom.sheet.max-height` 85vh, radius top `radius.lg`, z 90 with backdrop. Panel header padding 12px 14px, flex space-between align-center, border-bottom 1px `color.border.default`, title `text.base`/600, close icon button 30px; body padding 12px 14px, overflow-y auto, fields gap 12px, full-width stacked controls (date group two columns `1fr 1fr`, gap 8px); footer padding 10px 14px, border-top 1px `color.border.default`, bg `color.neutral.50`, flex justify-end, gap 8px, sticky at the bottom: Reset secondary + Apply primary (`check` optional) |
| Map full-area, filter panel, and details drawer ([DS-060](README.md#ds-060), [DS-061](README.md#ds-061), approved) | Map page fills the shell content area below the topbar beside the active sidebar: `<main>` on `/map` has no page padding and no scroll; map container relative `flex: 1`, min-height 0, overflow hidden, bg `color.map.canvas`. Overlay controls: absolute inset-inline 10px, top 10px, z 5 (inside map context), flex space-between align-start, gap 8px, pointer-events none, children pointer-events auto, wrap; start side holds Filters button (secondary 36px with `filter` icon + localized label + count badge when active), active-filter chips (reuse list chips, bg `rgba(255,255,255,.94)`, `shadow.md`), and optional count chip; end side holds the existing legend; attribution stays bottom-end. Desktop filter panel: absolute inset-block 0, inset-inline-start 0, width `map.panel.width` 360px, bg `color.surface.default`, border-inline-end 1px `color.border.default`, `shadow.lg`, z 6 inside map context, flex column; header 52px padding 0 14px, flex space-between align-center, border-bottom 1px `color.border.default`, title `text.base`/600, close icon button; body flex 1 overflow-y auto padding 14px, stacked filter fields gap 12px (search, category, status, registration From/To group 2 columns gap 8px); footer padding 10px 14px, border-top 1px `color.border.default`, bg `color.neutral.50`, flex justify-end gap 8px, Reset secondary + Apply primary. At ≤980px the filter panel is a full-width Bottom Sheet (max-height 85vh, radius top `radius.lg`, handle 36×4px `color.neutral.300` radius full centered margin 8px auto, backdrop `color.surface.overlay`, z 90). Desktop details drawer: absolute inset-block 0, inset-inline-end 0, width `map.drawer.width` 360px, bg `color.surface.default`, border-inline-start 1px `color.border.default`, `shadow.lg`, z 7 inside map context, flex column; header 52px padding 0 14px, flex space-between align-center, gap 8px, border-bottom 1px `color.border.default`, title `text.base`/600 single-line ellipsis, close icon button; body flex 1 overflow-y auto padding 14px, gap 12px reusing `.detail-photo`, `.detail-list`, Badge, and viewer read-only info alert; no footer actions (read-only). At ≤980px the details drawer becomes a full-width Bottom Sheet (same handle/backdrop/top radius, max-height 85vh, z 90) with the same content. Empty-filter state overlays the map as the existing centered empty state card with clear-filters action and no markers. `?asset=<id>` opens the same drawer/sheet; closing returns focus to the triggering marker or control |
| Dashboard filters and charts ([DS-062](README.md#ds-062) to [DS-064](README.md#ds-064), approved; [DS-033](README.md#ds-033) superseded) | Order: welcome header → dashboard filter bar card → KPI row → `.dash-grid` → quick-access section last. Filter bar card: bg `color.surface.default`, border 1px `color.border.default`, radius `radius.lg`, padding 12px 14px, gap 10px, flex wrap align-end, margin-bottom 16px; Category and Status selects min-width 160px, From/To DatePicker fields min-width 140px, Apply primary + Reset secondary height 36px; invalid From>To shows inline `color.danger.700` error under the date group (`role="alert"`) and keeps the previous valid results; ≤640px fields and buttons stack full width. `.dash-grid`: `1.25fr 1fr`, gap 14px, align-items start, margin-bottom 16px; one column at ≤980px. Status donut card: chart area centered, donut SVG 180px (`dashboard.chart.donut.size`), stroke width 22, status arcs `color.chart.4` Good, `color.chart.5` Needs maintenance, `color.chart.6` Out of service (zero count renders no arc), remaining ring `color.neutral.200`; center total `text.3xl` 22px/700 `color.text.primary` and label `text.xs` `color.text.muted`; below it the always-visible exact table with 3 rows, row height 32px, status cell has 8px colored glyph dot + localized status label, count `text.sm`/700 tabular aligned end. Category bar chart card: plot list max-height `dashboard.chart.plot.max-height` 280px, overflow-y auto; each row padding 7px 16px, grid `1fr auto`, gap `4px 12px`, name `text.md` 13px/500, count `text.sm` 12px/700 tabular; bar track grid-column 1/-1, height 6px, bg `color.neutral.100`, radius full; bar fill `color.chart.1` (`color.primary.600`), width proportional to largest count, zero count renders no fill; below the plot the always-visible exact table inside `.table-wrap` with max-height `dashboard.chart.table.max-height` 220px overflow-y auto, same labels/counts, `th` sticky top 0. Both tables use `table.data` with compact row height 32px. Quick-access section follows the dash grid: heading `text.md`/600 margin-bottom 8px, `.quick-grid` as baseline with margin-bottom 0 |
| Assistant workspace enhancement ([DS-065](README.md#ds-065) to [DS-067](README.md#ds-067), approved; [DS-048](README.md#ds-048) superseded) | Desktop workspace grid expanded `assistant.list.width` 280px + `1fr`; collapsed `assistant.list.width.collapsed` 44px + `1fr`; transition width `duration.slow`; at ≤980px single column and list in the existing Sheet (unchanged). List header: flex space-between align-center gap 8px, padding 10px 12px, border-bottom 1px `color.border.subtle`; collapse control 30px icon button with `panel-left-close` (`panel-left-open` on the collapsed rail), localized tooltip and `aria-label`. Collapsed rail: width `assistant.rail.width` 44px, bg `color.surface.default`, border-inline-end 1px `color.border.default`, flex column align-center, padding 8px 0, holds the reopen icon button. Thread body: padding-block 16px, padding-inline `assistant.thread.padding-inline` 24px (`12px` at ≤640px), gap 12px, no max-width or auto centering (the 820px cap is removed). Thread header and composer: header padding 0 14px; composer bg `color.surface.default`, border-top 1px `color.border.default`, padding 10px 24px (`10px 12px` at ≤640px), inner content full width; bubbles keep max-width 88% desktop / 92% ≤640px and padding 10px 12px. Safe Markdown inside assistant bubbles: headings remapped `h3` `text.lg` 15px/600, `h4` `text.base` 14px/600, `h5` `text.md` 13px/600, `h6` `text.sm.plus` 12.5px/600 `color.text.secondary`; block spacing 8px, first/last child margin 0; `p` inherits `text.md` 13px/1.65; `ul`/`ol` padding-inline-start 20px, gap 4px; `strong` 600; inline `code` font mono 12px, bg `color.neutral.100`, border 1px `color.neutral.200`, radius `radius.sm`, padding 1px 4px; code block `pre` bg `color.neutral.50`, border 1px `color.border.default`, radius `radius.md`, padding 10px 12px, font mono 12px, line-height 1.6, overflow-x auto, max-width 100%; table wrapped in `.md-table-wrap` overflow-x auto, max-width 100%, `table` border-collapse 12px, `th` bg `color.neutral.50` 600 text-start padding 6px 8px border-bottom 1px `color.border.default`, `td` padding 6px 8px border-bottom 1px `color.neutral.200`, tabular counts; links `color.text.link` underlined, safe http(s) only; raw HTML rendered as text. Reply footer: flex justify-end margin-top 8px; Copy button secondary `sm` 30px, icon `copy` 16px + localized label, after success icon `check` + localized "Copied" label for 2s with polite live announcement; failure shows inline `color.danger.700` text ("Copy failed") without success styling |
| Scrollbar | `scrollbar.size` 8px, `scrollbar.radius` `radius.full`, `scrollbar.track` `color.surface.subtle`, `scrollbar.thumb` `color.border.strong`, `scrollbar.thumb.hover` `color.neutral.700` — runtime supplement retained from [DS-025](README.md#ds-025) (not styled in the prototype CSS) |
| Focus | `focus.outline` `2px solid color.focus.ring`, offset 2px, radius 4px; input focus border `color.secondary.600` + `color.focus.shadow`, outline none |

## Demo-only elements (excluded under DS-040)

The prototype contains demo controls that are **not** product UI and are excluded from parity: `.role-switch` and its buttons, demo login buttons (admin/viewer) and demo error trigger, demo loading/error buttons, prefilled demo credentials, demo state controls, brand/shell/sidebar demo footers (`.login-foot` demo text, `.sidebar-footer`), `demo_note` alert, `display` demo toasts (including the GPS demo toast), and the demo map hint (`.map-attrib` shows real Leaflet attribution instead).
