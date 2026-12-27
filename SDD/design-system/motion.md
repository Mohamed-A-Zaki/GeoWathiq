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
| Sidebar collapse ([DS-056](README.md#ds-056)) | `duration.slow` 240ms width, `ease.standard` | 240ms | Labels fade quickly; active route, tooltips, and `aria-current` unaffected; instant under reduced motion |
| Assistant list collapse / rail ([DS-066](README.md#ds-066)) | `duration.slow` 240ms grid/list width, `ease.standard` | 240ms | Thread width follows; active conversation, history, draft, and open dialogs preserved; focus moves to reopen/collapse control; instant under reduced motion |
| Compact navigation drawer ([DS-056](README.md#ds-056)) | `duration.slow` 240ms slide from inline-start + 180ms overlay fade | `duration.base` 180ms slide/fade | Direction-aware inline-start edge; backdrop; closes on navigation/Escape/outside; focus returns to menu button; reduced motion = instant open/close |
| List filter Popover / user menu ([DS-058](README.md#ds-058), [DS-059](README.md#ds-059), [DS-057](README.md#ds-057)) | `duration.base` 180ms fade + 4px slide from anchor/start edge | 120ms fade | Follows reading direction; non-modal; Escape/outside closes; reduced motion = instant |
| List filter Bottom Sheet (≤640px) and map Bottom Sheets (≤980px) ([DS-059](README.md#ds-059), [DS-060](README.md#ds-060), [DS-061](README.md#ds-061)) | `duration.slow` 240ms slide up + 180ms overlay fade | `duration.base` 180ms slide down/fade | Drag/handle visual only; focus trapped; reduced motion = instant |
| Map filter panel and details drawer (desktop) ([DS-060](README.md#ds-060), [DS-061](README.md#ds-061)) | `duration.base` 180ms slide from inline-start (panel) / inline-end (drawer) + overlay none | 120ms–180ms slide out | Map keeps full width behind; reduced motion = instant |
| Dashboard charts and filters ([DS-062](README.md#ds-062) to [DS-064](README.md#ds-064)) | Chart bars/arcs render at final size on load/update; 120ms opacity/color transition only if needed; filter Apply shows existing loading skeleton | — | No animated chart drawing required; values update together; reduced motion removes any transition |
| Assistant Copy feedback ([DS-067](README.md#ds-067)) | Inline icon/label swap to `check` + "Copied" for ~2s; no slide/scale animation required | Reverts after ~2s | Announced via polite live region; failure message stays visible without claiming success; reduced motion unaffected |
| Skeletons | 1.2s infinite shimmer `linear-gradient(90deg, n100 25%, n50 37%, n100 63%)` with `background-size: 400% 100%` | — | Static under reduced motion |
| Map markers / clusters | 120ms ease-out transform on hover (`scale(1.12)` / `scale(1.08)`) | 120ms | No marker bounce |
| Main scroll | `scroll-behavior: smooth` on `.main` | — | Removed under reduced motion |
| Assistant streaming/typing dots and text cursor | Three 6px dots pulse with `duration.skeleton` 1.2s infinite; inline text cursor is static/reduced to a simple opacity pulse | Stop pulsing when the reply completes | Decorative only; under reduced motion dots are static and no cursor blink plays; never delays or replaces the final reply text ([DS-053](README.md#ds-053)) |

## Reduced motion

Respect `prefers-reduced-motion: reduce`: remove slides, pulses, transforms, smooth scrolling, and transitions longer than 120ms; keep instant state changes and visible focus. Loading skeletons become static neutral blocks. Sidebar and assistant list collapse/expand, navigation drawers, popovers, panels, drawers, and bottom sheets open and close instantly under reduced motion; chart updates and Copy feedback swap without transition. No essential information is conveyed only by motion.

## Constraints

- Do not animate layout properties on large tables; animate opacity/transform only. The only width/grid-template animations allowed are the desktop sidebar (228px ↔ 64px) and the desktop assistant list (280px ↔ 44px), both short `duration.slow` transitions that are instant under reduced motion and never used at ≤980px.
- Map interactions (pan/zoom, marker updates) stay immediate; no decorative map animation beyond the 120ms marker/cluster hover transform.
- Motion is identical in RTL and LTR except translated overlays use the inline start/end logical edge.
