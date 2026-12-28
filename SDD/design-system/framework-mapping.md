# Framework Mapping

This file maps the tokens in [tokens.md](tokens.md) to the approved runtime stack: Tailwind CSS v4 ([TDR-003](../tdrs/TDR-003-tailwind-v4.md)) and shadcn/ui on Radix ([TDR-004](../tdrs/TDR-004-shadcn-ui.md)). **One runtime file** owns the mapping: `frontend/src/styles/theme.css` ([ARCH-020](../ARCHITECTURE.md#arch-020)). Values below reflect the prototype-aligned tokens under [DS-040](README.md#ds-040); the current `theme.css` does not yet match every value and is reconciled by the visual-parity tasks ([TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md), [TASK-030](../tasks/TASK-030-app-shell-visual-parity.md)).

## Tailwind v4 `@theme`

- Tokens are declared in `@theme static { ... }` using CSS custom properties; the generated utility names follow Tailwind v4 conventions (for example `--color-primary-600` → `bg-primary-600`, `text-primary-600`; `--spacing-4` → `p-4`; `--radius-sm` → `rounded-sm`; `--text-sm` + `--text-sm--line-height`).
- The naming mapping from [tokens.md](tokens.md) is mechanical:
  - `color.<family>.<step>` → `--color-<family>-<step>` (proto palette steps: primary 50/100/600/700/800; secondary 50/200/600/700; neutral 0/50/100/200/300/400/500/700/800/900; success 50/700; warning 50/500/700; danger 50/500/700, plus badge borders, toast success/error, action danger hover, map canvas, photo placeholder gradient)
  - `color.text.primary` → `--color-text-primary`
  - `color.surface.subtle` → `--color-surface-subtle`
  - `color.action.primary` → `--color-action-primary`
  - `color.status.good.bg` → `--color-status-good-bg`
  - `color.map.marker.good` → `--color-map-marker-good`
  - `space.<n>` → `--spacing-<n>` plus the base `--spacing: 4px`
  - `radius.sm` 4px, `.md` 6px, `.lg` 8px, `.full` 9999px → `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-full`
  - `text.<size>` with `--text-<size>--line-height` (fixed pixel scale, no Arabic multiplier; e.g. `text.md` 13px, `text.base` 14px, `text.xl` 16px, `text.3xl` 22px, `text.kpi` 28px, `text.display` 32px, `text.code` 52px)
  - `duration.*`, `ease.*`, `z.*` (`z.sticky` 30, `z.nav.backdrop` 35, `z.nav.drawer` 40, `z.popover` 80, `z.overlay` 90, `z.toast` 120, map internals 3/4/5/6/7), `shadow.*`, `layout.*` (`layout.content.max` 1240px, `layout.sidebar.width` 228px, `.collapsed` 64px, `layout.header.height` 56px, `.touch.target.min` 44px, `.page.padding` 20px 24px 40px, `.page.padding.mobile` 14px 12px 32px), `dashboard.*` (`kpi.padding` 14px 16px, `kpi.value` 28px, `breakdown.height` 260px), `map.*`, `scrollbar.*` map to `--<path-with-dashes>`. [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) additions ([DS-056](README.md#ds-056) to [DS-067](README.md#ds-067), approved 2026-12-27) map mechanically as well: `shell.nav.drawer.width` → `--shell-nav-drawer-width`, `user.menu.width` → `--user-menu-width`, `list.filter.popover.width` → `--list-filter-popover-width`, `list.filter.popover.max-height` → `--list-filter-popover-max-height`, `bottom.sheet.max-height` → `--bottom-sheet-max-height`, `map.panel.width` → `--map-panel-width`, `map.drawer.width` → `--map-drawer-width`, `dashboard.chart.donut.size` → `--dashboard-chart-donut-size`, `dashboard.chart.plot.max-height` → `--dashboard-chart-plot-max-height`, `dashboard.chart.table.max-height` → `--dashboard-chart-table-max-height`, and the assistant tokens below.
  - `assistant.*` component tokens ([tokens.md](tokens.md), [DS-046](README.md#ds-046) to [DS-054](README.md#ds-054), [DS-055](README.md#ds-055), [DS-065](README.md#ds-065) to [DS-067](README.md#ds-067)) map mechanically to `--assistant-*` (for example `assistant.list.width` → `--assistant-list-width`, `assistant.list.width.collapsed` → `--assistant-list-width-collapsed`, `assistant.rail.width` → `--assistant-rail-width`, `assistant.bubble.max-width` → `--assistant-bubble-max-width`, `assistant.thread.padding-inline` → `--assistant-thread-padding-inline`, `assistant.workspace.min-height` → `--assistant-workspace-min-height`) and are consumed by assistant feature components through shared primitives; their color values are `var(--color-...)` aliases of existing semantic tokens, never new palette values or raw hex. Under [DS-055](README.md#ds-055) there is no fixed viewport-height token for the workspace: it fills the remaining height of the shell main content with a flex layout and the 480px minimum-height token, and the shell main remains the only page scroll container when the remaining height is shorter than that minimum. Under [DS-065](README.md#ds-065) the former `assistant.thread.max-width` 820px token is removed from `theme.css` and components; the thread fills the available width with `assistant.thread.padding-inline` 24px (12px at ≤640px), and the collapsed list uses the 44px rail tokens instead.
- Semantic and component tokens reference primitives with `var(--color-...)`, so changing a primitive updates every consumer.
- Font families: `--font-ar` (`'IBM Plex Sans Arabic','IBM Plex Sans','Segoe UI',Tahoma,sans-serif`), `--font-en` (`'IBM Plex Sans','Segoe UI',Tahoma,sans-serif`), `--font-mono` mapped from `font.*` tokens; `html[lang="en"] body` switches to `--font-en`.
- Breakpoints: `--breakpoint-compact: 980px` and `--breakpoint-mobile: 640px` used with max-width queries to match the prototype's desktop-first behavior (or `max-compact:`/`max-mobile:` custom variants defined in `theme.css`).

## shadcn/ui variables

shadcn/ui components consume CSS variables; keep them as **aliases** of semantic tokens in `:root`:

| shadcn variable | Maps to semantic token |
|---|---|
| `--background` | `color.surface.subtle` |
| `--foreground` | `color.text.primary` |
| `--card`, `--popover` | `color.surface.raised` (`#FFFFFF`) |
| `--card-foreground`, `--popover-foreground` | `color.text.primary` |
| `--primary` | `color.action.primary` |
| `--primary-foreground` | `color.text.inverse` |
| `--secondary` | `color.secondary.50` |
| `--secondary-foreground` | `color.secondary.700` |
| `--muted` | `color.surface.muted` |
| `--muted-foreground` | `color.text.muted` |
| `--accent` | `color.primary.50` |
| `--accent-foreground` | `color.primary.800` |
| `--destructive` | `color.action.destructive` |
| `--destructive-foreground` | `color.text.inverse` |
| `--border` | `color.border.default` |
| `--input` | `color.border.default` (`#D5DBE3`) |
| `--ring` | `color.focus.ring` (`#36566F`) |
| `--radius` | `radius.md` (6px) |

Component-level classes in `shared/ui/` use the Tailwind semantic utilities (`bg-background`, `text-foreground`, `border-input`, `ring-ring`, `bg-destructive`, etc.) and never raw hex values. Prototype component classes (`.btn`, `.card`, `.modal`, `.table-wrap`, etc.) are implemented as shared primitives or component wrappers in `shared/ui/` with variants.

## Direction and RTL utilities

- Tailwind logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s`, `border-e`) are preferred over physical `ml/mr/pl/pr/left/right`.
- Directional icons use `rtl:rotate-180` utilities or the `.flip` class (`html[dir="rtl"] .flip { transform: scaleX(-1) }`).
- The language switch sets `dir` on `<html>`; no component sets its own `dir="ltr"` or `dir="auto"` ([DS-023](README.md#ds-023), [DS-031](README.md#ds-031)).

## Status and component classes

- Status badges use component tokens (`badge-bg-good`, `badge-fg-good`, `badge-border-good`, etc.) exposed through utility classes or small `cva` variants in `shared/ui/badge.tsx`.
- Map markers are styled with marker tokens (`color.map.marker.*`) and glyphs `✓`/`!`/`×`; CSS is scoped to the map container, which sets `isolation: isolate; z-index: 0`. Clusters use `color.map.cluster.*`.
- Map chrome (legend, attribution, overlay top) uses the `z.map.*` tokens inside the map card context; the desktop map filter panel (`z.map.panel` 6) and details drawer (`z.map.drawer` 7) also live inside that isolated map context so they never cover popovers, bottom sheets, modals, or toasts; compact/mobile sheets use the shared `z.overlay` 90 layer; the compact navigation drawer uses `z.nav.backdrop` 35 / `z.nav.drawer` 40; list filter Popovers, the user menu, date pickers, and select menus use `z.popover` 80; dialogs and toasts use `z.overlay` 90 and `z.toast` 120. The map route's `<main>` uses the scoped no-padding/no-scroll flex container class (`map.page` fills remaining height), while other routes keep the shared main padding and scroll; the assistant workspace keeps its scoped independent-scroll flex layout.
- Scrollbar styles apply only to the `<main>` scroll container (`scrollbar.size` 8px, full radius, `surface.subtle` track, `border.strong` thumb); internal list/thread/chart/panel scrolling uses thin overlay-friendly native scrolling within its container.
- [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) shared primitives (approved 2026-12-27) should be implemented once and reused: `AppShellNavigation` (collapsible desktop sidebar + compact drawer), `TopbarUserMenu` + `MyAccountPage`, `ListToolbar` + `ListFilterPanel` (Popover/BottomSheet variants), `FullAreaMap` + `MapFilterPanel` + `MapDetailsDrawer`/`BottomSheet`, `DashboardFilterBar` + `StatusDonutChart` + `CategoryBarChart` + `ExactDataTable`, and assistant `ChatListRail`/`MarkdownReply`/`CopyReplyButton`. No per-page fork of these patterns.

## Guardrails

- Adding a token requires a new DS decision and an entry in both [tokens.md](tokens.md) and `theme.css`. The [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md) tokens ([DS-056](README.md#ds-056) to [DS-067](README.md#ds-067)) were approved in writing by the business owner on 2026-12-27 ([approval record](../open-questions/APPROVALS-2026-12-27-ui-ux-enhancement.md)); no implementation work adds them to `theme.css` before a `Ready` task authorizes it. They reuse existing color, font, radius, and shadow variables.
- Do not create per-feature theme overrides; feature-specific visuals use shared components with variant props.
- Before implementation, the current `frontend/src/styles/theme.css` reflects older values (for example 16px base type scale superseded by [DS-040](README.md#ds-040)); the parity tasks reconcile it with the approved [DS-040](README.md#ds-040) tokens and add missing tokens (prototype radius scale, headers, dashboard/breakdown, map marker/cluster, scrollbar, and z-index tokens).
