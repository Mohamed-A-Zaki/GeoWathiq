---
name: "design-system-builder"
description: Create a project's design system as a `SDD/design-system/` folder of Markdown files (foundations, tokens, components, accessibility, RTL, framework mapping) from the style and colors the user provides and the UI library and styling decisions in the TDRs (and PRDs). Interviews the user with choose-an-option questions for gaps (recommended answer plus "Not decided yet"). Use after tdr-writer when the user wants a design system, design tokens, or UI style guidelines.
---

# Design System Builder

Turn the user's style direction and brand colors, plus the UI technology decisions already approved in the TDRs, into a complete, consistent design system: foundations (color, typography, spacing, shape, motion, icons), a single token reference, component specifications, accessibility and RTL rules, and the mapping of tokens onto the chosen UI library or styling tool. Everything is written as **Markdown files inside one `SDD/design-system/` folder**. The skill writes `.md` files only: it never creates CSS, JSON, theme config, component code, Figma files, or any other file type.

## Language

- Talk to the user in the language they write in (including dialects, e.g. Egyptian Arabic).
- Write all files in English unless the user asks otherwise.

## Scope

This skill decides the **visual language**: colors, typography, spacing, layout grid, shape (radius, borders), elevation, motion, iconography, token structure and naming, component appearance and states, accessibility and RTL rules for the UI. It does not choose the UI library, CSS approach, or framework (that is `tdr-writer`), product behavior (that is `prd-writer`), or folder structure of the code (that is `architecture-builder`). When a design decision needs a technology or product decision that does not exist yet, record it as **Blocked by TDR-0XX / PRD-0XX** instead of assuming it.

## Inputs

1. **The user's brief** (the primary input): the style direction (e.g. minimal, corporate, playful, dense admin) and the colors they need (brand colors as hex, or descriptions such as "deep blue and orange"), plus any reference sites, logo, or existing brand guide they give. Everything the user provides is a fact; do not re-ask it.
2. `SDD/tdrs/` is **required**. Read the README and every TDR. Only **Approved** TDRs are treated as facts: the UI framework and component library (e.g. Mantine, Ant Design, shadcn/ui), styling approach (e.g. Tailwind, CSS modules), icon library, fonts if chosen, dark mode, RTL/i18n, accessibility baseline, browser support. TDRs that are Not approved are open: do not assume their recommended option; mark every rule that depends on them as Blocked.
3. `SDD/prds/` is optional but valuable: it reveals the screens, user roles, languages (e.g. Arabic/RTL), accessibility needs, and the components the product actually needs. Read it if present.
4. `SDD/ARCHITECTURE.md`, if present: align token and file naming with its conventions.
5. Existing code or existing styles, if the project already has some: inspect the current theme, colors, and components before proposing anything. Adapt to what exists; never propose a design system that contradicts it without asking.
6. `SDD/product-design/` (if present): the independent Product Design package (impact analysis, visual-review submission, interactive prototype). Reuse its classification (Reuse / Adjust / Remove / New) and visual-review findings; Product Design runs after Business Analysis approval and engineering studies may run in parallel with its visual review.
7. An existing `SDD/design-system/` folder, if present: read it first and update it (see "Approving pending decisions later").

If `SDD/tdrs/` does not exist or has no Approved UI/styling TDR, stop and tell the user to run `tdr-writer` first (offer to list what is missing). If the user gave no colors and no style direction, ask for them in Phase 2 as choices.

If web search is available, look up the **current** theming and token API of the chosen UI library (theme object keys, CSS variable names, supported color formats, version) before writing the framework mapping. Do not map tokens from memory when names or versions may have changed.

## Workflow

Follow these phases in order. Never write files before the user confirms the decisions.

### Phase 1: Read and propose the design-system plan

1. Extract the brief (style, colors), the UI decisions from the TDRs, and the screens/components/languages from the PRDs.
2. Use `references/design-system-checklist.md` to find topics nobody decided yet.
3. Show a compact **plan**:
   - The design-system **files** that will be written (see the list in Phase 4) and which are skipped as not needed (e.g. no `rtl-and-i18n.md` if there is no RTL or multilingual need, no `motion.md` if deferred).
   - A proposed list of **design decisions** (DS-001...): number, slug, one-line summary, and the **source** of each: **Stated** (the user already gave it), **Derived** (follows from an Approved TDR/PRD), **Open** (needs a choice), **Default** (safe convention), or **Blocked** (waiting for a TDR/PRD decision, name it).
4. Group decisions by theme (color, typography, spacing/layout, shape/elevation, motion, icons, tokens, components, accessibility, RTL, dark mode). One decision per item; an item containing "and" is probably two decisions. Flag any conflict between the brief, the TDRs, the PRDs, or existing code as a question.

### Phase 2: Ask the questions as choices

Ask every open question as a **multiple-choice question** the user can answer with one tap or one letter. Ask only about gaps: never ask what the brief or a TDR already fixed.

For every question:

1. State the question in one short, concrete sentence.
2. Offer 2-3 mutually exclusive options with real trade-offs, tied to the brief, the Approved TDRs, and the product's users (not generic popularity). Put your **recommended option first**, marked "(Recommended)", with a short reason. Include the simplest credible option.
3. **Always add a last option: "Not decided yet"** (shown in the user's language when chatting, recorded as "Not decided yet" in the files). Each question therefore has at most 3 real options plus this one (4 in total).
4. The user can always type a different answer.

Delivery depends on available tools:
- **If an interactive choice tool exists** (e.g. `ask_user_input_v0` in Claude.ai, or any structured question/select tool), use it in rounds of up to 3 related questions, then wait for answers before the next round. Use multi-select only when several options can apply.
- **Otherwise**, print the questions in one message so the user can reply like "1A, 2B, 3C":

```
### Q1. <question>
- A) <recommended option> (Recommended): <short reason>
- B) <option>
- C) Not decided yet
```

Remember every question, its exact options (in order), which one was recommended, and which one the user picked: this goes into the decision log.

Typical questions: the role of each brand color (primary, secondary, accent) when unclear; neutral palette tint (pure gray, cool, warm); font families (including an Arabic-capable family if RTL/Arabic is required) and type scale ratio; base spacing unit; corner radius feel; density (compact for admin panels vs comfortable); dark mode (none, later, or now); elevation style (shadows vs borders); motion level; icon style if the icon library is not fixed; whether to extend or override the library's default theme. Safe trivial defaults go in a short "Assumed unless you object" list.

### Phase 3: Confirm and wait

Before asking for confirmation, **compute the palette and check it**:
- Generate a color scale for each brand color (e.g. 50-900) and a neutral scale, and define the semantic roles (primary, secondary, success, warning, danger, info, surface, text, border, focus).
- Calculate the **WCAG 2.x contrast ratio** for every text/background and UI/background pair you will recommend. Targets: normal text at least 4.5:1, large text and UI components/focus indicators at least 3:1. If a code-execution tool exists, calculate it with a scratch script that is **not saved into the project**; otherwise calculate carefully by hand and label the numbers "approximate". Never claim a pair passes without a calculated ratio.
- If a brand color the user gave fails as text or button background, keep the brand color as-is for brand use and propose a compliant shade for text/interactive use, as a question if the choice matters.

Then summarize in a compact list: each decision with the option chosen, the assumed defaults, **which decisions are Not decided yet** (will be written as Not approved), and which are Blocked. Show the proposed palette (names and hex), the type scale, and the key token names as they will appear (nothing is created in the project). Ask for one confirmation ("confirm" / "change something"). New questions raised by an answer are asked as choices again. Write nothing until the user confirms.

### Phase 4: Write the design-system folder

**Write only `.md` files inside `SDD/design-system/`, and nothing else.** Do not create CSS, JSON, JS/TS, theme config, Tailwind config, component code, images, Figma files, placeholder files (such as `.gitkeep`), or any other folder, do not install anything, and do not touch existing project files.

Create `SDD/design-system/` (inside the `SDD/` folder at the project root; create `SDD/` if it does not exist). If it already exists, read it first, continue numbering after the highest DS number, and never overwrite decided content; propose superseding instead.

Files (skip the ones marked conditional when not needed; list skipped files and why in the README):

| File | Content |
|---|---|
| `README.md` | Purpose and inputs (brief, TDRs, PRDs), design principles (3-5, from the style direction), how to use the system, index of files, **decision log**, **pending (Not approved / Blocked)** list. |
| `tokens.md` | The **single source of truth for every value**: naming convention, primitive tokens, semantic tokens, component tokens, light and dark (if decided) values. |
| `colors.md` | Palette roles, how to use each semantic color, state colors (hover, active, disabled, focus), data/status colors, contrast results table, do/don't. References tokens by name. |
| `typography.md` | Font families (with fallbacks, Arabic/Latin pairing if needed), type scale, weights, line heights, usage per role (heading, body, caption, code), do/don't. |
| `spacing-and-layout.md` | Spacing scale and base unit, grid/columns, breakpoints, container widths, page layout patterns, density rules. |
| `shape-and-elevation.md` | Radius scale, border widths and styles, shadow/elevation levels, z-index layers, when to use each. |
| `motion.md` (conditional) | Duration and easing tokens, which interactions animate, reduced-motion rule. |
| `iconography.md` (conditional) | Icon library (from TDR), sizes, stroke/fill style, color usage, mirroring rules for RTL. |
| `components.md` | Specifications of the components the product needs (see below). |
| `accessibility.md` | Contrast rules and results, focus style, target sizes, keyboard behavior, color-not-only rule, reduced motion, screen reader notes, baseline from the TDR. |
| `rtl-and-i18n.md` (conditional) | Logical properties rule (start/end instead of left/right), what mirrors and what does not, Arabic typography adjustments, number/date formatting notes, bidirectional text. |
| `framework-mapping.md` | How each token maps onto the UI library / styling tool chosen in the TDRs (theme keys, CSS variable names, config keys), the override strategy, and what is not supported. Written from current docs; no code files. |

Rules:
- **Values are defined once, in `tokens.md`.** Other files refer to tokens by name and never repeat a hex value, size, or duration. (A contrast table may quote the pair's token names and the computed ratio.)
- **Three token tiers:** primitive (raw values, e.g. `color.blue.600`), semantic (purpose, e.g. `color.action.primary`), component (e.g. `button.primary.bg`). Components use semantic or component tokens, never primitives directly.
- Token names are lowercase, dot-separated, stable, and named by **purpose, not appearance** at the semantic tier. Follow `SDD/ARCHITECTURE.md` naming if present.
- **Derive, don't invent:** every color, font, and component traces to the user's brief, an Approved TDR/PRD, a user choice, or a confirmed default. `components.md` covers only components the PRDs/TDRs require, plus the foundational ones any such screen needs (button, input, form field, link, feedback message); it does not list every component of the library.
- **Use the chosen library's components:** each component spec names the library component it customizes (from the TDR) and says which states, variants, and sizes are allowed, and which tokens drive them. Do not redesign what the library already provides unless the brief requires it, and then say so.
- Every component spec includes: purpose, library component, variants, sizes, states (default, hover, active, focus, disabled, loading, error where relevant), tokens used, accessibility notes, RTL notes, and one do and one don't.
- Decisions that are Not approved or Blocked appear in place as "Not decided yet" or "Blocked by ..." with no invented values.
- Numbers are permanent. Never renumber or reuse a DS number. Tag decisions as `[DS-001]` where they apply.

**Decision log (in `README.md`).** One row per DS decision:

````markdown
| ID | Decision (one line) | Source | Status | Options offered (⭐ recommended, ✅ chosen) | Related | Date |
|---|---|---|---|---|---|---|
| DS-001 | Primary color is #1E40AF | Stated | Approved | Provided by the user | TDR-004 | YYYY-MM-DD |
| DS-002 | Corner radius is medium | Open | Approved | A ⭐✅ Medium; B Sharp; C Pill; D Not decided yet | TDR-004 | YYYY-MM-DD |
````

Fill it by source:
- **Open (asked as a question):** the exact options offered, in order, with the recommended and the chosen one marked. Status Approved.
- **Stated (given in the brief):** "Provided by the user; no options were offered". Status Approved.
- **Derived (from a TDR/PRD):** "Derived from TDR-0XX / PRD-0XX; no options were offered". Status Approved.
- **Default (confirmed in the summary):** "Assumed default, confirmed by the user". Status Approved.
- **Not decided yet:** all options listed, "Not decided yet" as the choice. Status **Not approved**, with the recommended option named; the affected token values stay "Not decided yet. Recommended: <option>".
- **Blocked:** Status Not approved, "Blocked by TDR-0XX (Not approved) / PRD-0XX".
- **Superseded / Rejected:** keep the row, set Status to `Superseded by DS-0XX` or `Rejected`.

Never invent a choice, a recommendation, or a value the user did not give.

### Phase 5: Self-check before presenting

Verify the folder against `references/quality-checklist.md` and fix problems silently. Then give the user a short summary: the files written, the palette (names and hex), the type scale, the number of tokens per tier, the contrast results (any failures and what was done), how many decisions are Approved vs Not approved vs Blocked, and the pending list.

Run the checker when it is available (`spec-driven-development/scripts/sdd_check.py`, installed next to this skill): from the project root run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py linkify`, then `check`. Fix every reported error in the files you wrote before presenting; clickable references and the rules are verified by `check`, not by eye. See `references/linking.md`. If the script is not available, verify links and rules manually against the quality checklist.

## Feature scope

For a big project this skill runs once per feature, not once for the whole project. When it is invoked for a feature (FEAT-NNN), or the project has features:

1. Read the feature file and the PRDs whose `Feature:` is that feature, plus the project-wide PRDs (`Feature: None (project-wide)`). Do not read other features' PRDs unless a feature dependency requires it.
2. Reuse what is already Approved in this output and ask only about decisions the feature needs that do not exist yet. Add only the tokens and components the feature needs and that are not already in the system; reuse existing ones. If the feature needs nothing new, say so in one line and write nothing.
3. New records continue the numbering and list the feature's PRDs in **Related**; that is how the checker ties a record to its feature.
4. A new decision that changes or conflicts with an existing one is recorded as a new decision that supersedes the old one (never edit history); flag the other features that reference the old one.
5. Stay inside this output; a decision that belongs to another output goes to its own skill.

## Pausing mid-step

The user may need to stop before the step is finished (a new session, a break, limited context). Nothing is written until the confirmation, so unsaved answers would be lost. Mention once, at the start of Phase 2, that they can say "stop and save" at any time.

When the user wants to stop before the confirmation:

1. Ask one choice question: A) Save what we decided so far, then stop (Recommended); B) Stop without saving (the interview for this step restarts next time); C) Keep going; D) Not decided yet (treated as C).
2. If A: show the Phase 3 confirmation summary for the items decided so far and list every item not asked yet as pending. After the user confirms, write the files (Phase 4): decided items exactly as usual; every item not asked yet becomes a decision-log row with Status **Not approved** and the options cell "Not asked yet. Prepared options: A ⭐ ...; B ...; C Not decided yet"; it also appears in the pending section with its question and the recommended option. No content section is written for it.
3. Assumed defaults the user has not confirmed are never written as decisions. List them in the README's pending list under "Unconfirmed defaults".
4. Tell the user exactly what was saved and what was not, and that the next session continues from the pending list through "Approving pending decisions later".

## Approving pending decisions later

When the user comes back to a `SDD/design-system/` folder with Not approved decisions, changes the brand colors, or asks to approve a specific one:

1. Read the folder (README and the affected files).
2. Re-check the TDRs: a Blocked decision may now be unblocked, and a library change affects `framework-mapping.md`. Re-ask the saved question as a choice (same options, recommendation first, plus "Not decided yet"), unless the user already states their choice.
3. Update only what the decision affects: the values in `tokens.md`, the usage in the foundation and component files, the framework mapping, the decision-log row (choice, Status Approved, date), and the pending list. Recompute affected contrast ratios.
4. If the change affects other decisions or existing code, say which ones and propose changes; do not edit them silently.

## Writing principles

- **Brief first:** the user's style and colors are the starting point; the TDRs constrain how they are expressed.
- **Tokens are the contract:** if a value is not a token, it is not part of the system.
- **Semantic over literal:** name by role (`color.text.muted`), not by look (`color.gray.500`), at the semantic tier.
- **Accessible by construction:** every recommended color pair has a calculated contrast ratio; focus is always visible; color is never the only signal.
- **RTL-ready by default** when the PRDs/TDRs include Arabic or RTL: logical properties, mirrored layout rules, Arabic-capable fonts.
- **Library-aware:** extend the chosen library's theme mechanism instead of fighting it; deviations need their own decision and reason.
- **Small first:** the fewest tokens and components that cover the product, with a rule for how to add new ones.
- **Honest trade-offs:** note what each choice costs (e.g. density vs touch targets, brand color vs contrast).
- **Faithful record:** the decision log shows exactly what was offered and chosen; never edit it to look tidier.
- **Skimmable:** tables for tokens, states, and specs; short prose only where a table does not fit.

## Changing decisions later

Do not edit history. Add a new DS decision (next number), set the old one's decision-log row to `Superseded by DS-0XX`, update `tokens.md` and the affected files, and note in the new decision what existing UI must change (which tokens or components, in which order). Do not touch project files.

After any change, keep the project in sync: run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py impact <old ID>` to list every record that references the old decision, show that list to the user, and either update the dependents through their own skills or record them as pending. Never leave stale references silently. When this skill runs under the `spec-driven-development` skill, the change flow there performs the downstream updates.

## Stage approval rules (v2 process, owner directions D-05 / N-03)

- The written-answer gate applies to each decision, but **major stages are approved once per deliverable**, not per question, per record, or per routine action. Record the owner's written answers as given and request a written stage approval when the package is submitted (Business Analysis, Product Design visual review, Engineering Planning & Technical Specifications).
- **Product Design is an independent stage** after Business Analysis approval. **Engineering studies may run in parallel** with visual review, provided the engineering approval required before implementation is not bypassed.
- While a stage approval is pending, write proposed decisions as `Not approved` with their options, recommendation, owner, and verification. Never write `Approved` without the owner's recorded written answer.
- **Traceability and reuse:** link the v1 baseline or superseded decisions, classify affected parts as Reuse, Adjust, Remove, or New, and reuse healthy components and specs instead of rebuilding everything.
- **Measurement:** record actual time, tokens, cost, and rework separately where possible (human, AI, tool, total) in the project's measurement log.
- Stop and ask before moving from one major stage to the next, and run `sdd_check.py check` (0 errors) before advancing.
