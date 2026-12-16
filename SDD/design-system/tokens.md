# Design Tokens

All values live here and are owned by the design system. Components reference tokens, never raw hex values or pixel numbers. Tokens exist in three tiers ([DS-015](README.md#ds-015) in the decision log): **primitive** → **semantic** → **component**. All values below are proposed pending visual and technical approval.

## Primitive colors

### Primary — Deep Saudi Green
| Token | Value |
|---|---|
| `color.primary.50` | `#EAF5F0` |
| `color.primary.100` | `#CFE9DE` |
| `color.primary.200` | `#A6D4C2` |
| `color.primary.300` | `#6FB89E` |
| `color.primary.400` | `#3E967A` |
| `color.primary.500` | `#237A5F` |
| `color.primary.600` | `#176B52` |
| `color.primary.700` | `#135A45` |
| `color.primary.800` | `#0F4736` |
| `color.primary.900` | `#0B3528` |

### Secondary — Slate Blue
| Token | Value |
|---|---|
| `color.secondary.50` | `#EDF1F5` |
| `color.secondary.100` | `#D6DFE8` |
| `color.secondary.200` | `#B0C0D0` |
| `color.secondary.300` | `#8399B0` |
| `color.secondary.400` | `#5A7390` |
| `color.secondary.500` | `#446079` |
| `color.secondary.600` | `#36566F` |
| `color.secondary.700` | `#2C475C` |
| `color.secondary.800` | `#233849` |
| `color.secondary.900` | `#1A2A37` |

### Neutral — cool slate
| Token | Value | Token | Value |
|---|---|---|---|
| `color.neutral.0` | `#FFFFFF` | `color.neutral.500` | `#8A93A0` |
| `color.neutral.50` | `#F7F9FB` | `color.neutral.600` | `#6E7A8A` |
| `color.neutral.100` | `#F1F4F7` | `color.neutral.700` | `#55606E` |
| `color.neutral.200` | `#E4E9EF` | `color.neutral.800` | `#3C4757` |
| `color.neutral.300` | `#D5DBE3` | `color.neutral.900` | `#0F1B2A` |
| `color.neutral.400` | `#A8B0BB` |  |  |

### Supporting families
| Token | Value | Token | Value |
|---|---|---|---|
| `color.success.50` | `#EAF7EF` | `color.warning.50` | `#FFF7E6` |
| `color.success.700` | `#15803D` | `color.warning.500` | `#D97706` |
| `color.danger.50` | `#FDECEC` | `color.warning.700` | `#B45309` |
| `color.danger.500` | `#DC2626` | `color.danger.700` | `#B91C1C` |

## Semantic colors

### Text
| Token | Alias |
|---|---|
| `color.text.primary` | `color.neutral.900` |
| `color.text.secondary` | `color.neutral.800` |
| `color.text.muted` | `color.neutral.700` |
| `color.text.disabled` | `color.neutral.500` |
| `color.text.inverse` | `color.neutral.0` |
| `color.text.link` | `color.primary.600` |
| `color.text.link.hover` | `color.primary.700` |

### Actions
| Token | Alias |
|---|---|
| `color.action.primary` | `color.primary.600` |
| `color.action.primary.hover` | `color.primary.700` |
| `color.action.primary.active` | `color.primary.800` |
| `color.action.primary.disabled` | `color.neutral.300` |
| `color.action.secondary` | `color.secondary.600` |
| `color.action.secondary.hover` | `color.secondary.700` |
| `color.action.destructive` | `color.danger.700` |
| `color.action.destructive.hover` | `color.danger.700` |

### Surfaces, borders, focus
| Token | Alias |
|---|---|
| `color.surface.default` | `color.neutral.0` |
| `color.surface.subtle` | `color.neutral.50` |
| `color.surface.muted` | `color.neutral.100` |
| `color.surface.raised` | `color.neutral.0` |
| `color.surface.overlay` | `rgba(15, 27, 42, 0.55)` |
| `color.border.default` | `color.neutral.300` |
| `color.border.strong` | `color.neutral.600` |
| `color.focus.ring` | `color.secondary.600` |
| `color.focus.offset` | `color.neutral.0` |

### Status and map
| Token | Alias |
|---|---|
| `color.status.good.bg` | `color.success.50` |
| `color.status.good.fg` | `color.success.700` |
| `color.status.maintenance.bg` | `color.warning.50` |
| `color.status.maintenance.fg` | `color.warning.700` |
| `color.status.out.bg` | `color.danger.50` |
| `color.status.out.fg` | `color.danger.700` |
| `color.status.info.bg` | `color.secondary.50` |
| `color.status.info.fg` | `color.secondary.600` |
| `color.map.marker.good` | `color.success.700` |
| `color.map.marker.maintenance` | `color.warning.700` |
| `color.map.marker.out` | `color.danger.700` |
| `color.map.marker.glyph` | `color.neutral.0` |

### Charts
| Token | Alias |
|---|---|
| `color.chart.1` | `color.primary.600` |
| `color.chart.2` | `color.secondary.600` |
| `color.chart.3` | `color.neutral.400` |
| `color.chart.4` | `color.success.700` |
| `color.chart.5` | `color.warning.700` |
| `color.chart.6` | `color.danger.700` |

## Typography tokens
- `font.latin`: `'IBM Plex Sans', system-ui, -apple-system, 'Segoe UI', sans-serif`
- `font.arabic`: `'IBM Plex Sans Arabic', 'IBM Plex Sans', system-ui, -apple-system, 'Segoe UI', sans-serif`
- `font.mono`: `'IBM Plex Mono', ui-monospace, 'SFMono-Regular', monospace`
- `font.weight.regular` 400, `.medium` 500, `.semibold` 600, `.bold` 700
- `tracking.normal` 0, `tracking.tight` -0.01em

| Token | Size | Latin line-height | Arabic line-height |
|---|---|---|---|
| `text.xs` | 12px | 16px | 20px |
| `text.sm` | 14px | 20px | 24px |
| `text.base` | 16px | 24px | 28px |
| `text.lg` | 18px | 28px | 30px |
| `text.xl` | 20px | 28px | 32px |
| `text.2xl` | 24px | 32px | 36px |
| `text.3xl` | 28px | 36px | 40px |
| `text.4xl` | 32px | 40px | 44px |

## Spacing and layout tokens
- Spacing: `space.0` 0, `.1` 4px, `.2` 8px, `.3` 12px, `.4` 16px, `.5` 20px, `.6` 24px, `.8` 32px, `.10` 40px, `.12` 48px, `.16` 64px, `.20` 80px.
- Layout: `layout.container.max` 1280px, `layout.content.max` 1120px, `layout.sidebar.width` 256px, `layout.sidebar.width.collapsed` 64px, `layout.header.height` 56px, `layout.grid.columns` 12, `layout.grid.gutter` 16px, `layout.touch.target.min` 44px.
- Breakpoints: `breakpoint.sm` 640px, `.md` 768px, `.lg` 1024px, `.xl` 1280px, `.2xl` 1536px.

## Shape, elevation and motion tokens
- Radius: `radius.none` 0, `.xs` 2px, `.sm` 4px, `.md` 6px, `.lg` 8px, `.full` 9999px.
- Border widths: `border.width.default` 1px, `border.width.emphasis` 2px.
- Shadows: `shadow.none` none, `shadow.sm` `0 1px 2px 0 rgba(15,27,42,0.06)`, `shadow.md` `0 2px 8px -2px rgba(15,27,42,0.12)`, `shadow.lg` `0 8px 24px -6px rgba(15,27,42,0.18)`.
- Z-index: `z.base` 0, `z.sticky` 10, `z.dropdown` 20, `z.overlay` 30, `z.modal` 40, `z.toast` 50.
- Motion: `duration.fast` 120ms, `.base` 180ms, `.slow` 240ms; `ease.standard` `cubic-bezier(0.2, 0, 0, 1)`, `ease.entrance` `cubic-bezier(0.16, 1, 0.3, 1)`, `ease.exit` `cubic-bezier(0.4, 0, 1, 1)`.
- Icons: `icon.size.sm` 16px, `.md` 20px, `.lg` 24px; `icon.stroke.width` 2.

## Component tokens
| Group | Tokens |
|---|---|
| Button | `button.primary.bg`, `.hover`, `.fg`; `button.secondary.bg`, `.fg`, `.border`; `button.destructive.bg`, `.fg`; `button.radius` (`radius.sm`); `button.height.sm` (32px), `.md` (40px); `button.icon.gap` (`space.2`) |
| Input | `input.bg`, `.fg`, `.border`, `.border.focus`, `.placeholder`, `.radius`, `.height.md` (40px) |
| Table | `table.row.height.compact` (32px), `table.header.bg`, `table.border` |
| Badge | `badge.bg.good`, `.fg.good`, `.bg.maintenance`, `.fg.maintenance`, `.bg.out`, `.fg.out`, `.radius` (`radius.full`) |
| Card | `card.bg`, `card.border`, `card.radius` (`radius.md`) |
| Dialog | `dialog.radius` (`radius.lg`), `dialog.shadow` (`shadow.lg`) |
| Focus | `focus.width` (`border.width.emphasis`), `focus.offset` (`space.1`) |
| Scrollbar | `scrollbar.size` 8px, `.radius` (`radius.full`), `.track` (`color.surface.subtle`), `.thumb` (`color.border.strong`), `.thumb.hover` (`color.neutral.700`) |
| Map | `map.marker.size` 28px, `map.marker.glyph.size` 14px, `map.z.container` isolated (`z.base`), `map.legend.bg` (`color.surface.raised`) |
| Dashboard | `dashboard.kpi.padding` (`space.3`), `dashboard.kpi.value.font` (`text.2xl`), `dashboard.breakdown.height` 360px |
