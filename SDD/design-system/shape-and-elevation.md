# Shape and elevation

Values live in [tokens.md](tokens.md). Radius is **sharp/minimal** (chosen):
restrained, institutional, modern.

## Radius

| Token | Value use |
|---|---|
| `radius.none` | Full-bleed map edges, table cell corners. |
| `radius.xs` | Tiny chips, focus accents. |
| `radius.sm` | Buttons, inputs, selects, checkboxes' container. |
| `radius.md` | Cards, KPI tiles, panels. |
| `radius.lg` | Dialogs, drawers, popovers, sheets. |
| `radius.full` | Status badges, avatars, pills. |

Keep radius low: do not round cards beyond `radius.md`, and never use
`radius.full` on large surfaces.

## Borders

- Default separators, card edges, table lines: `border.width.default` in
  `color.border.default`.
- Boundaries that must be perceivable as controls (input, focusable) use
  `color.border.strong` at `border.width.default`; focus uses
  `border.width.emphasis`.
- Prefer **borders over shadows** for separation (government minimal style).

## Elevation

| Token | When |
|---|---|
| `shadow.none` | Page surfaces, tables, forms — the default. |
| `shadow.sm` | Sticky header, subtle raised chip. |
| `shadow.md` | Dropdown/menu, popover. |
| `shadow.lg` | Modal dialog, drawer. |

Use elevation only to lift **transient** layers (menus, dialogs, toasts), not to
decorate static content.

## Z-index layers

`z.base` → `z.sticky` → `z.dropdown` → `z.overlay` → `z.modal` → `z.toast`.
Assign by role, never with magic numbers. Overlay scrim uses
`color.surface.overlay`.

## Do / Don't

- **Do** separate sections with a `color.border.default` line and spacing.
- **Do** use `shadow.lg` only for dialogs/drawers.
- **Don't** stack two shadow levels on one element.
- **Don't** use the map's full-bleed area with rounded corners.
