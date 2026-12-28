---
name: "tdr-writer"
description: Turn technical decisions (stack, architecture, data, auth, hosting, testing/verification) into a `SDD/tdrs/` folder of atomic TDRs (TDR-001, ...), one decision per file, each recording the options offered and the user's choice. Interviews the user first with choose-an-option questions (recommended answer plus "Not decided yet"), then waits for approval. Use for technical choices to document as TDRs/ADRs. Not for product requirements.
---

# TDR Writer

Turn technical choices into a folder of small, independent, reviewable decision records. Each file records exactly one technical decision, the options the user was offered, what they chose, the trade-offs, and whether it is approved, so decisions can be approved, postponed, revisited, or superseded one at a time.

## Language

- Talk to the user in the language they write in (including dialects, e.g. Egyptian Arabic).
- Write the TDR files in English unless the user asks otherwise.

## Scope

TDRs capture technical decisions: languages, frameworks, libraries, architecture, data storage, API style, auth mechanism, hosting, CI/CD, testing/verification policy, observability, security. A testing/verification TDR may choose automated testing or choose to remove/forbid it; record whichever the owner chooses, including a no-automated-testing policy with manual/build checks, and never require tests that the approved policy removed. They do not restate product rules (limits, fees, roles). If a TDR depends on a product rule, link the PRD (`Related: PRD-004`) instead of copying the rule. If no PRDs exist and a decision needs a business rule, ask the user for it as a question and record it in Context.

## Inputs

The user may give any of these; use whatever is present:
- A list of technical decisions they already made (record them, but still challenge gaps).
- A business description or a `SDD/prds/` folder (derive the technical decisions the product needs).
- Constraints: team skills, budget, timeline, expected scale, hosting limits, existing code.

If a `SDD/prds/` folder exists, read it first and link each TDR to the PRDs that drive it.

## Workflow

Follow these phases in order. Never write the TDR files before the user confirms the decisions.

### Phase 1: Read and propose the decision list

Extract the decisions already made, the decisions the product obviously requires, and the gaps. Use `references/decision-checklist.md` to find categories the user did not mention.

Show a proposed list: number, slug, one-line summary, and the **source** of each: **Stated** (the user already decided), **Open** (needs a choice), **Default** (safe assumption), or **Deferred** (not needed yet). Group by theme. One decision per item; an item containing "and" is probably two decisions.

If web search is available and a decision depends on current facts (supported versions, maintenance status, pricing, free-tier limits), look them up before recommending. Do not recommend from memory alone when freshness matters.

### Phase 2: Ask the questions as choices

Ask every open question as a **multiple-choice question** the user can answer with one tap or one letter.

First, if constraints are unknown, ask about them before anything else, because every later recommendation depends on them: team skills, expected users/scale, hosting budget, timeline, and anything that must be reused.

For each decision question:

1. State the question in one short, concrete sentence.
2. Offer 2-3 mutually exclusive options with different trade-offs; include the simplest credible option. Put your **recommended option first**, marked "(Recommended)", with a short reason that references the user's constraints (not generic popularity).
3. **Always add a last option: "Not decided yet"** (shown in the user's language when chatting, recorded as "Not decided yet" in the files). It lets the user postpone the decision. Every question therefore has at most 3 real options plus this one (4 in total).
4. The user can always type a different answer.

Delivery depends on available tools:
- **If an interactive choice tool exists** (e.g. `ask_user_input_v0` in Claude.ai, or any structured question/select tool), use it in rounds of up to 3 related questions, then wait for answers. Use multi-select only when several options can apply.
- **Otherwise**, print the questions in one message in this format so the user can reply like "1A, 2B, 3C":

```
### Q1. <question>
- A) <recommended option> (Recommended): <short reason>
- B) <option>
- C) Not decided yet
```

Remember every question, its exact options (in order), which one was recommended, and which one the user picked: this goes into the files.

Do not ask about decisions the user already made, unless one conflicts with a stated constraint or a PRD; in that case flag the conflict as a question. Safe trivial defaults go in a short "Assumed unless you object" list.

### Phase 3: Confirm and wait

Summarize in a compact list: each decision with the option chosen, the assumed defaults, and **which items are Not decided yet** (these will be written as Not approved). Ask for one confirmation ("confirm" / "change something"). New questions raised by an answer are asked as choices again. Write nothing until the user confirms.

### Phase 4: Write the files

Create `SDD/tdrs/` (inside the `SDD/` folder at the project root; create `SDD/` if it does not exist). If it exists, read it first, continue numbering after the highest number, and never overwrite existing files; propose superseding instead.

Files:
- `SDD/tdrs/TDR-001-short-slug.md`, `TDR-002-...`: three-digit zero-padded number, lowercase kebab-case slug naming the decision (`database-choice`, not `backend`).
- `SDD/tdrs/README.md`: an index table (number, title, status, one-line summary), a "Stack at a glance" table (layer → chosen technology, or "Not decided yet"), a **"Not approved (pending)"** section listing every Not approved TDR with its open question and the recommended option, a "Deferred decisions" list, and a short glossary if needed.

Numbers are permanent. Never renumber or reuse one.

Use this template for every TDR:

````markdown
# TDR-001: <Decision title, stated as the decision>

- **Status:** Approved | Not approved | Deprecated | Superseded by TDR-0XX | Rejected
- **Date:** YYYY-MM-DD
- **Related:** PRD-0XX, TDR-0YY (or "None")

## Context
The problem, the forces and constraints (team, scale, budget, deadlines, product rules via PRD links). 3-6 sentences.

## Options offered and your choice
**Question:** <the question exactly as asked>

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | <option text> | ✅ | ✅ |
| B | <option text> | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen.

## Decision
What we will use or do, in the present tense, with the exact name and version policy (e.g. "latest stable at project start, pinned in the lockfile"). One decision only.

## Options considered
### Option A: <name> (chosen)
- Pros: ...
- Cons: ...
### Option B: <name>
- Pros: ...
- Cons: ...
- Why not: ...
(Same options and labels as the table above.)

## Consequences
- Positive: ...
- Negative / trade-offs we accept: ...
- Follow-ups it creates (new TDRs, migration cost, learning curve): ...

## Verification
How we will know the decision works: a concrete check (build, type check, lint/format, manual/runtime check, or automated test only when the chosen policy allows it), benchmark, or milestone.

## Revisit when
The specific triggers that should reopen this decision (scale threshold, cost, deprecation, team change).
````

How to fill "Options offered and your choice" depending on where the decision came from:

- **Open (asked as a question):** the table above with the exact options offered, in the order offered. Mark the recommended row and the row the user chose. Outcome: Approved, naming the chosen option.
- **Stated (the user already decided it):** no table. Write "Provided by the user; no options were offered." Status: Approved. "Options considered" still lists the alternatives you can honestly compare, with the chosen one marked.
- **Default (assumption the user confirmed in the summary):** no table. Write the assumption and "Assumed default, confirmed by the user in the summary." Status: Approved.
- **Not decided yet:** keep the full table and mark the "Not decided yet" row as the choice. Outcome: **Not approved**, naming the recommended option. In **Decision**, write "Not decided yet. Recommended: <option>. To be approved later." Keep "Options considered" complete with pros and cons for every option so the user can decide later, and mark none as chosen. Write "To be defined once the decision is approved" in Verification, and keep "Revisit when" only if it holds whatever the choice is.
- **A decision that needed more than one question:** one table per question, labeled Q1, Q2.

Never invent a choice, a recommendation, or decision text the user did not give.

### Phase 5: Self-check before presenting

Verify each file against `references/quality-checklist.md`, fix problems, then give the user a short summary: how many TDRs, the folder tree, the stack-at-a-glance table, how many are Approved vs Not approved, the pending list, and any Deferred decisions.

Run the checker when it is available (`spec-driven-development/scripts/sdd_check.py`, installed next to this skill): from the project root run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py linkify`, then `check`. Fix every reported error in the files you wrote before presenting; clickable references and the rules are verified by `check`, not by eye. See `references/linking.md`. If the script is not available, verify links and rules manually against the quality checklist.

## Feature scope

For a big project this skill runs once per feature, not once for the whole project. When it is invoked for a feature (FEAT-NNN), or the project has features:

1. Read the feature file and the PRDs whose `Feature:` is that feature, plus the project-wide PRDs (`Feature: None (project-wide)`). Do not read other features' PRDs unless a feature dependency requires it.
2. Reuse what is already Approved in this output and ask only about decisions the feature needs that do not exist yet. Project-wide stack decisions (language, framework, database, hosting) are usually made once, with the first feature; later features add only what is new. If the feature needs nothing new, say so in one line and write nothing.
3. New records continue the numbering and list the feature's PRDs in **Related**; that is how the checker ties a record to its feature.
4. A new decision that changes or conflicts with an existing one is recorded as a new decision that supersedes the old one (never edit history); flag the other features that reference the old one.
5. Stay inside this output; a decision that belongs to another output goes to its own skill.

## Pausing mid-step

The user may need to stop before the step is finished (a new session, a break, limited context). Nothing is written until the confirmation, so unsaved answers would be lost. Mention once, at the start of Phase 2, that they can say "stop and save" at any time.

When the user wants to stop before the confirmation:

1. Ask one choice question: A) Save what we decided so far, then stop (Recommended); B) Stop without saving (the interview for this step restarts next time); C) Keep going; D) Not decided yet (treated as C).
2. If A: show the Phase 3 confirmation summary for the items decided so far and list every item not asked yet as pending. After the user confirms, write the files (Phase 4): decided items exactly as usual; every item not asked yet becomes a file with Status **Not approved**. In "Options offered and your choice" write "Question (prepared, not asked yet): <question>" followed by the options you would have offered (recommended marked, "Not decided yet" included) and no choice; Outcome: "Not approved: not asked yet (paused on YYYY-MM-DD)."; Decision: "Not asked yet. Recommended: <option>. To be approved later."; acceptance criteria: "To be defined once the decision is approved."
3. Assumed defaults the user has not confirmed are never written as decisions. List them in the README's "Not approved (pending)" section under "Unconfirmed defaults".
4. Tell the user exactly what was saved and what was not, and that the next session continues from the pending list through "Approving pending decisions later".

## Approving pending decisions later

When the user comes back to a folder that has Not approved TDRs, or asks to approve a specific one:

1. Read the TDR and the README.
2. Re-ask the saved question as a choice (same options, recommendation first, plus "Not decided yet"), unless the user already states their choice. If constraints changed, update the recommendation and say why.
3. Update that file only: mark the chosen row, set Outcome and Status to Approved, fill Decision, Verification, and Revisit when, mark the chosen option in Options considered, set the date, and update the README table, the stack table, and the pending list.
4. If the choice affects other TDRs or PRDs, say which ones and propose changes; do not edit them silently.

## Writing principles

- **Atomic:** one decision per file; cross-reference with "Related", do not duplicate.
- **Honest trade-offs:** every chosen option lists real downsides. A TDR with no cons is incomplete.
- **Real alternatives:** at least two options, one of which is credible and not a strawman.
- **Constraint-driven:** the reasoning cites the user's constraints and PRDs, not generic claims like "industry standard".
- **Stated once:** a technology or setting is decided in exactly one TDR; others link to it.
- **Decide late when possible:** if a decision is not needed yet, put it under Deferred instead of inventing one.
- **Faithful record:** the options table shows exactly what was offered and what was chosen; never edit it to look tidier.
- **No product rules:** never re-decide business behavior; link the PRD.

## Changing decisions later

Do not edit history. Create a new TDR, set the old one to `Superseded by TDR-0XX`, link both ways, and update the README tables.

After any change, keep the project in sync: run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py impact <old ID>` to list every record that references the old decision, show that list to the user, and either update the dependents through their own skills or record them as pending. Never leave stale references silently. When this skill runs under the `spec-driven-development` skill, the change flow there performs the downstream updates.

## Stage approval rules (v2 process, owner directions D-05 / N-03)

- The written-answer gate applies to each decision, but **major stages are approved once per deliverable**, not per question, per record, or per routine action. Record the owner's written answers as given and request a written stage approval when the package is submitted (Business Analysis, Product Design visual review, Engineering Planning & Technical Specifications).
- **Product Design is an independent stage** after Business Analysis approval. **Engineering studies may run in parallel** with visual review, provided the engineering approval required before implementation is not bypassed.
- While a stage approval is pending, write proposed decisions as `Not approved` with their options, recommendation, owner, and verification. Never write `Approved` without the owner's recorded written answer.
- **Traceability and reuse:** link the v1 baseline or superseded decisions, classify affected parts as Reuse, Adjust, Remove, or New, and reuse healthy components and specs instead of rebuilding everything.
- **Measurement:** record actual time, tokens, cost, and rework separately where possible (human, AI, tool, total) in the project's measurement log.
- Stop and ask before moving from one major stage to the next, and run `sdd_check.py check` (0 errors) before advancing.
