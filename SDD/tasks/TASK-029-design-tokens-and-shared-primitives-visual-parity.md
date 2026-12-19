# TASK-029: Align design tokens and shared UI primitives with the approved prototype under DS-040

- **Status:** Done
- **Date:** 2026-12-18
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-003](TASK-003-frontend-platform-foundation.md)
- **Blocked by:** None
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

None.

## Open questions

None

## Planning decisions

**Q1:** Should [TASK-029](TASK-029-design-tokens-and-shared-primitives-visual-parity.md) be executed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned in the approved visual-parity plan under [DS-040](../design-system/README.md#ds-040) | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner in writing on 2026-12-18 ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)).

## Spec changes

None. [DS-040](../design-system/README.md#ds-040) and the aligned design-system files were recorded through the 2026-12-18 visual-parity answer ([ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md)).

## Implementation record

- **Started:** 2026-12-18
- **Finished:** 2026-12-18
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/styles/theme.css | Updated | [DS-040](../design-system/README.md#ds-040) primitive, semantic, type, layout, shape, elevation, motion, icon, z-index, and component tokens with feature-style compatibility aliases (How step 1) |
| frontend/src/styles/globals.css | Updated | [DS-040](../design-system/README.md#ds-040) base body typography, unlayered `:focus-visible` ring, `.flip` RTL helper, skeleton `@keyframes sh`, coarse-pointer 44px hit area, smooth main scroll, reduced-motion guards (How steps 1 and 5) |
| frontend/src/styles/theme.test.ts | Updated | Token, globals, and no-superseded-type-scale assertions for [DS-040](../design-system/README.md#ds-040) (How step 5) |
| frontend/src/shared/ui/button.tsx | Updated | 36px/30px buttons, 34px icon button, 44px hit-area class, [DS-040](../design-system/README.md#ds-040) variants and disabled opacity (How step 2) |
| frontend/src/shared/ui/badge.tsx | Updated | [DS-040](../design-system/README.md#ds-040) badge sizing, border, radius, gap, and status variants (How step 2) |
| frontend/src/shared/ui/alert.tsx | Updated | [DS-040](../design-system/README.md#ds-040) alert spacing, radius, line height, and variant colors (How step 2) |
| frontend/src/shared/ui/card.tsx | Updated | [DS-040](../design-system/README.md#ds-040) surface, border, radius, borderless shadow, header divider, and padding (How step 2) |
| frontend/src/shared/ui/dialog.tsx | Updated | 460px max-width shell, overlay token, header/body/footer spacing, close hit area (How step 2) |
| frontend/src/shared/ui/alert-dialog.tsx | Updated | Matching 460px dialog shell, overlay, and footer surface (How step 2) |
| frontend/src/shared/ui/input.tsx | Updated | 36px input, 13.5px type, default border, focus border plus focus shadow, disabled/readonly/invalid states (How step 2) |
| frontend/src/shared/ui/textarea.tsx | Updated | [DS-040](../design-system/README.md#ds-040) textarea height, type, focus shadow, and states (How step 2) |
| frontend/src/shared/ui/select.tsx | Updated | [DS-040](../design-system/README.md#ds-040) trigger sizing, border, focus shadow, and dropdown panel tokens (How step 2) |
| frontend/src/shared/ui/label.tsx | Updated | Field label 12.5px/600 secondary color (How step 2) |
| frontend/src/shared/ui/field.tsx | Updated | 5px gap, 14px bottom margin, required mark, help/error text, optional counter with over-limit style (How step 2) |
| frontend/src/shared/ui/form.tsx | Updated | react-hook-form item, label, description, and message spacing/colors using [DS-040](../design-system/README.md#ds-040) tokens (How step 2) |
| frontend/src/shared/ui/table.tsx | Updated | 13px table, header surface/type/padding, hairline row borders, hover surface (How step 2) |
| frontend/src/shared/ui/pagination.tsx | Updated | [DS-040](../design-system/README.md#ds-040) page button sizing, padding, radius, and type (How step 2) |
| frontend/src/shared/ui/skeleton.tsx | Updated | 12px [DS-040](../design-system/README.md#ds-040) shimmer skeleton via shared `.skeleton-shimmer` class (How step 2) |
| frontend/src/shared/ui/sonner.tsx | Updated | Neutral-900 toast, success/error surfaces, padding, max-width, radius, shadow, z-index (How step 2) |
| frontend/src/shared/ui/tooltip.tsx | Updated | Tokenized surface, radius, type, and shadow (How step 2) |
| frontend/src/shared/ui/dropdown-menu.tsx | Updated | Tokenized panel radius, border, shadow, and item type (How step 2) |
| frontend/src/shared/ui/sheet.tsx | Updated | Tokenized surface, border, close hit area, title, and description (How step 2) |
| frontend/src/shared/ui/file-upload.tsx | Updated | [DS-040](../design-system/README.md#ds-040) photo dropzone and preview/thumb styling while preserving input label and behavior (How step 2) |
| frontend/src/shared/ui/primitives.test.tsx | Created | Component assertions for buttons, badges, alerts, inputs, fields, cards, table, skeleton, and dialog (How step 5) |
| frontend/src/shared/components/page-header.tsx | Updated | 22px/700 title, 13px subtitle, 16px gap/18px margin, back-link tokens (How step 3) |
| frontend/src/shared/components/StatusBadge.tsx | Updated | Variant border tokens alongside bg/fg and glyphs (How step 3) |
| frontend/src/shared/components/empty-state.tsx | Updated | [DS-040](../design-system/README.md#ds-040) padding, 44px icon circle, 12.5px message (How step 3) |
| frontend/src/shared/components/loading-state.tsx | Updated | Compact 32px skeleton rows (How step 3) |
| frontend/src/shared/components/list/PaginationControls.tsx | Updated | Bar variant padding, border, range type, and page button tokens (How step 3) |
| frontend/src/shared/components/list/SortableHeader.tsx | Updated | Inline-flex 600 header, primary hover, tokenized sort icons (How step 3) |
| frontend/src/shared/components/layout/LanguageSwitch.tsx | Updated | 34px language button with [DS-040](../design-system/README.md#ds-040) border, radius, type, and hover surface (How step 3) |
| frontend/src/shared/components/filters/asset-filter-bar.tsx | Updated | [DS-040](../design-system/README.md#ds-040) filter bar padding, labels, icon/input sizing, dates, and clear action tokens (How step 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the runtime `theme.css`, When inspected against `tokens.md`, Then all [DS-040](../design-system/README.md#ds-040) tokens exist with approved values and no old superseded type-scale values remain. | `theme.test.ts > design token mapping (DS-040)`; script check that every `--token:` in `tokens.md` is defined in `theme.css` returned no missing tokens. | Pass |
| 2 | Given the shared primitives, When rendered in Arabic RTL and English LTR, Then buttons, inputs, counters, badges, alerts, cards, table, dialog, toast, skeleton, pagination, and states match `components.md` excluding demo-only elements. | `primitives.test.tsx` (9 tests), `StatusBadge.test.tsx`, `states.test.tsx`, `page-header.test.tsx`, `PaginationControls.test.tsx`, `LanguageSwitch.test.tsx`, `file-upload.test.tsx`, `filters/asset-filter-bar.test.tsx`, `asset-filter-bar.test.tsx`; full `yarn test` suite. | Pass |
| 3 | Given a pointer-coarse touch device, When a visual control is smaller than 44px, Then its invisible hit area is at least 44x44px without changing visual size. | `primitives.test.tsx > renders primary and secondary buttons...`; `theme.test.ts` checks `@media (pointer: coarse)` and `.touch-hit-area::after` with `--layout-touch-target-min: 44px` in `globals.css`. | Pass |
| 4 | Given focus-visible on a shared control, When navigated by keyboard, Then the visible focus outline/border emphasis meets [DS-040](../design-system/README.md#ds-040)/[DS-024](../design-system/README.md#ds-024) and is never removed. | `theme.test.ts > applies Arabic and English typography, focus, reduced-motion, RTL, and touch base styles` (unlayered `:focus-visible` with 2px focus ring and offset); `primitives.test.tsx` input/textarea focus border and focus shadow classes. | Pass |
| 5 | Given `prefers-reduced-motion: reduce`, When shared components render, Then skeleton shimmer, smooth scrolling, and transitions beyond 120ms are suppressed while state changes remain immediate. | `theme.test.ts` checks the reduced-motion block in `globals.css`; skeleton uses `.skeleton-shimmer` and `@keyframes sh`. | Pass |
| 6 | Given the shared primitive code, When typecheck, lint, format:check, tests, and build run, Then all pass. | `yarn typecheck`, `yarn lint`, `yarn format:check`, `yarn test` (72 files, 571 tests), `yarn build`. | Pass |

Commands run from `frontend/`: `yarn typecheck` : passed; `yarn lint` : passed; `yarn format:check` : passed; `yarn test` : 72 files / 571 tests passed; `yarn build` : passed (Vite built successfully, existing chunk-size warning only).

### Deviations
- `frontend/src/styles/globals.css` was updated although it is not in the task `Touches` list, because the [DS-040](../design-system/README.md#ds-040) base rules (fixed 14px body typography, unlayered 2px `:focus-visible`, `.flip` RTL helper, `@keyframes sh`, coarse-pointer 44px hit area, smooth main scrolling, reduced-motion suppression) live in that file. `theme.test.ts` was updated and `primitives.test.tsx` added for How step 5.
- Legacy `frontend/src/shared/components/asset-filter-bar.tsx` kept its existing classes because its existing tests assert `ps-9`, `start-3`, `pe-1`, and `flex-wrap`; the [DS-040](../design-system/README.md#ds-040) filter baseline was applied to `frontend/src/shared/components/filters/asset-filter-bar.tsx`.

### Follow-ups
- Legacy `frontend/src/shared/components/asset-filter-bar.tsx` callers, if any remain after the screen parity tasks, should be migrated to the [DS-040](../design-system/README.md#ds-040) filter bar.
- [TASK-030](TASK-030-app-shell-visual-parity.md) and [TASK-034](TASK-034-map-foundation-visual-parity.md) now pass their execution gate and were moved to `Ready`; [TASK-031](TASK-031-signin-and-not-authorized-visual-parity.md), [TASK-032](TASK-032-accounts-visual-parity.md), [TASK-033](TASK-033-categories-visual-parity.md), and [TASK-035](TASK-035-global-visual-check.md) remain blocked on their remaining dependencies ([TASK-030](TASK-030-app-shell-visual-parity.md) and later parity tasks).
