# TDR-003: Styling with Tailwind CSS v4

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md)

## Context
The UI follows a defined government design identity (colors, Arabic/English typography, RTL). A styling approach is needed that keeps visual values centralized as design tokens and supports RTL. The user chose Tailwind CSS v4.

## Options offered and your choice
Provided by the user; no options were offered.

## Decision
Styling uses Tailwind CSS v4 with the design tokens defined in the project's design system as the source of truth. Utility classes compose the UI; shared values (colors, spacing, typography) come from tokens rather than ad-hoc values. Tailwind is the latest stable v4 at project start, pinned in the lockfile.

## Options considered
### Option A: Tailwind CSS v4 (chosen)
- Pros: utility-first speed, tokens map cleanly to the design system, strong RTL support through logical properties, small generated CSS.
- Cons: verbose class names in markup; requires discipline to avoid one-off values.
### Option B: CSS Modules
- Pros: scoped styles, plain CSS.
- Cons: more boilerplate for a token-driven, component-heavy UI.
- Why not: slower to build a consistent system than utility classes plus tokens.
### Option C: A component CSS framework (e.g. MUI styling)
- Pros: bundled theming.
- Cons: conflicts with shadcn/ui choice and less control over the custom design identity.
- Why not: overlaps and fights the chosen component approach.

## Consequences
- Positive: consistent visual language tied to design tokens; easy RTL adaptation.
- Negative / trade-offs we accept: markup carries many utility classes; token discipline is required.
- Follow-ups: token definitions live in `SDD/design-system/tokens.md`.

## Verification
The build compiles Tailwind v4 output, and RTL/LTR switching is verified against the token values from the design system.

## Revisit when
Utility-class overhead harms maintainability, or the design system needs styling features Tailwind cannot express cleanly.
