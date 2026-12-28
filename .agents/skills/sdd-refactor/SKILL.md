---
name: "sdd-refactor"
description: "Behavior-preserving refactoring for projects built with the spec-driven development framework: executes a planned Refactor task (SDD/tasks) in small verified steps, following SDD/ARCHITECTURE.md, without touching public APIs, schema, tokens or specs, and without mixing in fixes. Use when the user says refactor, or when a review finds a structure problem and a Refactor task is Ready."
---

# SDD Refactor

Improve the structure of the target code without changing what it does, as a planned task, inside the framework's rules.

## Language

Talk to the user in the language they write in. Code, comments, and files are in English.

## How a refactor enters the framework

A refactor is a **task** (`Kind: Refactor`), so it is planned, claimed, verified, and recorded like any other. This skill **executes** a Refactor task; it does not plan one.

- The user says `refactor: <target and problem>` (or a review recommends it). The `spec-driven-development` skill sends it to `task-planner`, which writes the Refactor task (light planning: What, Why, How, acceptance criteria, Touches).
- This skill then runs on that task (`refactor TASK-NNN`). If asked to refactor with no task, stop and say a Refactor task is needed first, and how to get one (`refactor: ...`). Do not refactor ad hoc.

## Inputs

Read the task file (What, Why, How, Acceptance criteria, Touches, Sources), the `SDD/ARCHITECTURE.md` rules for the paths involved (target placement, naming, dependency matrix), and the code in the task's Touches. Nothing else unless needed.

## Gate

Start only if the task is **Ready** (or In progress, to resume), its Blocked by is None, it has no open questions, and its dependencies are Done. Otherwise stop and say what is missing. Claim the task (`python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py claim TASK-NNN --thread <label>`); it refuses if another thread holds it or its Touches overlap claimed work.

## Before changing anything

- Get a green verification baseline using the checks the approved TDRs require: production builds, type check, lint, and formatter check where configured, plus concise manual/runtime checks in the running app. If the approved TDR keeps automated testing, run the full relevant test suite and record the test count, and write characterization tests only if the TDR keeps tests and none cover the code; if an approved TDR removes automated testing (e.g. GeoWathiq [TDR-045](../../../SDD/tdrs/TDR-045-no-automated-testing-policy.md)), never write tests, fixtures, harnesses, or test evidence - record manual/runtime and build-check observations of current behavior instead and use them as the baseline.
- Confirm the target structure satisfies `SDD/ARCHITECTURE.md`. If the refactor would need a rule changed, stop: that is a spec change, handled first through the change flow.
- Follow the project's existing patterns and conventions; do not import new ones.

## Constraints

- Behavior is fixed: same inputs, same outputs, same side effects. Public APIs (exported signatures, routes, CLI flags), the database schema, and design-system tokens stay unchanged. Specs are never edited here.
- No bug fixes or features mixed in. If you find a bug, note it as a follow-up (it becomes a Fix task) and leave it.
- Touch only the paths in the task's Touches. If the refactor needs more, stop and ask: the task is updated through `task-planner` first.
- Work in small steps and re-run the required checks after each (build/type-check/lint/format and manual/runtime checks; tests only if the approved TDR keeps them). If a step breaks a check or changes observed behavior, revert it rather than editing the check.
- Prefer fewer, meaningful changes over a large diff. Stop when the remaining changes are taste.

## Verify

Production builds, type checker, lint/format, and (only if the approved TDR keeps automated testing) the full test suite pass with the same test count as the baseline; when an approved TDR removes automated testing, the recorded manual/runtime checks and build checks pass with unchanged behavior and no tests were created. Check each acceptance criterion of the task and record the evidence. Done only if every criterion passes.

## Record and report

1. Append an `## Implementation record` to the task file (same structure as `task-implementer`: Started/Finished/Result, Files, Verification, Deviations, Follow-ups), and add a before/after line: files, lines, longest function or maximum nesting.
2. Set the task Status (Done only when verified; otherwise In progress or Blocked with the reason), update `SDD/tasks/README.md`, release the claim (`... sdd_check.py release TASK-NNN`), then run the checker (`linkify`, then `check`) and fix errors in the files you edited.
3. If the user stops mid-task, save progress the same way `task-implementer` does (partial record, consistent code, release the claim).
4. Report briefly:

```
Refactor: <target> (TASK-NNN)
- <change> (path:line) - why it helps
Before/after: <files, lines, longest function or max nesting>
Checks: build/typecheck/lint/format <results>; manual/runtime checks <results>; tests only if the approved TDR keeps them (<n> passing, unchanged, +<m> characterization)
Noticed, not changed: <bugs or risky areas found> (candidates for Fix tasks)
```
