# TDR-004: UI components from shadcn/ui

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-005](../prds/PRD-005-responsive-web-access.md)

## Context
The app needs accessible, themable components (forms, dialogs, tables, menus) that match a custom design identity and support RTL. The user chose shadcn/ui.

## Options offered and your choice
Provided by the user; no options were offered.

## Decision
The UI uses shadcn/ui components: accessible React components copied into the project (built on Radix UI primitives and styled with Tailwind), then themed with the project's tokens. Components are owned in the repository and customized as needed.

## Options considered
### Option A: shadcn/ui (chosen)
- Pros: accessible Radix primitives, full design control, Tailwind-native theming, components live in the repo (no library lock-in).
- Cons: components are copied in and must be maintained/updated by the team; not a single versioned dependency.
### Option B: MUI (Material UI)
- Pros: large component set, mature.
- Cons: strong Material styling that fights the custom government identity; heavier theming for RTL.
- Why not: less control over the specified visual language.
### Option C: Ant Design
- Pros: rich enterprise components.
- Cons: opinionated look, RTL support requires configuration, diverges from Tailwind approach.
- Why not: theming to the design identity is harder.

## Consequences
- Positive: accessible defaults with a bespoke look; consistent with Tailwind tokens.
- Negative / trade-offs we accept: the team owns maintenance of copied components.
- Follow-ups: component inventory and specs live in `SDD/design-system/components.md`.

## Verification
Key shadcn/ui components (form controls, dialog, table) render correctly in both RTL and LTR with token colors, and pass an accessibility smoke check (keyboard + labels).

## Revisit when
Maintaining copied components becomes costly, or a component family is missing and a library is clearly better.
