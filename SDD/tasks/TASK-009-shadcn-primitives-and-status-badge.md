# TASK-009: The shared UI layer provides the approved shadcn primitives and status badge

- **Status:** Ready
- **Date:** 2026-12-11
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-008](TASK-008-design-tokens-theme-and-fonts.md)
- **Blocked by:** None
- **Sources:** [TDR-004](../tdrs/TDR-004-shadcn-ui.md), [DS-005](../design-system/README.md#ds-005), [DS-007](../design-system/README.md#ds-007), [DS-016](../design-system/README.md#ds-016), [DS-017](../design-system/README.md#ds-017), [ARCH-021](../ARCHITECTURE.md#arch-021), [ARCH-022](../ARCHITECTURE.md#arch-022)
- **Touches:** `frontend/components.json`, `frontend/src/shared/ui/`, `frontend/src/shared/components/`, `frontend/src/shared/lib/cn.ts`, `frontend/package.json`
- **Thread:** None
- **Issue:** [#13](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/13)

## What
The shared UI layer contains the design-system primitives and the status badge used by every feature.

**Out of scope:** composed feature blocks (asset filter bar, map panel) and page-level layouts (their feature tasks).

## Why
[TDR-004](../tdrs/TDR-004-shadcn-ui.md) chose shadcn/ui, [ARCH-021](../ARCHITECTURE.md#arch-021) places its copies in `shared/ui/`, and [ARCH-022](../ARCHITECTURE.md#arch-022) places composed blocks in `shared/components/`. The design system inventory ([DS-016](../design-system/README.md#ds-016)) and the status color decision ([DS-007](../design-system/README.md#ds-007)) define the components the screens need.

## How
1. Initialize shadcn/ui for Tailwind v4 with the project aliases (`@/shared/ui`, `@/shared/lib`) and write `frontend/components.json`.
2. Add the primitives from the inventory: Button, Input, Textarea, Label, Select, Form (react-hook-form + zod), Dialog, AlertDialog, Sheet, DropdownMenu, Table, Pagination, Badge, Card, Alert, Sonner/Toast, Skeleton, Tooltip, Separator, and Tabs only if a screen uses them.
3. Install `lucide-react`, `react-hook-form`, `zod`, `@hookform/resolvers`, `clsx`, `tailwind-merge`, and `class-variance-authority`; add `cn()` in `frontend/src/shared/lib/cn.ts`.
4. Add a shared `status-badge` in `frontend/src/shared/components/` with variants `good`, `maintenance`, `out`, and `info`, each rendering an icon plus status text and using only `color.status.*`/`badge.*` tokens; never color alone.
5. Confirm dialog, focus-visible, Escape, label, and tab order behavior against [DS-017](../design-system/README.md#ds-017); do not add dark-mode variants.

## Acceptance criteria
- **Given** the shared UI layer, **When** a feature imports a primitive, **Then** it comes from `@/shared/ui` and the feature does not redefine it.
- **Given** each asset status, **When** the status badge renders, **Then** it shows an icon and the localized status text with the matching semantic token, not color alone.
- **Given** a dialog, **When** it opens by keyboard and Escape is pressed, **Then** focus moves inside, Escape closes it, and focus returns to the trigger.
- **Given** the app, **When** `yarn typecheck` and `yarn lint` run, **Then** the added primitives pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered.

## Spec changes
None.
