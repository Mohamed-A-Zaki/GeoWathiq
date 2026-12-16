---
name: "prd-writer"
description: Turn a business description into a feature map (`SDD/features/`, FEAT-001, ...) and a `SDD/prds/` folder of atomic PRDs (PRD-001, PRD-002, ...) grouped by feature, one decision per file, each recording the options offered and the user's choice. Interviews the user first with choose-an-option questions (recommended answer plus "Not decided yet"), then waits for approval. Use whenever the user describes a business, product, website, or app and asks for PRDs or product requirements before development. Not for technical ADRs.
---

# PRD Writer

Convert a business description into a folder of small, independent, reviewable product decisions. Each file records exactly one decision, the options the user was offered, what they chose, and whether it is approved, so decisions can be approved, postponed, changed, or superseded one at a time without touching the rest.

## Language

- Talk to the user in the language they write in (including dialects, e.g. Egyptian Arabic).
- Write the PRD files themselves in English, unless the user asks otherwise. Keep domain terms and UI labels the user gave in their original language where useful, in parentheses.

## Scope

PRDs here capture business and product decisions: roles, rules, limits, lifecycles, money, edge cases, error behavior. They do not capture technical decisions (framework, database, hosting, API shape). If a technical choice comes up, note it in the README under "Out of scope / for later ADRs" and move on. Reason: technical choices change independently of business rules, and mixing them makes PRDs go stale.

## Workflow

Follow these phases in order. Never write the PRD files before the user confirms the decisions.

### Phase 0: Feature scope (big projects are specified one feature at a time)

A large project cannot be described all at once. The unit of work is a **feature**: a coherent slice of the product (for example "borrowing and returns", "reports", "payments") that is specified, designed, planned, and built on its own. Project-wide rules (roles, global limits) belong to no feature (`Feature: None (project-wide)`).

1. Read `SDD/features/README.md` if it exists. If the user names a feature, use it.
2. If there is no feature map yet, or the user describes a new area, propose a **feature map** from what they said: feature name, one-line summary, and which features depend on which. Ask the user to confirm or adjust it as choices (for example: "Is X its own feature or part of Y?"). A feature the user has not described yet is still listed, as **Planned later**. A first feature that carries the project foundation (accounts, roles, base layout) is a common choice, but offer it as an option, never assume it.
3. For a big project (roughly more than six features, or when the user thinks in larger themes), propose grouping features into **epics** (`SDD/epics/`, `EPIC-NNN`) and ask as a choice: A) group them into epics (Recommended for big projects); B) keep a flat list of features; C) Not decided yet. A feature's epic is its `Epic:` field. Epics are only a grouping; they carry no decisions of their own.
4. Ask which feature to specify **now** as a choice (recommended: the one with no unfinished dependencies, usually the foundation or the first in dependency order). Only that feature gets PRDs in this run, plus any project-wide rules it needs.
5. The business description may be partial: write PRDs only for what has been described, and keep the rest as features marked Planned later. More is added later by running this skill again for another feature.

Feature statuses: `Planned later`, `Specifying`, `Designing`, `Planning`, `Building`, `Done`, `Cancelled`, `Superseded by FEAT-0XX`. This skill creates features as `Planned later` and sets the one being specified to `Specifying`. Later stages are advanced by the `spec-driven-development` skill through the checker, which verifies each gate.

### Phase 1: Read and propose the decision list

Read the business description carefully and extract: actors/roles, core entities, core flows, explicit rules and numbers, and anything implied but unspecified. Then use `references/decision-checklist.md` to find categories the user did not mention.

Show the user a proposed list of PRDs: number, slug, one-line summary, and the **source** of each: **Stated** (the user already said it), **Open** (needs a choice from the user), or **Default** (a safe assumption). Group by theme (e.g. accounts, core flow, rules, money, admin). Keep each item to a single decision. If an item contains "and", it is probably two decisions.

### Phase 2: Ask the questions as choices

Ask every open question as a **multiple-choice question** the user can answer with one tap or one letter, not as open prose. Choosing is faster than typing and keeps answers unambiguous.

For each question:

1. State the question in one short, concrete sentence.
2. Offer 2-3 mutually exclusive, realistic options. Put your **recommended option first** and mark it "(Recommended)", with a few words of reason. Options must be real alternatives, not filler. If the real answer is a number (e.g. a fee amount), offer sensible candidate values.
3. **Always add a last option: "Not decided yet"** (shown in the user's language when chatting, recorded as "Not decided yet" in the files). It lets the user postpone the decision. Every question therefore has at most 3 real options plus this one (4 in total).
4. The user must always be able to type a different answer.

How to deliver them depends on the tools available:

- **If an interactive choice tool exists** (for example `ask_user_input_v0` in Claude.ai, or any structured question/select tool in the current agent), use it. These tools usually accept only a few questions per call (about 3), so send them in rounds of up to 3 related questions, grouped by theme, and wait for the answers before the next round. Use multi-select only when several options can apply.
- **If no such tool exists**, print the questions in one message in this format, so the user can reply like "1A, 2B, 3C":

```
### Q1. <question>
- A) <recommended option> (Recommended): <short reason>
- B) <option>
- C) Not decided yet
```

Remember every question, its exact options (in order), which one was recommended, and which one the user picked: this goes into the files.

Ask about decisions that change behavior or scope. Do not ask about things the user already stated. Trivial details you can default safely go into a short "Assumed unless you object" list instead of becoming questions. Prefer questions whose answers change the PRD content, such as: what counts as late and when the fee stops, what happens at the limit boundary, who can do what, what is deleted vs archived, whether an admin can act on behalf of a user.

Ask questions only at decision points; do not insert a separate approval for each question or routine action (D-05: stage approval is requested once for the Business Analysis package). In the final round, ask one more question as a choice: **"Are there other features that are not in the map yet?"** A) Yes, I will name them now (Recommended; naming a feature costs little and lets the TDRs, database, and architecture plan for it); B) No, the map is complete for now; C) Not decided yet. Named features are added to the map as `Planned later`; no PRD is written for them. The business does not have to be complete: later steps run on the PRDs and features that exist, and new requirements are added later by running this skill for another feature or through the addition flow of the `spec-driven-development` skill.

### Phase 3: Confirm and wait

After the last round, summarize in a compact list: each decision with the option chosen, the assumed defaults, and **which items are Not decided yet** (these will be written as Not approved). Ask the user to confirm (a single "confirm" / "change something" choice). If an answer creates a new question, ask only that one, again as a choice. Do not write any PRD file until the user confirms.

### Phase 4: Write the files

Create `SDD/prds/` (inside the `SDD/` folder at the project root; create `SDD/` if it does not exist). If it already exists, read it first, continue numbering after the highest existing number, and never overwrite existing files; propose superseding instead.

Files:

- `SDD/epics/EPIC-001-short-slug.md` and `SDD/epics/README.md` (only when epics are used), then `SDD/features/FEAT-001-short-slug.md` and `SDD/features/README.md`: created or updated first, using `references/feature-template.md` (fixed structure). Never overwrite an existing feature file; change its Status, or supersede it.
- `SDD/prds/PRD-001-short-slug.md`, `PRD-002-...`: three-digit zero-padded number, lowercase kebab-case slug that names the decision (`borrow-limit`, not `rules`).
- `SDD/prds/README.md`: index table of all PRDs with number, title, status, and one-line summary; a **"Not approved (pending)"** section listing every Not approved PRD with its open question and the recommended option; a short glossary of domain terms; an "Out of scope / for later ADRs" list, and a pointer to `SDD/features/README.md`, so later sessions and the TDRs know which features exist and which are not specified yet.

Numbers are permanent. Never renumber or reuse a number, even after a PRD is rejected or superseded, so references stay valid.

Use this exact template for every PRD:

````markdown
# PRD-001: <Decision title, stated as the decision>

- **Status:** Approved | Not approved | Superseded by PRD-0XX | Rejected
- **Date:** YYYY-MM-DD
- **Feature:** FEAT-001 (or "None (project-wide)")
- **Related:** PRD-0XX, PRD-0YY (or "None")

## Context
Why this decision is needed. The business need or the ambiguity it resolves. 2-5 sentences.

## Options offered and your choice
**Question:** <the question exactly as asked>

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | <option text> | ✅ | ✅ |
| B | <option text> | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen.

## Decision
The rule, stated precisely and in the present tense ("A user can borrow at most 3 books at the same time."). Include every number, unit, and currency. One decision only.

## Consequences
What this makes true, easier, harder, or out of scope. Include effects on other PRDs.

## Acceptance criteria
- **Given** <state>, **When** <action>, **Then** <observable result>.
(Cover the normal case, the boundary, and the failure/edge case.)
````

How to fill "Options offered and your choice" depending on where the decision came from:

- **Open (asked as a question):** the table above with the exact options offered, in the order offered. Mark the recommended row and the row the user chose. Outcome: Approved, naming the chosen option.
- **Stated (the user said it in the business description):** no table. Write "Provided by the user in the business description; no options were offered." Status: Approved.
- **Default (assumption the user confirmed in the summary):** no table. Write the assumption and "Assumed default, confirmed by the user in the summary." Status: Approved.
- **Not decided yet:** keep the full table and mark the "Not decided yet" row as the choice. Outcome: **Not approved**, naming the recommended option. In **Decision**, write "Not decided yet. Recommended: <option>. To be approved later." In **Acceptance criteria**, include only criteria that hold whatever the choice is; otherwise write "To be defined once the decision is approved."
- **A decision that needed more than one question:** one table per question, labeled Q1, Q2.

Never invent a choice, a recommendation, or decision text the user did not give.

### Phase 5: Self-check before presenting

Before reporting, verify each file against `references/quality-checklist.md`. Fix problems silently, then give the user a short summary: how many PRDs, the folder tree, how many are Approved vs Not approved, and the list of pending (Not approved) ones.

Run the checker when it is available (`spec-driven-development/scripts/sdd_check.py`, installed next to this skill): from the project root run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py linkify`, then `check`. Fix every reported error in the files you wrote before presenting; clickable references and the rules are verified by `check`, not by eye. See `references/linking.md`. If the script is not available, verify links and rules manually against the quality checklist.

## Pausing mid-step

The user may need to stop before the step is finished (a new session, a break, limited context). Nothing is written until the confirmation, so unsaved answers would be lost. Mention once, at the start of Phase 2, that they can say "stop and save" at any time.

When the user wants to stop before the confirmation:

1. Ask one choice question: A) Save what we decided so far, then stop (Recommended); B) Stop without saving (the interview for this step restarts next time); C) Keep going; D) Not decided yet (treated as C).
2. If A: show the Phase 3 confirmation summary for the items decided so far and list every item not asked yet as pending. After the user confirms, write the files (Phase 4): decided items exactly as usual; every item not asked yet becomes a file with Status **Not approved**. In "Options offered and your choice" write "Question (prepared, not asked yet): <question>" followed by the options you would have offered (recommended marked, "Not decided yet" included) and no choice; Outcome: "Not approved: not asked yet (paused on YYYY-MM-DD)."; Decision: "Not asked yet. Recommended: <option>. To be approved later."; acceptance criteria: "To be defined once the decision is approved."
3. Assumed defaults the user has not confirmed are never written as decisions. List them in the README's "Not approved (pending)" section under "Unconfirmed defaults".
4. Tell the user exactly what was saved and what was not, and that the next session continues from the pending list through "Approving pending decisions later".

## Approving pending decisions later

When the user comes back to a folder that has Not approved PRDs, or asks to approve a specific one:

1. Read the PRD and the README.
2. Re-ask the saved question as a choice (same options, recommendation first, plus "Not decided yet"), unless the user already states their choice.
3. Update that file only: mark the chosen row, set Outcome and Status to Approved, fill Decision and Acceptance criteria, set the date, and update the README table and its pending list.
4. If the choice affects other PRDs, say which ones and propose changes; do not edit them silently.

## Writing principles

- **Atomic:** one decision per file. A reader should be able to approve or reverse it without reading other files. Cross-reference with "Related" instead of duplicating text.
- **Testable:** the acceptance criteria must be checkable by someone with no extra context. Replace vague words (fast, many, soon, appropriate) with numbers or explicit conditions.
- **Stated once:** each number or rule lives in exactly one PRD; other PRDs link to it. This prevents contradictions when a value changes.
- **Explicit about boundaries:** state what happens at exactly the limit (3rd book allowed, 4th blocked), at zero, and at the day a period ends.
- **Reason over rule:** Context explains why, so future readers can judge edge cases the PRD did not foresee.
- **Faithful record:** the options table shows exactly what was offered and what was chosen; never edit it to look tidier.
- **No solution leakage:** describe behavior and outcomes, not screens, endpoints, or tables, unless the user dictates UI.

## Changing decisions later

When a decision changes, do not edit history. Create a new PRD with the new decision, set the old one to `Superseded by PRD-0XX`, add the link in both, and update the README table.

After any change, keep the project in sync: run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py impact <old ID>` to list every record that references the old decision, show that list to the user, and either update the dependents through their own skills or record them as pending. Never leave stale references silently. When this skill runs under the `spec-driven-development` skill, the change flow there performs the downstream updates.

## Stage approval rules (v2 process, owner directions D-05 / N-03)

- The written-answer gate applies to each decision, but **major stages are approved once per deliverable**, not per question, per record, or per routine action. Record the owner's written answers as given and request a written stage approval when the package is submitted (Business Analysis, Product Design visual review, Engineering Planning & Technical Specifications).
- **Product Design is an independent stage** after Business Analysis approval. **Engineering studies may run in parallel** with visual review, provided the engineering approval required before implementation is not bypassed.
- While a stage approval is pending, write proposed decisions as `Not approved` with their options, recommendation, owner, and verification. Never write `Approved` without the owner's recorded written answer.
- **Traceability and reuse:** link the v1 baseline or superseded decisions, classify affected parts as Reuse, Adjust, Remove, or New, and reuse healthy components and specs instead of rebuilding everything.
- **Measurement:** record actual time, tokens, cost, and rework separately where possible (human, AI, tool, total) in the project's measurement log.
- Stop and ask before moving from one major stage to the next, and run `sdd_check.py check` (0 errors) before advancing.
