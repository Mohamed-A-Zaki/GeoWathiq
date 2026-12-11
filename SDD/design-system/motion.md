# Motion

Values live in [tokens.md](tokens.md). Motion is **minimal** (default): it
confirms state changes, it does not entertain.

## Rules

- Animate only **opacity** and **small transforms** (fade, a slide within
  `space.1`–`space.2`). No
  bounce, parallax, or looping decoration.
- Use `motion.easing.standard` for state changes, `motion.easing.entrance` for
  elements appearing, `motion.easing.exit` for elements leaving.
- Durations: `motion.duration.fast` for hover/active/focus color changes,
  `motion.duration.base` for dropdown/menu/dialog/toast, `motion.duration.slow`
  only for large drawers.

## Interaction map

| Interaction | Animates |
|---|---|
| Hover / active / focus on controls | Color and border only, `motion.duration.fast`. |
| Dropdown, popover, menu | Opacity + `space.1` offset, `motion.duration.base`, `motion.easing.entrance`. |
| Dialog / drawer | Overlay fade + panel slide, `motion.duration.base`–`slow`. |
| Toast | Enter with entrance easing, exit with exit easing, `motion.duration.base`. |
| Table sort / filter / page change | No animation; update immediately (data density). |
| Map markers / popups | Opacity only where supported; no marker bounce. |

## Reduced motion

Honor `prefers-reduced-motion: reduce`:
- Remove transforms and set durations to effectively `0` (keep the final state).
- Overlay/dialog still appear instantly; no slide.
- Never gate content visibility on an animation completing.

## Do / Don't

- **Do** keep every transition ≤ `motion.duration.slow`.
- **Do** make the reduced-motion path the same logic, just instant.
- **Don't** animate layout, heights, or scroll position.
- **Don't** use motion to signal status; use text and color.
