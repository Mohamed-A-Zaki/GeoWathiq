---
name: "architecture-builder"
description: Create a project's architecture from its TDRs, PRDs, SDD/DATABASE.md and SDD/design-system/ as ONE single Markdown file (SDD/ARCHITECTURE.md) containing the annotated folder tree, domain map, layers and dependency rules, module boundaries, data-layer and design-system placement, naming conventions, cross-cutting concerns, and a compact decision log. Interviews the user with choose-an-option questions (recommended answer plus "Not decided yet"). Use after tdr-writer (ideally after database-designer and design-system-builder), when the user wants a project structure or architecture guidelines.
---

# Architecture Builder

Turn approved technical decisions into a concrete, enforceable project architecture: where every kind of file lives, how it is named, and who is allowed to depend on whom. It also aligns the structure with the data model (`SDD/DATABASE.md`) and the design system (`SDD/design-system/`) when they exist, so folders, names, and layers match the tables and components that were already designed. Everything is written in **one single file, `SDD/ARCHITECTURE.md`**: the folder tree, the rules, the naming conventions, and a decision log that records the options the user was offered, what they chose, and whether each rule is approved. The skill writes this one Markdown file only: it never creates other files, folders, placeholder files, config files, or code.

## Language

- Talk to the user in the language they write in (including dialects, e.g. Egyptian Arabic).
- Write the file in English unless the user asks otherwise.

## Scope

This skill decides **structure and rules**: folder layout, organization principle, layers, allowed dependencies, public APIs of modules, naming conventions, placement of cross-cutting concerns, verification layout (when the approved TDR allows automated tests; when it removes automated testing, no test folders, files, fixtures, harnesses, or test-only configs are placed), and how the rules are enforced. It does not choose technologies (that is `tdr-writer`), product behavior (that is `prd-writer`), the schema (that is `database-designer`), or the visual language (that is `design-system-builder`): it only decides where their code lives and who may use it. The output is a single file, `SDD/ARCHITECTURE.md` (inside the `SDD/` folder at the project root; create `SDD/` if it does not exist). When a rule needs a technology or product decision that does not exist yet, record it as **Blocked by TDR-0XX / PRD-0XX / DB-0XX / DS-0XX** instead of assuming it.

## Inputs

1. `SDD/tdrs/` is **required**. Read the README and every TDR. Only **Approved** TDRs are treated as facts. TDRs that are Not approved are open: do not assume their recommended option; mark every rule that depends on them as Blocked.
2. `SDD/prds/` is optional but valuable: it reveals the business domains (e.g. accounts, books, loans) that become feature modules, and the roles that shape access rules. Read it if present.
3. `SDD/DATABASE.md` is optional but strongly recommended (the pipeline produces it before the architecture). Read it fully; only **Approved** decisions are facts. It shows the entities and their grouping (which become domain modules and data-access units), where each business rule is enforced (database vs application), and what migrations and seed data exist (so where they must live). If it is missing but the TDRs choose a database, rules that need the schema (entity/repository placement per table group, migration and seed location, DTO mapping) are **Blocked by SDD/DATABASE.md**, not guessed; tell the user which skill produces it.
4. `SDD/design-system/` is optional but strongly recommended. Read its README, `components.md`, `framework-mapping.md`, `rtl-and-i18n.md`, and the token files; only **Approved** decisions are facts. It shows the component inventory and layers (primitives, composed, feature-specific), where tokens and theme config must live to work with the chosen UI library, the RTL/i18n resources, and icon/asset handling. If it is missing but the TDRs choose a UI stack, rules that need it (UI component layering, theme and token placement, global styles) are **Blocked by SDD/design-system/**, not guessed.
5. Existing code, if the project already has some: inspect the current tree and conventions before proposing anything. Adapt to what exists; never impose a structure that would require moving code without asking.
6. An existing `SDD/ARCHITECTURE.md`, if present: read it first and update it instead of starting over (see "Approving pending decisions later").

If `SDD/tdrs/` does not exist or has no Approved TDRs, stop and tell the user to run `tdr-writer` first (offer to list what is missing).

## Workflow

Follow these phases in order. Never write the file before the user confirms the decisions.

### Phase 1: Read and propose the rule list

Extract from the TDRs: the stack and framework (and their built-in conventions), architecture style, language, API style, data access, auth, testing/verification policy, i18n/RTL, repo style. Extract from the PRDs the business domains and roles. Extract from `SDD/DATABASE.md` the table/collection groups per domain, where each business rule is enforced, and the migration and seed needs. Extract from `SDD/design-system/` the component layers, the token and theme placement required by the framework mapping, and the RTL/i18n resource needs. Use `references/architecture-checklist.md` to find structure topics nobody decided yet.

Show a proposed list of architecture rules: number (ARCH-001...), slug, one-line summary, and the **source** of each:
- **Derived** (follows directly from an Approved TDR, DB, or DS decision, e.g. "follows the framework's routing folder convention in TDR-002"),
- **Open** (needs a choice from the user),
- **Default** (safe convention you can assume),
- **Blocked** (waiting for a TDR/PRD/DB/DS decision, name it).

Group by theme (layout, layers and dependencies, naming, public APIs, cross-cutting, verification, enforcement). One rule per item; an item containing "and" is probably two rules. Flag any conflict you find between TDRs, PRDs, `SDD/DATABASE.md`, the design system, or existing code as a question.

Then run the **cross-spec consistency check** and turn every mismatch into a question (never silently pick one side): domains in the PRDs vs table groups in `SDD/DATABASE.md` vs the proposed modules (a table `loans` vs a module `borrowings`); where `SDD/DATABASE.md` says a rule is enforced vs the layer proposed for it; the design system's framework mapping vs the TDR-chosen UI/styling stack vs the proposed placement of tokens and theme; naming that differs between specs. Every Derived rule lists the spec IDs it follows.

### Phase 2: Ask the questions as choices

Ask every open question as a **multiple-choice question** the user can answer with one tap or one letter. The output is always the single file `SDD/ARCHITECTURE.md`, so there is no question about the output form.

For every question:

1. State the question in one short, concrete sentence.
2. Offer 2-3 mutually exclusive options with real trade-offs, tied to the Approved TDRs and the project's size and team (not generic popularity). Put your **recommended option first**, marked "(Recommended)", with a short reason. Include the simplest credible option. If a TDR already fixes the answer, do not ask: it is Derived.
3. **Always add a last option: "Not decided yet"** (shown in the user's language when chatting, recorded as "Not decided yet" in the file). Each question therefore has at most 3 real options plus this one (4 in total).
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

Typical questions: organization principle (by feature, by layer, or hybrid), how strict the dependency rules are, whether features may import each other or only through public APIs, barrel/index file policy, where shared code lives and when code may be promoted to shared, naming style per file kind, verification approach and test location (or the no-testing verification rule when an approved TDR removes automated testing), and how the rules are enforced; and, when the specs exist, how domains map to table groups and modules, where entities, repositories, migrations, and seeds live, where tokens, theme config, and base UI components live, and how RTL/i18n resources are organized. Safe trivial defaults go in a short "Assumed unless you object" list.

### Phase 3: Confirm and wait

Summarize in a compact list: each rule with the option chosen, the assumed defaults, **which rules are Not decided yet** (will be written as Not approved), and which are Blocked. Show the proposed folder tree and the domain map as they will be documented (nothing is created in the project). Ask for one confirmation ("confirm" / "change something"). New questions raised by an answer are asked as choices again. Write nothing until the user confirms.

### Phase 4: Write the single architecture file

**Write exactly one file: `SDD/ARCHITECTURE.md`, and nothing else** (apart from creating the `SDD/` folder if it does not exist). Do not create any other file or folder (no `architecture/` folder, no per-rule files, no `.gitkeep`, no README, no config file, no code), do not install anything, and do not touch existing project files.

Create `SDD/ARCHITECTURE.md` (inside the `SDD/` folder at the project root; create `SDD/` if it does not exist), using `references/overview-template.md`. If it already exists, read it first, continue numbering after the highest ARCH number, and never overwrite decided rules; propose superseding instead.

Structure of the file, in this order: purpose and inputs; architecture at a glance; annotated folder tree; **domain map** (domain -> PRDs -> data in `SDD/DATABASE.md` -> module path -> key UI components); layers and dependency rules (with matrix); feature/module anatomy; data-layer placement (entities, repositories, migrations, seeds, DTO mapping, where each rule is enforced); design-system placement (tokens, theme config, base components, icons, RTL/i18n resources); naming conventions; cross-cutting concerns; where does X go; enforcement; **decision log**; pending (Not approved / Blocked).

Sections that do not apply (for example data-layer placement for a static site) are omitted. When the TDRs define both a frontend and a backend, the tree, layers, matrix, anatomy, and placement sections each get a **Frontend** and a **Backend** subsection, plus the place where the contract between them lives (shared types or API schemas), if the TDRs define one.

Rules never restate table schemas, field lists, or token values; they link to them by ID (`DB-0XX`, `DS-0XX`) so there is one source of truth.

Rules are written **once, in the section where they belong** (tree, dependency matrix, naming table, ...), and each rule carries its permanent ID in a `[ARCH-001]` tag so it can be referenced, approved, or superseded individually. Rules that are Not approved or Blocked appear in their section as "Not decided yet" or "Blocked by ..." with no invented rule text.

Numbers are permanent. Never renumber or reuse one.

**Decision log.** One row per ARCH rule, using this table:

````markdown
| ID | Rule (one line) | Source | Status | Options offered (recommended marked ⭐, chosen marked ✅) | Related | Date |
|---|---|---|---|---|---|---|
| ARCH-001 | Features are organized by domain | Open | Approved | A ⭐✅ Feature-first; B Layer-first; C Not decided yet | TDR-002, PRD-001, DB-003 | YYYY-MM-DD |
````

Fill it depending on the source:

- **Open (asked as a question):** list the exact options offered, in order, marking the recommended and the chosen one. Status Approved.
- **Derived (follows from a TDR):** write "Derived from TDR-0XX; no options were offered". Status Approved.
- **Default (assumption the user confirmed in the summary):** write "Assumed default, confirmed by the user". Status Approved.
- **Not decided yet:** list all options with "Not decided yet" as the choice. Status **Not approved**, name the recommended option. The rule body stays "Not decided yet. Recommended: <option>. To be approved later."
- **Blocked:** Status Not approved, "Blocked by TDR-0XX (Not approved) / PRD-0XX", no recommendation presented as a decision.
- **A rule that needed more than one question:** list each question's options in the same cell, labeled Q1, Q2.
- **Superseded / Rejected:** keep the row, set Status to `Superseded by ARCH-0XX` or `Rejected`.

Never invent a choice, a recommendation, or rule text the user did not give.

### Phase 5: Self-check before presenting

Verify the file against `references/quality-checklist.md` and fix problems silently. Then give the user a short summary: how many rules, the folder tree, the domain map, the dependency matrix (compact), how many rules are Approved vs Not approved vs Blocked, the pending list, and the path of the file written.

Run the checker when it is available (`spec-driven-development/scripts/sdd_check.py`, installed next to this skill): from the project root run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py linkify`, then `check`. Fix every reported error in the files you wrote before presenting; clickable references and the rules are verified by `check`, not by eye. See `references/linking.md`. If the script is not available, verify links and rules manually against the quality checklist.

## Feature scope

For a big project this skill runs once per feature, not once for the whole project. When it is invoked for a feature (FEAT-NNN), or the project has features:

1. Read the feature file and the PRDs whose `Feature:` is that feature, plus the project-wide PRDs (`Feature: None (project-wide)`). Do not read other features' PRDs unless a feature dependency requires it.
2. Reuse what is already Approved in this output and ask only about decisions the feature needs that do not exist yet. Add the modules, placement rules, and domain-map rows the feature needs; keep the existing tree and dependency matrix consistent. If the feature needs nothing new, say so in one line and write nothing.
3. New records continue the numbering and list the feature's PRDs in **Related**; that is how the checker ties a record to its feature.
4. A new decision that changes or conflicts with an existing one is recorded as a new decision that supersedes the old one (never edit history); flag the other features that reference the old one.
5. Stay inside this output; a decision that belongs to another output goes to its own skill.

## Pausing mid-step

The user may need to stop before the step is finished (a new session, a break, limited context). Nothing is written until the confirmation, so unsaved answers would be lost. Mention once, at the start of Phase 2, that they can say "stop and save" at any time.

When the user wants to stop before the confirmation:

1. Ask one choice question: A) Save what we decided so far, then stop (Recommended); B) Stop without saving (the interview for this step restarts next time); C) Keep going; D) Not decided yet (treated as C).
2. If A: show the Phase 3 confirmation summary for the items decided so far and list every item not asked yet as pending. After the user confirms, write the files (Phase 4): decided items exactly as usual; every item not asked yet becomes a decision-log row with Status **Not approved** and the options cell "Not asked yet. Prepared options: A ⭐ ...; B ...; C Not decided yet"; it also appears in the pending section with its question and the recommended option. No content section is written for it.
3. Assumed defaults the user has not confirmed are never written as decisions. List them in the "Pending" section under "Unconfirmed defaults".
4. Tell the user exactly what was saved and what was not, and that the next session continues from the pending list through "Approving pending decisions later".

## Approving pending decisions later

When the user comes back to an `SDD/ARCHITECTURE.md` with Not approved rules, or asks to approve a specific one:

1. Read the file.
2. Re-check the TDRs, `SDD/DATABASE.md`, and `SDD/design-system/`: a Blocked rule may now be unblocked. Re-ask the saved question as a choice (same options, recommendation first, plus "Not decided yet"), updating the recommendation if the TDRs changed, unless the user already states their choice.
3. Update that rule only: fill its text in the right section, update its decision-log row (choice, Status Approved, date), and update the tree, matrix, naming table, and pending list where it applies.
4. If the choice affects other rules or existing code, say which ones and propose changes; do not edit them silently.

## Writing principles

- **Derive, don't invent:** every rule traces to an Approved TDR, PRD, DB or DS decision, a user choice, or a confirmed default. Never introduce a technology, product behavior, table, or component that is not in them.
- **Specs agree:** module, table, and component names used in the architecture match `SDD/DATABASE.md` and the design system exactly; a difference is a question, not a silent rename.
- **One rule, stated once:** each rule lives in exactly one place in the file; other sections reference its ID.
- **Checkable:** a rule must be checkable by reading a path or an import, using MUST / MUST NOT and concrete patterns. Replace "keep it clean" with a measurable condition. Under a no-testing TDR, never add test folders, test files, or test tooling as the way a rule is verified.
- **Directional dependencies:** define dependency direction explicitly, keep the graph free of cycles, and state who may call whom as a matrix, not as prose.
- **Public API per module:** other modules import only through a module's declared public entry point.
- **Honest trade-offs:** note what each rule costs.
- **Faithful record:** the decision log shows exactly what was offered and what was chosen; never edit it to look tidier.
- **Framework-aware:** follow the conventions of the frameworks chosen in the TDRs rather than fighting them; deviations need their own rule and reason.
- **Small first:** prefer the simplest structure that fits the team and size in the TDRs, with explicit growth rules (when to split a module, when code may move to shared).
- **Skimmable single file:** keep it scannable: tables for matrix, naming, cross-cutting, and "where does X go"; short prose only where a table does not fit.

## Changing decisions later

Do not edit history. Add a new ARCH rule (next number), set the old one's decision-log row to `Superseded by ARCH-0XX`, update the affected sections of the file, and add a short migration note under the new rule's row or section if existing code would have to change (what moves where, which imports change). Do not touch project files.

After any change, keep the project in sync: run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py impact <old ID>` to list every record that references the old decision, show that list to the user, and either update the dependents through their own skills or record them as pending. Never leave stale references silently. When this skill runs under the `spec-driven-development` skill, the change flow there performs the downstream updates.

## Stage approval rules (v2 process, owner directions D-05 / N-03)

- The written-answer gate applies to each decision, but **major stages are approved once per deliverable**, not per question, per record, or per routine action. Record the owner's written answers as given and request a written stage approval when the package is submitted (Business Analysis, Product Design visual review, Engineering Planning & Technical Specifications).
- **Product Design is an independent stage** after Business Analysis approval. **Engineering studies may run in parallel** with visual review, provided the engineering approval required before implementation is not bypassed.
- While a stage approval is pending, write proposed decisions as `Not approved` with their options, recommendation, owner, and verification. Never write `Approved` without the owner's recorded written answer.
- **Traceability and reuse:** link the v1 baseline or superseded decisions, classify affected parts as Reuse, Adjust, Remove, or New, and reuse healthy components and specs instead of rebuilding everything.
- **Measurement:** record actual time, tokens, cost, and rework separately where possible (human, AI, tool, total) in the project's measurement log.
- Stop and ask before moving from one major stage to the next, and run `sdd_check.py check` (0 errors) before advancing.
