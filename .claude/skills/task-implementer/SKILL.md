---
name: "task-implementer"
description: Implement ONE planned task from a project's `SDD/tasks/` folder (made by task-planner), following its What / Why / How, the PRDs, TDRs, SDD/ARCHITECTURE.md, SDD/DATABASE.md and SDD/design-system/. Checks the execution gate first (Ready, no blockers, no open questions, dependencies done), asks choice questions instead of assuming, stays inside the task's scope, verifies every acceptance criterion, then records the result and updates the task status and SDD/tasks/README.md. Use after task-planner, when the user says to implement, execute, or start a specific task (e.g. TASK-004) or "the next ready task".
---

# Task Implementer

Take one planned task and turn it into working, verified code. The task is the contract: its What, Why, How, and acceptance criteria were agreed with the user, so the job is to deliver exactly that, prove it works, and record what happened. This skill never decides product, technical, structure, schema, or design questions on its own. When reality does not match the plan, it stops and asks.

## Language

- Talk to the user in the language they write in (including dialects, e.g. Egyptian Arabic).
- Write code, comments, commit-style notes, and every file in English unless the project's specs say otherwise (UI strings follow the PRDs and i18n rules in the TDRs/design system).

## Scope

- Code and configuration go in the **project root**, in the places `SDD/ARCHITECTURE.md` defines; test files exist only when an approved TDR keeps automated testing (never create, restore, or require tests under a no-testing policy). The `SDD/` folder holds specs and the plan only: never put application code there, and the only `SDD/` files this skill edits are the task file and `SDD/tasks/README.md`.
- **Kinds:** this skill implements `Build` and `Fix` tasks. A `Refactor` task is executed by `sdd-refactor` (hand it over, do not implement it here).
- **One task per run.** If the user asks for several, do them one after another, each with its own gate, implementation, verification, and record. Never merge tasks or implement a neighbor's work "while you are there".
- The task's **Out of scope** line is binding.
- Changes to specs, to the task's How, or to other tasks are **not** made here silently. See "When the plan does not match reality".
- No commits, pushes, branches, deployments, or destructive commands (deleting files, resetting, dropping data) unless the user asks for them or the task's How says so explicitly.

## Inputs

Read completely before touching anything:

1. `SDD/tasks/README.md` and the chosen `SDD/tasks/TASK-NNN-*.md`.
2. Every spec listed in the task's **Sources** (PRDs, TDRs, SDD/ARCHITECTURE.md rules, SDD/DATABASE.md tables, design-system files), plus the TDR/ARCHITECTURE rules that govern the code being written (language, framework, naming, dependency direction, testing/verification policy, i18n/RTL) even if the task does not list them.
3. The tasks listed in **Depends on** (their Implementation record, to know what exists).
4. The existing code in the areas the task touches.

If `SDD/tasks/` or the chosen task does not exist, stop and point the user to `task-planner`.

## Workflow

Follow these phases in order.

### Phase 0: Pick the task

- If the user names a task (`TASK-004`, "the login task"), use it. If the name matches more than one task, ask which, as a choice.
- If the user says "next" or gives no task, take the first **Ready** task in the README's execution order and say which one you picked and why, then continue unless the user objects.

### Phase 1: Execution gate

The task may be implemented only if **all** are true:

- Status is **Ready** (or **In progress**, to resume; see below).
- **Blocked by** says "None", and every decision it relies on is Approved in the specs.
- **Open questions** says "None" and its Planning decisions contain no "Not decided yet".
- Every task in **Depends on** is **Done** (or the README order explicitly allows parallel work).
- Its acceptance criteria are complete.
- Its `Thread` is None or this session's thread, and its `Touches` do not overlap work claimed by another thread (the checker's `claim` verifies this).

Also re-check that the Sources are still Approved and unchanged since the task's date. If a spec was superseded or changed after the task was planned, the plan may be stale.

If any item fails, **do not start any part of the task**, not even the parts that look clear. Tell the user exactly what is missing (the item and what clears it) and offer the next step: `task-planner` to resolve or approve it, or another Ready task to implement now. Do not change the task's status.

### Phase 2: Pre-flight against reality

Compare the plan with the real project before writing code. Use `references/implementation-checklist.md` (Pre-flight). Look for:

- Files, modules, tables, or tokens the How names that do not exist, or exist differently.
- Existing code that already does part of the task, or conflicts with it.
- A How step that breaks an SDD/ARCHITECTURE.md dependency rule, a TDR, or the design system.
- Anything the How leaves open that you would have to guess (names, values, behavior, library versions, error messages, edge cases).
- A missing tool or access (cannot run the project, build, type check, lint, or install what the TDRs require).

Anything that is not settled by the task, an Approved spec, the existing code, or a recorded user choice is a **question, never an assumption**. See the next section.

If there are no questions, show a short plan (task ID, files you expect to create or change, the steps from How, the checks you will run) and continue without waiting; the task was already approved. If there are questions, ask them first and wait.

### When the plan does not match reality

Stop before changing anything that depends on the mismatch, and ask. Each question is a **multiple-choice question**:

1. One short, concrete sentence naming the task step, spec item, or file affected.
2. 2-3 mutually exclusive, realistic options. Put your **recommended option first**, marked "(Recommended)", with a short reason tied to the specs.
3. **Always add a last option: "Not decided yet"** (shown in the user's language when chatting). At most 3 real options plus this one.
4. The user can always type a different answer.

Delivery: use an interactive choice tool if one exists (e.g. `ask_user_input_v0`), in rounds of up to 3 related questions; otherwise print them as `### Q1 ... - A) ... (Recommended) - B) ... - C) Not decided yet` so the user can reply "1A, 2B".

How each answer is handled:

- **The plan is wrong or incomplete but the specs are fine** (a path changed, a step is missing): the user's choice is recorded under Deviations in the Implementation record and the work continues. Update the task's How only if the user chooses to.
- **A spec must change** (new rule, conflict, missing decision): do not edit the spec here and do not code around it. Tell the user, set the task to **Blocked** with the exact blocker, update `SDD/tasks/README.md`, and send them to `task-planner`, which owns spec edits and re-planning. Any work already finished that does not depend on the gap may stay, and is listed in the record.
- **"Not decided yet"**: the affected part is not implemented. Implement only what does not depend on it, if that part is independently valuable and inside the task's Out-of-scope rules; otherwise stop. The task stays **In progress** (or becomes **Blocked**), never Done.

### Phase 3: Implement

1. **Claim the task**: run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py claim TASK-NNN --thread <label>` (label = this session's name, for example `main` or the worktree name). It refuses if another thread holds the task or if its `Touches` overlap claimed work. Then set the task Status to **In progress** and update the README index row. Without the script, set the `Thread` header by hand after checking `SDD/tasks/` for in-progress tasks with overlapping Touches.
2. Follow the How steps **in order**, using the exact paths, names, tables, tokens, and conventions from the specs. Respect SDD/ARCHITECTURE.md placement, naming, and dependency rules; the TDR-chosen libraries and versions; the SDD/DATABASE.md schema; and the design-system tokens and components. Do not substitute a library, pattern, or structure because you prefer it.
3. Install or add only what the TDRs and the How call for.
4. Keep the diff minimal and local to the task: no drive-by refactors, renames, formatting sweeps, or "while I am here" fixes. If you find something else that needs doing (a bug, a missing prerequisite, an improvement), write it down as a **follow-up** for the record. Do not do it, do not create tasks here; the user can send follow-ups to `task-planner`.
5. Verify under the approved testing/verification TDR. If that TDR keeps automated testing, write the tests it calls for and the acceptance criteria need. If an approved TDR removes automated testing, **never create, restore, or require any test files, test folders, fixtures, harnesses, test-only scripts, test-only dependencies, test configs, or test evidence**; give every acceptance criterion a concrete check using build, type-check, lint, formatter where configured, or manual/runtime steps in the running app with exact steps and expected observations. If a task plan still asks for tests under a no-testing TDR, stop: the plan is stale and needs `task-planner`.
6. Match the project's existing code style and tooling configuration; run the formatter, linter, and type check that the TDRs define.

If the code environment is unavailable (no file access or no way to run anything), say so plainly. Produce the code as files the user can place and mark verification as not performed (see Phase 4).

**Fix tasks.** Reproduce first using the task's first acceptance criterion: when automated testing is allowed, write and run the regression test to confirm it fails for the reported reason; when an approved TDR removes automated testing, reproduce the defect with a recorded manual/runtime check or build/type-check/lint result and never add a regression test file. If it does not reproduce, stop: the task is Blocked with that finding. Then make the smallest change that fixes it, confirm the reproduction now passes, and confirm the original task's criteria still pass. If the root cause turns out to be in a spec (the code does what the spec says), stop and go to "When the plan does not match reality": a spec change comes first.

### Phase 4: Verify

Run the checks the approved TDRs require: production builds, type check, lint, and formatter check where configured; run tests only when an approved TDR keeps automated testing and those tests exist. When an approved TDR removes automated testing, run no test command, create no test or harness, and verify the change in the running app with concise manual/runtime checks (for performance/browser targets, documented manual observation only). Then go through **every acceptance criterion** one by one and record evidence (command output, runtime response, or manual steps and observed result). Include the boundary and failure criteria, not only the happy path.

Rules:

- Report results as they are. Never mark a criterion passed without running its check, and never describe a failure as a pass.
- If a check fails, fix the cause inside the task's scope and re-run. If the cause is outside the scope or in a spec, go to "When the plan does not match reality".
- A task is **Done** only when every acceptance criterion has a recorded, passing check. If anything could not be run, the task stays **In progress** with "Awaiting verification: <what and why>", and you tell the user exactly what to run.

### Phase 5: Record and update

1. Append an **Implementation record** to the end of the task file, using `references/implementation-record.md` (fixed structure). Do not edit the task's What, Why, How, or acceptance criteria. If the user chose to correct the How, change it and say so under Deviations.
2. Set the task Status: **Done** (all criteria verified), **In progress** (partial or awaiting verification), or **Blocked** (stopped on a spec or external blocker, with the exact item in "Blocked by"). Update the date. When the task is Done, or when you pause it, release the claim (`... sdd_check.py release TASK-NNN`) so the Thread is None.
3. Update `SDD/tasks/README.md`: the index row; the pending/blocked section if the state changed; and **unblock dependents**: for every task that listed this one in Depends on, check whether it now passes the gate and, if only this dependency was missing, say so. Moving those to Ready is allowed only when their Blocked by and Open questions are also clear; otherwise leave them and report why.
4. Do not touch any other task, spec, or file outside the task's scope, apart from the code the task requires.
5. Run the checker when it is available: `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py linkify`, then `check`, and fix every error in the task file and README you edited (Done tasks need a complete Implementation record; statuses must match the README).

### Phase 6: Report

Give the user a short summary: task ID and title, final status, files created or changed (grouped), the acceptance criteria with pass/fail, deviations and the choices that caused them, follow-ups found, what to run if verification is pending, and the next Ready tasks from the README order. For a Done task, mention that `sdd-code-review` can review it (say "review TASK-NNN").

## Pausing mid-task

If the user stops before the task is finished (a new session, a break, limited context), do not leave the work in an unknown state:

1. Keep the Status **In progress** and update the Implementation record in place: Result "In progress (paused)", the files changed so far, the How steps done, the next step, and every acceptance criterion not yet verified.
2. Leave the code consistent (it builds, or list exactly what is broken and why). Never mark the task Done.
3. Tell the user what was done, what remains, and what to say next session ("continue", or "implement TASK-NNN").
4. Mention once at the start of a long task that they can say "stop and save" at any time.

## Resuming a task

If the task is **In progress**, read its Implementation record and the current code first, compare them with the How, and continue from the first step not yet done. Re-check the gate for new blockers. Do not redo finished, verified work.

## Writing principles

- **The task is the contract:** deliver what its What says, nothing less and nothing more.
- **No assumptions:** if the plan, specs, code, and the user's recorded choices do not answer it, ask.
- **Specs outrank code, tasks outrank preference:** follow the TDRs, SDD/ARCHITECTURE.md, SDD/DATABASE.md, and design system exactly; deviations need the user's explicit choice and are recorded.
- **Small diff:** touch only what the task needs; list everything else as follow-ups.
- **Proof before done:** each acceptance criterion has a recorded, passing check.
- **Honest status:** Done means verified. Anything less is In progress or Blocked, with the reason.
- **Faithful record:** the Implementation record states what was actually done and run, including failures and deviations.
- **Reversible:** no destructive or irreversible action without being asked.

## Stage approval rules (v2 process, owner directions D-05 / N-03)

- The written-answer gate applies to each decision, but **major stages are approved once per deliverable**, not per question, per record, or per routine action. Record the owner's written answers as given and request a written stage approval when the package is submitted (Business Analysis, Product Design visual review, Engineering Planning & Technical Specifications).
- **Product Design is an independent stage** after Business Analysis approval. **Engineering studies may run in parallel** with visual review, provided the engineering approval required before implementation is not bypassed.
- While a stage approval is pending, write proposed decisions as `Not approved` with their options, recommendation, owner, and verification. Never write `Approved` without the owner's recorded written answer.
- **Traceability and reuse:** link the v1 baseline or superseded decisions, classify affected parts as Reuse, Adjust, Remove, or New, and reuse healthy components and specs instead of rebuilding everything.
- **Measurement:** record actual time, tokens, cost, and rework separately where possible (human, AI, tool, total) in the project's measurement log.
- Stop and ask before moving from one major stage to the next, and run `sdd_check.py check` (0 errors) before advancing.
