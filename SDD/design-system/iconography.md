# Iconography

## Library ([DS-005](README.md#ds-005))

Icons come from **Lucide** (`lucide-react`), 2px stroke (`icon.stroke.width`), round caps and joins. Do not mix icon libraries or hand-draw standard icons.

## Sizes

| Token | Size | Use |
|---|---|---|
| `icon.size.sm` | 16px | Inside badges, inputs, compact table actions |
| `icon.size.md` | 20px | Buttons, navigation items, page header |
| `icon.size.lg` | 24px | Empty states, dialog leading icon, mobile header |

Icons inherit `currentColor` so contrast follows the text token of their context.

## Required icon set

| Meaning | Lucide icon | Notes |
|---|---|---|
| Dashboard | `layout-dashboard` | Navigation |
| Assets / registry | `package` or `boxes` | Navigation and empty state |
| Map | `map` | Navigation |
| Categories | `tags` | Navigation |
| Accounts | `users` | Admin-only navigation |
| Sign-in / sign-out | `log-in`, `log-out` | Mirror in RTL |
| Language | `languages` | Language switch |
| Search | `search` | Direction-neutral |
| Filter | `sliders-horizontal` | Direction-neutral |
| Add / create | `plus` | Direction-neutral |
| Save | `check` | Leading icon on save buttons ([DS-027](README.md#ds-027)) |
| Delete / soft delete | `trash-2` | Leading icon on destructive confirm buttons |
| Back | `arrow-left` (mirrors) | Icon-only back control in shared page header; flips in RTL |
| Previous / next page | `chevron-right` / `chevron-left` | Flip logically with reading direction |
| Status Good | `circle-check` | Badge, legend, map marker glyph ([DS-007](README.md#ds-007)) |
| Status Needs maintenance | `wrench` | Badge, legend, map marker glyph |
| Status Out of service | `circle-x` | Badge, legend, map marker glyph |
| Location pin / GPS | `map-pin`, `locate-fixed` | Asset form location picker |
| Photo upload / remove | `image-plus`, `x` | Optional photo field |
| Nearby warning | `triangle-alert` | Non-blocking warning alert |
| Empty state | `inbox` | Lists and map with no matches |
| Error | `circle-alert` | Inline error alert and toast |
| Info | `info` | Informational alert |
| Password reset | `key-round` | Separate explicit reset action |
| Account status active/inactive | `circle-check`, `circle-minus` | Status badge with text |

## Map markers ([DS-032](README.md#ds-032))

Each map marker is a self-contained `divIcon` (no external marker image requests) using the marker token color, a white glyph from the table above, and a white 2px outline. Marker color is never the only cue: the glyph shape differs per status and a visible text legend explains all three. The selected marker enlarges slightly and receives a visible ring matching `color.focus.ring`.

## RTL mirroring

Mirror only directional icons (`arrow-left`, `chevron-*`, `log-in`/`log-out`, `undo`, `redo`, `list-ordered`). Do not mirror `search`, `filter`, `check`, `trash-2`, `plus`, `map-pin`, status glyphs, or brand marks. Mirroring uses `rtl:rotate-180` on the icon, never by swapping the semantic meaning.

## Accessibility

- Decorative icons beside a visible text label use `aria-hidden="true"`.
- Icon-only buttons (header menu, back, language switch, close dialog) require a localized `aria-label` and a tooltip.
- Status is always readable as text; glyph+color are reinforcement.
