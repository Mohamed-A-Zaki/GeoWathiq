# TDR-004: UI components from shadcn/ui with Radix primitives

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [TDR-003](TDR-003-tailwind-v4.md)

## Context
The design system specifies accessible inputs, dialogs, tables, dropdowns, badges, toasts, and a dashboard surface. The v1 frontend already uses shadcn/ui components built on Radix primitives and Tailwind.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep shadcn/ui components on Radix primitives, themed by semantic tokens | ✅ | ✅ |
| B | Replace with a full third-party component kit such as MUI |  | |
| C | Build all controls from scratch |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep shadcn/ui as the component library, with Radix primitives for accessibility behavior, themed through the semantic tokens and extended with feature-specific compositions. Shared primitives live in `frontend/src/shared/ui/` and composed shared components in `frontend/src/shared/components/`.

## Options considered
### Option A: Keep shadcn/ui components on Radix primitives, themed by semantic tokens (recommended)
- Pros: Accessible primitives, full token control, healthy v1 component base, no lock-in to a heavy kit.
- Cons: Components are owned in-repo and must be maintained.
### Option B: Replace with a full third-party component kit such as MUI
- Pros: Large ready component set.
- Cons: Conflicts with the established visual identity and tokens; rewrites healthy UI.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Build all controls from scratch
- Pros: No UI library dependency.
- Cons: High accessibility and behavior cost; duplicates working v1 components.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: reuse and accessibility consistency. Negative: component maintenance remains in the project. Follow-ups: shared primitives and design-system conformance tests.

## Verification
Required components exist in the shared library and pass keyboard, focus, RTL, and contrast checks from the design system.

## Revisit when
Revisit if shadcn/ui or Radix no longer supports a required browser or accessibility need.

## v1 traceability
v1 TDR-004; Reuse.
