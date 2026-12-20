# TDR-003: Tailwind CSS v4 driven by design-system tokens

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md), [TDR-004](TDR-004-shadcn-ui.md)

## Context
The design system defines a precise bilingual visual language with semantic tokens, logical properties for RTL/LTR, compact density, and a small set of primitive and component values. The v1 prototype already implements Tailwind CSS v4 with CSS-first theme configuration.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Tailwind CSS v4 with semantic design tokens in `@theme` and logical utilities | ✅ | ✅ |
| B | Keep Tailwind but move to a JavaScript configuration |  | |
| C | Replace Tailwind with a CSS-in-JS library |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep Tailwind CSS v4 and the CSS-first `@theme` token mapping defined in the design system. Components use semantic/component token utilities and logical properties; raw color, spacing, radius, font, or shadow values are not hard-coded in components.

## Options considered
### Option A: Tailwind CSS v4 with semantic design tokens in `@theme` and logical utilities (recommended)
- Pros: Direct mapping of design tokens; native logical properties for Arabic RTL; reuses the v1 theme and shortens design implementation.
- Cons: Requires discipline to avoid arbitrary values.
### Option B: Keep Tailwind but move to a JavaScript configuration
- Pros: Familiar JavaScript config.
- Cons: Adds redundant configuration and diverges from the v1 setup without benefit.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Replace Tailwind with a CSS-in-JS library
- Pros: Scoped component styling.
- Cons: New dependency, theme duplication, and larger rewrite of healthy v1 UI code.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: token contract is enforceable and RTL works through logical utilities. Negative: design review must check arbitrary values in code review. Follow-ups: token mapping in `design-system/framework-mapping.md`.

## Verification
Frontend builds with Tailwind v4, theme variables match `design-system/tokens.md`, and no component introduces raw design values outside the theme.

## Revisit when
Revisit if Tailwind v4 has a blocking compatibility issue with a required browser or component library.

## v1 traceability
v1 TDR-003; Reuse and adjust tokens where v2 changes screens.
