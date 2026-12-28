# Task and README templates (fixed structure)

Section order and table columns below are fixed. Never rename, reorder, add, or drop sections or columns, so every task and every README reads the same way in every run.

## Task file: `SDD/tasks/TASK-001-short-slug.md`

````markdown
# TASK-001: <Outcome, stated as one problem solved>

- **Status:** Ready | Blocked | Not approved | In progress | Done | Superseded by TASK-0XX | Cancelled
- **Date:** YYYY-MM-DD
- **Feature:** FEAT-001 (or "None (project-wide)")
- **Kind:** Build | Fix | Refactor
- **Depends on:** TASK-0XX, TASK-0YY (or "None")
- **Blocked by:** exact item and what clears it (or "None")
- **Sources:** PRD-0XX, TDR-0XX, ARCH-0XX, DB-0XX / table names, design-system file or token group; for Fix and Refactor also the TASK it comes from (or "None")
- **Touches:** paths or modules this task will create or change, from the ARCHITECTURE.md placement rules, comma-separated (or "None")
- **Thread:** None

## What
One sentence: the single outcome this task delivers. No "and" joining two outcomes.

**Out of scope:** what this task deliberately does not do (and which TASK covers it, if any).

## Why
Which spec items require this and what breaks or stays missing without it. Link the sources; do not restate their rules in a way that could drift. 2-4 sentences.

## How
Ordered, concrete steps using the exact paths, names, tables, tokens, and conventions from the Approved specs.
1. ...
2. ...
(Blocked / Not approved tasks: "Blocked: to be planned once <blocker> is resolved." or "Not decided yet. To be planned once the open questions are approved.")

## Acceptance criteria
- **Given** <state>, **When** <action>, **Then** <observable result>.
(Cover the normal case, the boundary, and the failure/edge case. Numbers carry units. When an approved TDR removes automated testing, criteria are checked by build/type-check/lint/format commands and concrete manual/runtime steps recorded in the Implementation record; never ask for tests, test files, fixtures, test evidence, or a test suite.)

## Blockers
- <exact spec / task / external item> : <what is needed to clear it>
(Or "None".)

## Open questions
- <question> : recommended: <option> (see Planning decisions)
(Or "None".)

## Planning decisions
Derived tasks: "Fully determined by the Approved specs listed in Sources; no options were offered."
Open tasks: one block per question.

**Q1:** <the question exactly as asked>

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | <option text> | ✅ | ✅ |
| B | <option text> | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen. (or **Not approved**: Not decided yet; recommended option A.)

## Spec changes
Specs edited because of this task, e.g. "PRD-012 supersedes PRD-004: <one-line reason>". Or "None".
````

The planner stops at "Spec changes". Once a task is implemented, `task-implementer` appends one more section, `## Implementation record`, at the end of the file. It is absent until then, and the planner never writes or edits it.

## README: `SDD/tasks/README.md`

````markdown
# Tasks

How to read: each task is one problem, planned as What / Why / How. A task may start only when its Status is Ready (see "Execution gate"). Numbers are permanent; the execution order is in section 2.

## 1. Index
| ID | Title | Feature | Status | Depends on | Blocked by | Sources | Summary |
|---|---|---|---|---|---|---|---|
| TASK-001 | <title> | FEAT-001 | Ready | None | None | PRD-001, TDR-002 | <one line> |

## 2. Execution order
One group per feature, in dependency order. Inside a feature, waves of tasks; tasks in the same wave can run in parallel only if their `Touches` do not overlap (the checker's `parallel` command verifies this).

**FEAT-001** (<feature name>)
Wave 1: TASK-001
Wave 2 (parallel, disjoint Touches): TASK-002, TASK-003

Cross-feature dependencies are written as `Depends on` task IDs, and the dependent feature's Depends on lists the other feature.

## 3. Not approved and Blocked (pending)
| Task | State | Waiting for | Open question | Recommended |
|---|---|---|---|---|
| TASK-005 | Not approved | decision | <question> | <option> |
| TASK-006 | Blocked | TDR-007 (Not approved) | | |

## 4. Spec coverage
| Spec item | Covered by | Notes |
|---|---|---|
| PRD-001 | TASK-004 | |
| ARCH-003 | TASK-001 | |
| SDD/design-system/tokens | None | Out of scope: <reason> |

## 5. Spec changes made during planning
| Date | Spec file | Change | Reason | Triggered by |
|---|---|---|---|---|
| YYYY-MM-DD | PRD-012 supersedes PRD-004 | <change> | <reason> | TASK-007 |
(Or "None".)

## 6. Execution gate
A task is Ready only if every decision it relies on is Approved, its Blocked by is "None", its dependencies are Done (or allowed in parallel by section 2), and its acceptance criteria are complete. Otherwise nothing in it is started.

## 7. Out of scope / later
- <item and reason>
````

## Field notes

- **Feature:** the feature the task belongs to. `None (project-wide)` only for work that belongs to no feature; prefer a foundation feature for shared setup.
- **Kind:** `Build` (from specs), `Fix` (a bug or a review finding), `Refactor` (behavior-preserving structure change).
- **Touches:** derived from `SDD/ARCHITECTURE.md` (placement rules, domain map). Never guessed: if the architecture does not say where the work goes, that is an open question. Two tasks may run at the same time only if their Touches do not overlap and neither depends on the other.
- **Thread:** `None` while planned. A thread that starts the task sets its name (checker `claim`), and it is cleared when the task is Done or paused.
- **Verification policy:** when an approved TDR removes automated testing, `How`, `Touches`, and `Acceptance criteria` never mention test files, test folders, fixtures, harnesses, test-only scripts/configs, or evidence folders; the plan uses production builds, type checks, ESLint, Prettier where configured, and manual/runtime checks in the running app recorded in the Implementation record. Failed or not-run required checks block `Done`.
