# Motion

Motion confirms actions and directs attention; it never replaces feedback or delays work. All durations and easings are in [tokens.md](tokens.md); prototype values are aligned under [DS-040](README.md#ds-040) ([DS-014](README.md#ds-014) stays Approved).

## Durations and easing

| Token | Value | Use |
|---|---|---|
| `duration.fast` | 120ms | Button background/border, input border/box-shadow, map marker/cluster transform — the prototype's interaction transition |
| `duration.base` | 180ms | Dropdown, popover, tooltip, toast enter/exit (component transitions not fixed by the prototype) |
| `duration.slow` | 240ms | Dialog/sheet enter/exit, sidebar collapse (component transitions not fixed by the prototype) |
| `duration.skeleton` | 1.2s | Skeleton shimmer loop (`sh 1.2s infinite`) |
| `ease.standard` | `ease-out` for the prototype's 120ms interaction transitions; `cubic-bezier(0.2, 0, 0, 1)` for other state changes |
| `ease.entrance` | `cubic-bezier(0.16, 1, 0.3, 1)` | Dialog/sheet enter |
| `ease.exit` | `cubic-bezier(0.4, 0, 1, 1)` | Dialog/sheet exit |

## Interaction map

| Element | Enter | Exit | Notes |
|---|---|---|---|
| Button hover/focus | 120ms ease-out background/border | 120ms | No transform scale; disabled opacity `.55` |
| Input/select/textarea focus | 120ms ease-out border-color/box-shadow | 120ms | Prototype: `transition: border-color .12s, box-shadow .12s` |
| Dropdown / select | 180ms fade + 4px slide from start edge | 120ms fade | Follows reading direction |
| Dialog / mobile sheet | 240ms fade + small translate | 180ms fade | Overlay 180ms |
| Toast | 180ms fade + 8px slide from bottom-end | 180ms fade | Auto-dismiss not shorter than 5s; prototype demo uses 2800ms and is excluded; pauses on hover/focus |
| Sidebar collapse | 240ms width | 240ms | Labels fade quickly |
| Skeletons | 1.2s infinite shimmer `linear-gradient(90deg, n100 25%, n50 37%, n100 63%)` with `background-size: 400% 100%` | — | Static under reduced motion |
| Map markers / clusters | 120ms ease-out transform on hover (`scale(1.12)` / `scale(1.08)`) | 120ms | No marker bounce |
| Main scroll | `scroll-behavior: smooth` on `.main` | — | Removed under reduced motion |
| Assistant streaming/typing dots and text cursor | Three 6px dots pulse with `duration.skeleton` 1.2s infinite; inline text cursor is static/reduced to a simple opacity pulse | Stop pulsing when the reply completes | Decorative only; under reduced motion dots are static and no cursor blink plays; never delays or replaces the final reply text ([DS-053](README.md#ds-053)) |

## Reduced motion

Respect `prefers-reduced-motion: reduce`: remove slides, pulses, transforms, smooth scrolling, and transitions longer than 120ms; keep instant state changes and visible focus. Loading skeletons become static neutral blocks. No essential information is conveyed only by motion.

## Constraints

- Do not animate layout properties on large tables; animate opacity/transform only.
- Map interactions (pan/zoom, marker updates) stay immediate; no decorative map animation beyond the 120ms marker/cluster hover transform.
- Motion is identical in RTL and LTR except translated overlays use the inline start/end logical edge.
