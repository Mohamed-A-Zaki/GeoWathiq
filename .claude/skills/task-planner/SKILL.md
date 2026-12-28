---
name: "task-planner"
description: Read a project's PRDs, TDRs, SDD/ARCHITECTURE.md, SDD/DATABASE.md and SDD/design-system/ and turn them into a `SDD/tasks/` folder of atomic tasks (TASK-001, ...), each planned as What / Why / How with acceptance criteria, blockers and open questions, plus a fixed README index. One problem per task, no assumptions, unclear points asked as choices (recommended answer plus "Not decided yet"), and PRDs/TDRs/other specs updated when planning requires it. Use after prd-writer, tdr-writer, architecture-builder, database-designer and design-system-builder, when the user wants a task breakdown or implementation plan before coding.
---

# Task Planner

Turn the project's approved specs into a folder of small, independent, ready-to-execute tasks. Each task states **What** to build, **Why** it exists (traced to the specs), and **How** to build it, and each records its acceptance criteria, its blockers, and any open questions. A task is never started until everything in it is agreed. If planning shows that a spec is wrong, missing, or contradictory, this skill fixes the spec (with the user's approval) instead of working around it.

## Language

- Talk to the user in the language they write in (including dialects, e.g. Egyptian Arabic).
- Write all files (tasks, README, spec edits) in English unless the user asks otherwise. Keep domain terms and UI labels in their original language in parentheses where useful.

## Scope

This skill **plans**; it does not implement. It writes task files and, when needed, edits the spec files listed below. It never writes application code, installs anything, or scaffolds the project.

It decides **what work exists, in what order, and how each piece is done**. It does not invent product rules (that is `prd-writer`), technologies (`tdr-writer`), structure rules (`architecture-builder`), schema (`database-designer`), or tokens/components (`design-system-builder`). When a task needs a decision that does not exist, that is an open question or a blocker, never an assumption.

## Inputs

Read all of these that exist, completely, before proposing anything:

1. `SDD/prds/` (README and every PRD): the behavior to build and its acceptance criteria.
2. `SDD/tdrs/` (README and every TDR): the technology and technical rules.
3. `SDD/ARCHITECTURE.md`: folder tree, layers, dependency rules, naming, "where does X go".
4. `SDD/DATABASE.md`: tables/collections, constraints, indexes.
5. `SDD/design-system/` (all files): tokens, components, accessibility, RTL.
6. An existing `SDD/tasks/` folder: read it first and continue it (see "Updating an existing plan").
7. Existing code, if any: inspect it so tasks describe real work, not work already done.

Only items marked **Approved** are facts. Items that are Not approved, Blocked, Deferred, or marked "Not decided yet" are **open**: never plan "How" on top of them and never use their recommended option. Tasks that depend on them are Blocked.

Required: `SDD/prds/` and `SDD/tdrs/`. If either is missing, stop and tell the user which skill to run first. If `SDD/ARCHITECTURE.md`, `SDD/DATABASE.md` or `SDD/design-system/` is missing, say so and ask (as a choice) whether to continue; every task that would need it is Blocked until it exists.

## Feature scope

Plan tasks **one feature at a time**, not the whole project at once.

- If `SDD/features/` exists, ask which feature to plan as a choice (recommended: a feature in the Planning stage, or the next one whose design decisions are Approved), unless the user named it.
- Read only what that feature needs: its feature file, the PRDs whose `Feature:` is that feature, the TDR/DB/DS/ARCH items whose Related lists those PRDs, the project-wide items that apply, `SDD/tasks/README.md`, and the tasks of features it depends on. Do not read other features' PRDs.
- Every task carries `Feature: FEAT-NNN`. A dependency on another feature's work is written as a `Depends on` task ID.
- If the feature's PRDs or related design decisions are not Approved, tasks that need them are Blocked or Not approved; never plan on them.
- If the project has no features (a small project), tasks use `Feature: None (project-wide)`.
- This skill does not change a feature's stage; the `spec-driven-development` skill moves it with the checker once the gate holds.

## Task kinds

| Kind | Comes from | Planning notes |
|---|---|---|
| **Build** | Approved specs | Full What / Why / How, as described below. |
| **Fix** | A bug report or a review finding | What: the observable defect that is fixed. Why: the trigger, citing the original task and the spec rule. Sources: the original TASK and the spec IDs. The first acceptance criterion is the **reproduction scenario** in Given/When/Then (it fails or is observable before the fix and passes after); another criterion says the original task's criteria still pass. When an approved TDR removes automated testing, reproduce and verify with a concrete manual/runtime check or build/type-check/lint check; never plan a test file or automated regression test. If the root cause is a spec defect, the task is Blocked until the spec change is recorded. One bug per task. When the problem was reported as a GitHub issue, cite it in Why (`Reported in #31`) so the tracker adopts that issue instead of creating a duplicate. |
| **Refactor** | A review finding or a structure problem | Behavior-preserving: no change to public APIs, schema, or tokens. Acceptance criteria: build, type check, and lint/format pass, the existing verification passes with unchanged behavior (full automated suite with the same test count only if an approved TDR keeps tests; otherwise build/type-check/lint/format plus recorded manual/runtime checks, and no tests are created), and the named structural problem (duplication, nesting, naming) is gone. Executed by `sdd-refactor`, not `task-implementer`. If the target structure conflicts with `SDD/ARCHITECTURE.md`, the spec change comes first. |

Fix and Refactor tasks use **light planning** when the cause or target is already clear: one confirmation instead of a full interview. They still have What / Why / How / Acceptance criteria, still follow the no-assumptions rule (anything unclear becomes a choice question), and still carry Feature, Touches, and Sources.

## Workflow

Follow these phases in order. Never write any file before the user confirms the plan.

### Phase 1: Read, check, and propose the task list

1. Read all inputs. Build an internal inventory of every Approved requirement, rule, table, convention, and component.
2. Run `references/planning-checklist.md` against the inventory to find gaps, ambiguities, contradictions, and missing prerequisites (setup, config, seed data, CI, environments, error states, empty states, RTL, accessibility).
3. Break the work into tasks. Apply the **one-problem rule** to every task (below). Split anything that fails it.
4. Show the user a proposed list: number, slug, one-line **What**, the specs it comes from, **Depends on**, **Blockers**, and the **source** of each task:
   - **Derived**: fully determined by Approved specs.
   - **Open**: needs a choice from the user before it can be planned.
   - **Blocked**: waiting on a Not approved spec, a missing spec file, or something external; name it.
5. Group by theme (e.g. foundation, data, auth, each feature, quality) and show the proposed execution order.
6. Show a coverage view: which Approved spec items each task covers, and which items no task covers yet (a gap to resolve, not to ignore).
7. List separately **spec changes you believe are needed** (which file, what, why) and every **conflict or gap** found. Each becomes a question in Phase 2.

If web search is available and a task depends on current facts (version support, install steps, API changes), look them up before writing "How". Do not plan from memory when freshness matters.

### The one-problem rule

Every task solves exactly one problem. A task passes only if all of these hold:

- Its **What** fits in one sentence without "and" joining two outcomes.
- It has one outcome that can be verified on its own by its own acceptance criteria.
- It stays inside one concern: one module, one layer, one table group, or one component family. Crossing a boundary defined in `SDD/ARCHITECTURE.md` is a sign to split.
- It can be implemented and reviewed in one focused sitting. If it cannot, split it.
- It can be reverted without breaking unrelated tasks.

If a task is large, split it into smaller tasks and give each its own number, What, Why, How, and acceptance criteria. The big task does not survive as a container: its pieces are tasks, and the README groups them by theme. Never hide two problems under one task with a long checklist.

### Phase 2: Ask the questions as choices

Planning must contain **no assumptions**. Anything not stated in an Approved spec, not confirmed by the user, and not visible in existing code is a question.

Ask every open question as a **multiple-choice question** the user can answer with one tap or one letter, never as open prose.

For each question:

1. State the question in one short, concrete sentence, naming the spec item or task it affects.
2. Offer 2-3 mutually exclusive, realistic options. Put your **recommended option first**, marked "(Recommended)", with a short reason tied to the specs. When the issue is a spec problem, options are typically: change a named spec in a named way, keep the spec and change the task, or drop the item from scope.
3. **Always add a last option: "Not decided yet"** (shown in the user's language when chatting, recorded as "Not decided yet" in the files). Each question therefore has at most 3 real options plus this one (4 in total).
4. The user can always type a different answer.

Delivery depends on available tools:

- **If an interactive choice tool exists** (e.g. `ask_user_input_v0` in Claude.ai, or any structured question/select tool), use it in rounds of up to 3 related questions grouped by theme, and wait for the answers before the next round. Use multi-select only when several options can apply.
- **Otherwise**, print the questions in one message so the user can reply like "1A, 2B, 3C":

```
### Q1. <question>
- A) <recommended option> (Recommended): <short reason>
- B) <option>
- C) Not decided yet
```

Remember every question, its exact options (in order), which was recommended, and which the user picked: this goes into the task files.

Typical questions: task granularity (vertical slice per feature vs. per-layer tasks), ordering when two orders are valid, what to do about a spec gap or contradiction, how a vague acceptance criterion should be measured, what verification approach a task needs when the TDRs do not say (build/type-check/lint/format and manual/runtime checks; no test files, fixtures, or evidence under a no-testing TDR), whether a missing prerequisite (environment, credentials, seed data) is in scope, and whether a spec must change.

Ask in this order: (1) planning constraints that shape everything, (2) conflicts and spec changes, (3) per-task decisions. Do not ask about anything an Approved spec already answers.

### Phase 3: Confirm and wait

Summarize compactly:

- the final task list with status (Ready / Blocked / Not approved) and order;
- every decision made, every question answered "Not decided yet" (these tasks will be **Not approved**), and every blocker;
- **every spec change** that will be made (file, item, before, after, reason);
- the coverage result.

Ask for one confirmation ("confirm" / "change something"). New questions raised by an answer are asked as choices again. Write nothing until the user confirms.

### Phase 4: Write the files

**Spec changes first.** If the confirmed plan includes spec edits, apply them before writing tasks, following the rules of the skill that owns each file, so history stays intact:

- `SDD/prds/`, `SDD/tdrs/`: never edit a decided file. Add a new PRD/TDR with the next number, set the old one to `Superseded by ...`, link both ways, and update the README table and pending list. A Not approved file may be approved or filled in through its own "Approving pending decisions" steps.
- `SDD/ARCHITECTURE.md`: add a new ARCH rule with the next number, supersede the old row in the decision log, and update the affected sections and pending list.
- `SDD/DATABASE.md`: same pattern with the next DB decision number, updating the affected tables, diagram, and decision log.
- `SDD/design-system/`: update the affected files and its decision log; add a new numbered decision and supersede the old one where that folder uses numbered decisions.

If a spec change affects an existing task (in `SDD/tasks/`), update that task and say so. Record every spec edit under "Spec changes" in the README and in the task that triggered it. Never edit specs silently and never edit them outside the confirmed list.

**Then the tasks.** Create `SDD/tasks/` (inside the `SDD/` folder at the project root; create `SDD/` if it does not exist). If it exists, read it first, continue numbering after the highest number, and never overwrite existing files.

Files:

- `SDD/tasks/TASK-001-short-slug.md`, `TASK-002-...`: three-digit zero-padded number, lowercase kebab-case slug that names the outcome (`user-login-form`, not `auth`).
- `SDD/tasks/README.md`: the fixed index (below).

Numbers are permanent. Never renumber or reuse a number, even after a task is cancelled or superseded. The execution order lives in the README, not in the numbers.

Use `references/task-template.md` for every task file and for the README. The section order and table columns are **fixed**, identical in every task and in every run, so any task or README can be read the same way.

How to fill each task depends on its source:

- **Derived**: full What / Why / How. "Planning decisions" says "Fully determined by the Approved specs listed in Sources; no options were offered."
- **Open, answered**: full What / Why / How; "Planning decisions" holds the options table for each question (exact options in order, recommended row and chosen row marked).
- **Open, "Not decided yet"**: status **Not approved**. What and Why are filled; "How" says "Not decided yet. To be planned once the open questions are approved."; the options table keeps "Not decided yet" as the choice and names the recommended option; acceptance criteria include only criteria that hold whatever the choice is, else "To be defined once the decision is approved."
- **Blocked**: What and Why are filled; "How" says "Blocked: to be planned once <blocker> is resolved." Name the exact spec, task, or external item.
- **A task that needed more than one question**: one table per question, labeled Q1, Q2.

Never invent a step, a number, a name, an option, or a choice that the specs or the user did not give.

### Phase 5: Self-check before presenting

Verify every file against `references/quality-checklist.md` and fix problems silently. Then give the user a short summary: how many tasks, the folder tree, tasks by status (Ready / Blocked / Not approved), the execution order, the pending and blocked list with what each waits for, the spec changes made, and the coverage result.

Run the checker when it is available (`spec-driven-development/scripts/sdd_check.py`, installed next to this skill): from the project root run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py linkify`, then `check`. Fix every reported error in the files you wrote before presenting; clickable references and the rules are verified by `check`, not by eye. See `references/linking.md`. If the script is not available, verify links and rules manually against the quality checklist.

## Execution gate

A task may be started only when its Status is **Ready**. A task is Ready only if all of these are true:

- every decision it relies on is Approved (no "Not decided yet", no open questions);
- its Blockers section says "None";
- every task it depends on is Done, or its work is explicitly allowed in parallel by the README order;
- its `Touches` is filled (paths or modules, or "None"), so parallel work can be checked;
- its acceptance criteria are complete and checkable within the approved verification policy: production builds, type checks, lint/format, and manual/runtime checks when an approved TDR removes automated testing (never hidden tests, fixtures, or test evidence).

If any item is false, the status is Not approved or Blocked, and nothing in the task is started, not even the parts that look clear. Say this plainly to anyone asking to start such a task and offer to resolve what is missing.

## Pausing mid-step

The user may need to stop before the step is finished (a new session, a break, limited context). Nothing is written until the confirmation, so unsaved answers would be lost. Mention once, at the start of Phase 2, that they can say "stop and save" at any time.

When the user wants to stop before the confirmation:

1. Ask one choice question: A) Save what we decided so far, then stop (Recommended); B) Stop without saving (the interview for this step restarts next time); C) Keep going; D) Not decided yet (treated as C).
2. If A: show the Phase 3 confirmation summary for the items decided so far and list every item not asked yet as pending. After the user confirms, write the files (Phase 4): decided items exactly as usual; every task whose planning questions were not asked becomes a task file with Status **Not approved**: What and Why filled when known; How: "Not asked yet. To be planned once the open questions are approved."; Open questions list each prepared question with its recommended option; Planning decisions: "Question (prepared, not asked yet)" with the options you would have offered and no choice; acceptance criteria only if they hold whatever the choice is.
3. Assumed defaults the user has not confirmed are never written as decisions. List them in `SDD/tasks/README.md` section 3 (Not approved and Blocked) under "Unconfirmed defaults".
4. Tell the user exactly what was saved and what was not, and that the next session continues from the pending list through "Approving pending decisions later".

## Updating an existing plan

When the user returns to a `SDD/tasks/` folder, or a spec changed since the plan was written:

1. Read `SDD/tasks/README.md`, the affected tasks, and the changed specs.
2. **Approve pending items**: re-ask the saved question as a choice (same options, recommendation first, plus "Not decided yet"; refresh the recommendation if the specs changed and say why), then update that task only: mark the choice, fill How and acceptance criteria, set status, set the date, and update the README (index, order, pending, coverage).
3. **Unblock**: when a blocking spec or task is resolved, re-check every task that listed it and move those that now pass the execution gate to Ready.
4. **Spec drift**: if a spec changed, find every task whose Sources include it, show what changes, and propose updates; do not edit tasks silently.
5. **Split or merge**: if a task proves too big, create new tasks for the pieces, set the old one to `Superseded by TASK-0XX, TASK-0YY`, link them both ways, and update the README. Never renumber.
6. **Status changes** (In progress, Done, Cancelled): change only when the user says so or when verified against the acceptance criteria, and update the README.

## Writing principles

- **One problem:** one outcome per task; split rather than list.
- **No assumptions:** every line of How traces to an Approved spec, existing code, or a recorded user choice. If it cannot, it is a question.
- **What, Why, How:** What is the outcome (not the activity); Why names the PRD/TDR/ARCH/DB/design item that demands it; How is the ordered concrete work, using the exact paths, names, tables, tokens, and conventions of the specs.
- **Traceable:** every task lists its Sources; every Approved spec item is covered by at least one task or is explicitly out of scope in the README.
- **Verifiable:** acceptance criteria are Given/When/Then, checkable by someone with no extra context through a build/type-check/lint/format command or concrete manual/runtime steps (never automated tests when an approved TDR removes testing), with numbers and units, and cover the normal case, the boundary, and the failure case.
- **Explicit blockers:** every task states its blockers or "None". A blocker names the exact item and what is needed to clear it.
- **Stated once:** a rule or number lives in its spec; tasks link to it and never restate it in a way that could drift.
- **Specs stay the source of truth:** if a task reveals a spec problem, fix the spec through its owner's rules, then plan the task.
- **Faithful record:** the options tables show exactly what was offered and chosen; never edit them to look tidier.
- **Small and ordered:** prefer many small tasks with a clear order and dependency list over a few large ones.

## Changing decisions later

Do not edit history. When a task's decision changes, create a new task with the new plan, set the old one to `Superseded by TASK-0XX`, link both ways, and update the README. Cancelled tasks keep their number and stay in the index with status Cancelled and a one-line reason.

After any change, keep the project in sync: run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py impact <old ID>` to list every record that references the old decision, show that list to the user, and either update the dependents through their own skills or record them as pending. Never leave stale references silently. When this skill runs under the `spec-driven-development` skill, the change flow there performs the downstream updates.

## Stage approval rules (v2 process, owner directions D-05 / N-03)

- The written-answer gate applies to each decision, but **major stages are approved once per deliverable**, not per question, per record, or per routine action. Record the owner's written answers as given and request a written stage approval when the package is submitted (Business Analysis, Product Design visual review, Engineering Planning & Technical Specifications).
- **Product Design is an independent stage** after Business Analysis approval. **Engineering studies may run in parallel** with visual review, provided the engineering approval required before implementation is not bypassed.
- While a stage approval is pending, write proposed decisions as `Not approved` with their options, recommendation, owner, and verification. Never write `Approved` without the owner's recorded written answer.
- **Traceability and reuse:** link the v1 baseline or superseded decisions, classify affected parts as Reuse, Adjust, Remove, or New, and reuse healthy components and specs instead of rebuilding everything.
- **Measurement:** record actual time, tokens, cost, and rework separately where possible (human, AI, tool, total) in the project's measurement log.
- Stop and ask before moving from one major stage to the next, and run `sdd_check.py check` (0 errors) before advancing.
