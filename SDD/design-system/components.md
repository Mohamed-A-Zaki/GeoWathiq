# Components

Specifications for the components the product needs, built on **shadcn/ui**
([TDR-004](../tdrs/TDR-004-shadcn-ui.md)) and **Tailwind v4**
([TDR-003](../tdrs/TDR-003-tailwind-v4.md)). All values are tokens from
[tokens.md](tokens.md). Extend the library component; do not reinvent it.

Foundational for every screen: Button, Input, Select, Form field, Badge, Table,
Card, Dialog, Toast, Empty state. Feature screens below add their specifics.

---

## Button

- **Library:** shadcn `Button`.
- **Variants:** `primary` (default), `secondary` (outline), `ghost`, `destructive`.
- **Sizes:** `sm` (`button.height.sm`), `md` (`button.height.md`). No `lg` on desktop.
- **States:** default, hover (`* .hover`), active (`.active`), focus-visible
  (`color.focus.ring` + offset), disabled (`color.action.primary.disabled`),
  loading (spinner + label stays, width fixed).
- **Tokens:** `button.*`.
- **A11y:** real `<button>`; visible focus; `aria-disabled` while loading; label
  text in the active locale.
- **RTL:** leading icon sits on the start side automatically; no manual flip.
- **Do:** one primary button per view; give a save/submit button a leading
  `check` icon and a destructive confirm a leading `trash-2` icon, with the label
  always kept ([DS-027](README.md#ds-027), `button.icon.gap`). **Don't:** use a
  button for navigation — use a link; don't drop the label for an icon.

## Icon button

- **Library:** shadcn `Button` (`size="icon"`).
- **Variants:** ghost, secondary.
- **Sizes:** `sm`, `md`.
- **States:** same as Button.
- **Tokens:** `button.*`, `icon.size.md`.
- **A11y:** requires `aria-label`; tooltip optional but never the only label.
- **RTL:** direction-neutral icons (search, filter) do not flip.

## Input and Textarea

- **Library:** shadcn `Input`, `Textarea`.
- **States:** default, focus (`input.border.focus` + focus ring), error
  (`color.status.out.fg` border + message), disabled, read-only.
- **Tokens:** `input.*`.
- **A11y:** always paired with a `<label>`; placeholders are hints, not labels;
  errors use `aria-describedby` and `aria-invalid`.
- **RTL:** inputs inherit the page direction and must not force `dir="ltr"`
  (including email fields); text alignment follows `dir`; values follow the page
  direction ([DS-031](README.md#ds-031)).

## Form field

- **Library:** shadcn `Form` (`react-hook-form`) + `Label`.
- **Parts:** label (required marker), control, help text
  (`color.text.muted`), error text (`color.status.out.fg`).
- **States:** default, focused, invalid, disabled.
- **A11y:** label `for`/`id`; required and error announced; error text next to
  the field, not only at the top.
- **RTL:** label and help align to the start edge.

## Select and Combobox

- **Library:** shadcn `Select` (native-like); combobox pattern for searchable
  category selection if the list grows.
- **States:** default, open, focus, disabled, invalid.
- **Tokens:** `input.*`, `color.surface.raised`, `z.dropdown`, `shadow.md`.
- **A11y:** keyboard navigation, `aria-expanded`; selected value announced.
- **RTL:** dropdown aligns to the start edge; chevron flips.

## Checkbox and Switch

- **Library:** shadcn `Checkbox`, `Switch`.
- **Use:** Checkbox for multi-select filters; Switch only for immediate on/off
  settings (none required yet, keep for future).
- **A11y:** hit area ≥ `layout.touch.target.min` on touch; label clickable.
- **RTL:** control on the start side, label after it.

## Badge (status)

- **Library:** shadcn `Badge` with custom status variants.
- **Variants:** `good`, `maintenance`, `out`, `info`.
- **Tokens:** `badge.*`.
- **Content:** icon (`iconography.md`) + status text; never color alone.
- **A11y:** text conveys the status; color is redundant.
- **RTL:** radius unaffected; icon at the start.

## Table (data table)

- **Library:** shadcn `Table` (rows rendered by TanStack Table; recorded in the
  task plan as an implementation choice).
- **Density:** compact — rows `table.row.height.compact`; header
  `table.header.bg`; lines `table.border`.
- **Columns (assets):** asset number (mono), name, category, status badge,
  registration date, actions.
- **States:** default, hover row, selected row, empty (Empty state), loading
  (Skeleton), sorted/filtered indicator.
- **A11y:** real table semantics; sortable headers are buttons with
  `aria-sort`; status text included.
- **RTL:** logical column order follows `dir`; no cell forces a direction
  ([DS-031](README.md#ds-031)).
- **Do:** keep row actions in a trailing menu. **Don't:** hide status color and
  text behind hover only.

## Card / KPI tile

- **Library:** shadcn `Card`.
- **Parts:** title, value, optional delta/caption, optional icon.
- **Tokens:** `card.*`, `space.4` inner padding, `space.6` gap between cards.
- **Dashboard KPI (compact):** four tiles in one row use `dashboard.kpi.padding`
  and `dashboard.kpi.value.font`; they share a row height and never stretch to
  fill a taller neighbour ([DS-029](README.md#ds-029)).
- **States:** static; interactive cards get hover + focus like a link.
- **A11y:** the value and its label are one readable unit.
- **RTL:** icon on the start side; the value follows the page direction.

## Chart (dashboard)

- **Library:** shadcn/ui Charts (Recharts) wrapped by `ChartContainer`
  ([DS-022](README.md#ds-022)).
- **Use:** counts by status and by category on the dashboard
  ([PRD-029](../prds/PRD-029-dashboard-indicators.md),
  [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md),
  [PRD-031](../prds/PRD-031-dashboard-total-scope.md)).
- **Encoding:** one bar per category/status; the exact value is labelled or in
  the tooltip; zero values render a visible 0 label.
- **Tokens:** `color.chart.*`, `card.*`, axis/legend text `color.text.muted`,
  `font.size.sm`.
- **Many categories:** show the top N categories by count (`dashboard.category.topN`,
  default 8) and aggregate the rest into a single "Other" bar; the exact-count
  table still lists every category, including zeros
  ([DS-028](README.md#ds-028)).
- **Container:** the breakdown region is fixed height `dashboard.breakdown.height`
  with an internal scroll for the list/table, so the card and the page never grow
  with the category count. The table alternative is collapsible.
- **A11y:** every chart has a title and a table/list alternative with the same
  numbers; never rely on hue alone.
- **RTL:** bars grow from the inline-start; category labels and numbers follow
  `dir` ([DS-031](README.md#ds-031)).

## Dialog and confirm dialog

- **Library:** shadcn `Dialog`, `AlertDialog` for destructive confirms.
- **Sizes:** `md` default; `lg` for asset form if needed.
- **States:** open/closed, loading confirm, error inside (e.g. category in use).
- **Tokens:** `dialog.radius`, `dialog.shadow`, `color.surface.overlay`,
  `z.modal`.
- **A11y:** focus trap, Escape closes (except during destructive confirm),
  labelled title, focus returns to trigger.
- **RTL:** close button on the end side; slide-in from the start.
- **Destructive confirm:** the confirm button carries a leading `trash-2` icon
  with its label ([DS-027](README.md#ds-027)); Cancel stays text-only.
- **Do:** confirm every delete with the asset/category/account name shown.
  **Don't:** close a confirm automatically on backdrop click.

## Drawer / side panel

- **Library:** shadcn `Sheet`.
- **Use:** asset details from the map, mobile filters, mobile navigation.
- **Tokens:** `dialog.radius`, `dialog.shadow`, `z.overlay`.
- **A11y:** same focus rules as Dialog; starts from the start edge in RTL.
- **RTL:** enters from the inline-start side.

## Toast and Alert

- **Library:** shadcn Toast (`Sonner`) and inline `Alert`.
- **Variants:** success, warning, error, info (mapped to status tokens).
- **Use:** Toast for transient save/delete results; Alert for persistent
  in-page messages (e.g. nearby-asset warning, "not authorized").
- **Tokens:** `color.status.*`, `z.toast`.
- **A11y:** `role="status"` / `role="alert"`; dismissible; not the only error
  channel (field errors stay inline).
- **RTL:** action and close on the end side.

## App shell (header + sidebar)

- **Library:** shadcn `DropdownMenu` (account), custom nav with Tailwind.
- **Parts:** header (`layout.header.height`) with brand, language switch, account
  menu; sidebar (`layout.sidebar.width`) with role-filtered links.
- **Tokens:** `color.surface.default`, `color.border.default`, `z.sticky`.
- **Scroll:** the header and sidebar are fixed; only the main region scrolls,
  with the thin neutral `scrollbar.*` styling ([DS-025](README.md#ds-025)). The
  `<main>` element is the scroll container and remains the landmark. It is also
  the containing block and clipping boundary for its content, so the document
  never scrolls on shell routes ([DS-030](README.md#ds-030)).
- **A11y:** `nav` landmark; current page marked `aria-current`; skip link.
- **RTL:** sidebar on the inline-start edge; collapses to a drawer on mobile.
- **Do:** hide admin-only links for Viewers. **Don't:** rely on hidden links for
  security (server enforces — [PRD-007](../prds/PRD-007-unauthorized-access-handling.md)).

## Page header

- **Library:** composed layout using shadcn `Button` (icon) and Tailwind; one
  shared header per page.
- **Parts:** optional back button (icon-only, inline-start), title (`h1`),
  subtitle, and an optional primary action on the inline-end.
- **Back control:** `Button` `variant="ghost"` `size="icon-sm"` with a localized
  `aria-label`; the icon is the directional back arrow that mirrors in RTL
  ([iconography.md](iconography.md)). Shown only on detail/form pages that have a
  parent (e.g. asset create/edit); top-level list pages omit it
  ([DS-026](README.md#ds-026)).
- **Tokens:** `space.1`–`space.3` gaps, `icon.size.md`, `color.text.muted` for the
  subtitle, `button.icon.gap` for any icon-label pair.
- **A11y:** exactly one `h1` per page; the back control is a real button named in
  the active locale; only one primary action per view.
- **RTL:** back button on the inline-start, action on the inline-end; the arrow
  mirrors; no physical left/right.
- **Do:** keep back, title, and the page action on one row that wraps on mobile.
  **Don't:** put a back button on a top-level list page.

## Dashboard home

- **Library:** composed layout using the page header pattern, shadcn `Badge`
  and existing `Card`, plus the dashboard KPI tiles, [charts](README.md#ds-022),
  and breakdown cards.
- **Order:** page header → quick-access cards → KPI tiles → by-status and
  by-category cards ([DS-032](README.md#ds-032)).
- **Header:** one `h1` with the Dashboard title, a welcome line that includes the
  signed-in user's name, and the user's role as a `Badge` (`variant="secondary"`).
- **Quick-access cards:** a section with a heading and a responsive card-link
  grid for Assets, Map, Users, and Categories only; never a card for the current
  Dashboard page. Each card repeats the old home card-link pattern: icon in a
  muted square on the inline-start, localized section name, and a directional
  arrow on the inline-end that mirrors in RTL. Cards use the existing border,
  card background, muted surface, `radius.md`, hover tokens, and
  `layout.touch.target.min`.
- **Tokens:** reuse existing tokens only; no new colors, fonts, spacing values,
  or component tokens.
- **A11y:** the quick-access section is labelled by its heading; every card is a
  real link named by its section label; the decorative icon and arrow are
  `aria-hidden`; the role badge exposes the localized role text.
- **RTL:** use logical properties (`ms-auto`, `start`/`end`); the arrow mirrors;
  no physical left/right values.
- **Do:** keep the indicator loading, error/retry, empty, and zero-count states
  intact below the quick-access section. **Don't:** add a card for Dashboard
  itself or stretch the compact KPI tiles.

## Language switch

- **Library:** shadcn `DropdownMenu` or a two-item segmented control.
- **Values:** العربية (default) and English; persisted ([PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)).
- **A11y:** each option is a named control; current language marked.
- **RTL:** label uses the target language's own name.
- **Tokens:** `color.text.*`, `icon.size.sm`.

## Pagination

- **Library:** shadcn `Pagination`.
- **States:** first/last disabled; current page marked.
- **A11y:** `nav` with `aria-label`; page changes announce the new range.
- **RTL:** previous/next arrows mirror (`iconography.md`).

## Empty state and Skeleton

- **Empty state:** icon + one-line explanation + optional primary action
  (e.g. "No assets yet — add the first asset").
- **Skeleton:** `color.surface.muted`, no shimmer loop under reduced motion.
- **A11y:** empty state announced; skeleton marked `aria-hidden` with a polite
  "Loading" status.

## Photo upload and viewer

- **Library:** shadcn `Form` + a file input; `Dialog` for the full-size viewer.
- **Rules:** exactly one photo per asset, required ([PRD-020](../prds/PRD-020-asset-photo.md)); accept JPEG, PNG, or WebP up to 5 MiB; preview before save; replace is explicit. The previous file is removed on replace or asset delete ([ARCH-038](../ARCHITECTURE.md#arch-038), [DB-013](../DATABASE.md#db-013)).
- **States:** empty, selected, uploading, error (wrong type/too large), saved.
- **A11y:** upload button labelled; preview has alt text ("Asset photo");
  keyboard-operable.
- **RTL:** preview and controls mirror; image content does not flip.
- **Do:** show file-type and size limits before selection. **Don't:** auto-crop
  or rotate silently.

## Map, marker, popup, pin capture, nearby warning

- **Library:** Leaflet via `react-leaflet`
  ([TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md)); shadcn for surrounding
  controls.
- **Marker:** filled `color.map.marker.*` with a white glyph; legend maps colors
  to statuses.
- **Popup / panel:** read-only asset details (number, name, category, status,
  photo, registration date) for both roles ([PRD-025](../prds/PRD-025-map-asset-details.md)).
- **Pin capture:** click/drag a pin to set location; required before save
  ([PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-033](../prds/PRD-033-map-location-capture.md)).
- **Nearby warning:** inline `Alert` when the pin is within the 50 m threshold of
  another asset; **warn but allow saving** ([PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md)).
- **A11y:** map has a keyboard-focusable container and a text list alternative;
  markers reachable/announced; legend not color-only.
- **RTL:** map tiles do not mirror; controls and panels use logical positions.
- **Do:** show the status legend always. **Don't:** block saving on the nearby
  warning.

## Filter bar (shared by list and map)

- **Library:** shadcn `Input` + `Select` + `Button`.
- **Fields:** search (number/name/category), category, status ([PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-026](../prds/PRD-026-map-search-and-filtering.md)).
- **States:** default, active-filter chips, clear-all.
- **A11y:** each control labelled; applied filters announced.
- **RTL:** search icon on the start side; chips wrap to the next line.
