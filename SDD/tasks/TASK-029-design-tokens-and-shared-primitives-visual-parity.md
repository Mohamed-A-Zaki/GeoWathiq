# TASK-029: Align design tokens and shared UI primitives with the approved prototype under DS-040

- **Status:** Blocked
- **Date:** 2026-12-18
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md)
- **Blocked by:** Q1 not approved: this task's Q1 is `Not decided yet` ([visual-parity answer](../open-questions/ANSWERS-2026-12-18-visual-parity.md)); clear when the technical owner records a written Q1 answer and [TASK-003](TASK-003-frontend-platform-foundation.md) is confirmed Done.
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [ARCH-020](../ARCHITECTURE.md#arch-020), [ARCH-024](../ARCHITECTURE.md#arch-024), [ARCH-025](../ARCHITECTURE.md#arch-025), [DS-001](../design-system/README.md#ds-001), [DS-002](../design-system/README.md#ds-002), [DS-003](../design-system/README.md#ds-003), [DS-004](../design-system/README.md#ds-004), [DS-005](../design-system/README.md#ds-005), [DS-007](../design-system/README.md#ds-007), [DS-008](../design-system/README.md#ds-008), [DS-009](../design-system/README.md#ds-009), [DS-010](../design-system/README.md#ds-010), [DS-012](../design-system/README.md#ds-012), [DS-013](../design-system/README.md#ds-013), [DS-014](../design-system/README.md#ds-014), [DS-015](../design-system/README.md#ds-015), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-019](../design-system/README.md#ds-019), [DS-024](../design-system/README.md#ds-024), [DS-037](../design-system/README.md#ds-037), [DS-038](../design-system/README.md#ds-038), [DS-039](../design-system/README.md#ds-039), [DS-040](../design-system/README.md#ds-040)
- **Touches:** frontend/src/styles/theme.css, frontend/src/shared/ui, frontend/src/shared/components
- **Thread:** None
- **Issue:** [#135](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/135)

## What

Align the runtime design tokens and shared UI primitives with the prototype-aligned design system under [DS-040](../design-system/README.md#ds-040) so every screen inherits the prototype's colors, fixed pixel type scale, spacing, radii, shadows, focus, motion, icons, and component styles.

**Out of scope:** Screen-specific layout and ordering changes ([TASK-030](TASK-030-app-shell-visual-parity.md) to [TASK-034](TASK-034-map-foundation-visual-parity.md)), feature-page business logic or product copy changes, and final cross-screen verification ([TASK-035](TASK-035-global-visual-check.md)).

## Why

[DS-040](../design-system/README.md#ds-040) makes the approved HTML prototype the binding visual reference for all eight screens excluding demo-only elements, and aligns design-system token and component values to it; `DS-011` is superseded by [DS-040](../design-system/README.md#ds-040). Without updating `theme.css` and shared primitives first, every screen task would duplicate or fight the old token values and prototype parity could not be verified consistently.

## How

1. Update `frontend/src/styles/theme.css` to the values in [tokens.md](../design-system/tokens.md) and [framework-mapping.md](../design-system/framework-mapping.md): prototype primitive steps (primary 50/100/600/700/800; secondary 50/200/600/700; neutral 0/50/100/200/300/400/500/700/800/900; success 50/700; warning 50/500/700; danger 50/500/700 plus badge borders, alert borders, toast success/error, action danger hover, map canvas, photo placeholder gradient), semantic tokens, fixed pixel type scale with 14px body base replacing the superseded 1.25 scale, radius 4/6/8/full, `shadow.md`/`shadow.lg`/marker/cluster values, `0 0 0 3px rgba(54,86,111,.18)` input focus shadow, `--spacing: 4px`, layout (1240/228/64/56/44/460/380, page padding 20px 24px 40px and 14px 12px 32px), breakpoints 980/640, z-index 30/90/120 and map internals 3/4/5, motion 120ms ease-out and 1.2s skeleton, and component token groups.
2. Update shared UI primitives under `frontend/src/shared/ui/` (buttons incl. 36px/30px sizes, icon buttons 34px with 44px invisible touch hit area, inputs/textarea/select, field/label/counter/help/error, alerts, badges with status borders and glyphs, cards, table, dialog shell max-width 460 with centered full-width mobile dialog and 16px gutters, toast non-blocking ≥5s, skeleton shimmer, pagination, select/dropdown) to the prototype-aligned specs in [components.md](../design-system/components.md) while preserving accessibility, keyboard, focus, and component APIs used by feature code.
3. Update shared components under `frontend/src/shared/components/` (page header/back link, status badge, empty/error/loading states, pagination controls, sortable header, language switch, shared filter controls baselines) to consume the new tokens and visual specs without changing their behavior or product copy.
4. Keep all demo-only prototype elements excluded (`role-switch`, demo login buttons/error trigger, demo loading/error controls, prefilled credentials, demo state controls, demo footers, `demo-note`, `display` demo toasts, demo map hint); do not implement them in primitives.
5. Add or update unit/component tests for the shared primitives and token-dependent classes, and run frontend typecheck, lint, format:check, tests, and build.

## Acceptance criteria

- **Given** the runtime `theme.css`, **When** inspected against [tokens.md](../design-system/tokens.md), **Then** all [DS-040](../design-system/README.md#ds-040) color, type, spacing, radius, shadow, focus, breakpoint, motion, z-index, layout, and component tokens exist with the approved prototype values and no old superseded type-scale values remain.
- **Given** the shared primitives, **When** rendered in Arabic RTL and English LTR, **Then** buttons, inputs, counters, badges, alerts, cards, table, dialog, toast, skeleton, pagination, and states match the prototype-aligned specs in [components.md](../design-system/components.md) excluding demo-only elements.
- **Given** a pointer-coarse touch device, **When** a visual control is smaller than 44px (for example a 34px icon button or 30px page button), **Then** its invisible hit area is at least 44×44px without changing its visual size.
- **Given** focus-visible on a shared control, **When** navigated by keyboard, **Then** the visible focus outline/border emphasis meets the [DS-040](../design-system/README.md#ds-040)/[DS-024](../design-system/README.md#ds-024) focus specification and is never removed.
- **Given** `prefers-reduced-motion: reduce`, **When** shared components render, **Then** skeleton shimmer, smooth scrolling, and transitions beyond 120ms are suppressed while state changes remain immediate.
- **Given** the shared primitive code, **When** typecheck, lint, format:check, tests, and build run, **Then** all pass.

## Blockers

- Q1 not approved: [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md) records the visual-parity route only; this task's Q1 awaits the technical owner's written answer.
- Dependency not Done: [TASK-003](TASK-003-frontend-platform-foundation.md).

## Open questions

- Should [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)? : recommended: option A (see Planning decisions)

## Planning decisions

**Q1:** Should [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None. [DS-040](../design-system/README.md#ds-040) and the aligned design-system files were recorded through the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).
