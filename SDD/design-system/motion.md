# Motion

Motion confirms actions and directs attention; it never replaces feedback or delays work. All durations and easings are in [tokens.md](tokens.md) and were approved with the design system on 2026-12-16.

## Durations and easing

| Token | Value | Use |
|---|---|---|
| `duration.fast` | 120ms | Hover, focus, button press, checkbox |
| `duration.base` | 180ms | Dropdown, popover, tooltip, toast enter/exit |
| `duration.slow` | 240ms | Dialog and sheet enter/exit, sidebar collapse |
| `ease.standard` | `cubic-bezier(0.2, 0, 0, 1)` | Most state changes |
| `ease.entrance` | `cubic-bezier(0.16, 1, 0.3, 1)` | Dialog/sheet enter |
| `ease.exit` | `cubic-bezier(0.4, 0, 1, 1)` | Dialog/sheet exit |

## Interaction map

| Element | Enter | Exit | Notes |
|---|---|---|---|
| Button hover/focus | 120ms color/border | 120ms | No transform scale |
| Dropdown / select | 180ms fade + 4px slide from start edge | 120ms fade | Follows reading direction |
| Dialog / mobile sheet | 240ms fade + small translate | 180ms fade | Overlay 180ms |
| Toast | 180ms fade + 8px slide from bottom-end | 180ms fade | Auto-dismiss not shorter than 5s; pauses on hover/focus |
| Sidebar collapse | 240ms width | 240ms | Labels fade quickly |
| Skeletons | 1.5s subtle pulse loop | — | Disabled under reduced motion (static placeholder) |
| Map marker popup | 120ms fade | 120ms | No marker bounce |

## Reduced motion

Respect `prefers-reduced-motion: reduce`: remove slides, pulses, and transitions longer than 120ms; keep instant state changes and visible focus. Loading skeletons become static neutral blocks. No essential information is conveyed only by motion.

## Constraints

- Do not animate layout properties on large tables; animate opacity/transform only.
- Map interactions (pan/zoom, marker updates) stay immediate; no decorative map animation.
- Motion is identical in RTL and LTR except translated overlays use the inline start/end logical edge.
