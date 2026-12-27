# Spec-Driven Development Steps

The order is mandatory: each step builds on the previous step's output, and no step starts until the previous one is approved.

```
PRDs → TDRs → Database Design → Design System → Architecture → Tasks → Implementation
```

## At a glance

| # | Step | Skill | Output | ID prefix | Writes code? |
|---|---|---|---|---|---|
| 1 | Epics, features + PRDs | `prd-writer` | `SDD/epics/` (optional), `SDD/features/`, `SDD/prds/` | `EPIC-001`, `FEAT-001`, `PRD-001` | No |
| 2 | TDRs | `tdr-writer` | `SDD/tdrs/` | `TDR-001` | No |
| 3 | Database Design | `database-designer` | `SDD/DATABASE.md` | `DB-001` | No |
| 4 | Design System | `design-system-builder` | `SDD/design-system/` | `DS-001` | No |
| 5 | Architecture | `architecture-builder` | `SDD/ARCHITECTURE.md` | `ARCH-001` | No |
| 6 | Tasks | `task-planner` | `SDD/tasks/` | `TASK-001` | No |
| 7 | Implementation | `task-implementer` (Build, Fix), `sdd-refactor` (Refactor) | code + updates to `SDD/tasks/` | `TASK-001` | **Yes** |
| any | Code review | `sdd-code-review` | a report in chat (read-only) | - | No |
| any | GitHub tracker | `sdd-github-tracker` | issues and sub-issues on GitHub, `SDD/tracker.md` | - | No |

Project layout (everything the process produces lives in one folder, `SDD/`; the code lives at the project root):

```
project-root/
├── SDD/                     # specs and plan only: no application code
│   ├── README.md            # project map: links to everything (index table is generated)
│   ├── epics/               # step 1 (optional): README.md + EPIC-NNN-slug.md
│   ├── features/            # step 1: README.md + FEAT-NNN-slug.md
│   ├── prds/                # step 1: README.md + PRD-NNN-slug.md
│   ├── tdrs/                # step 2: README.md + TDR-NNN-slug.md
│   ├── DATABASE.md          # step 3
│   ├── design-system/       # step 4: README.md, tokens.md, components.md, ...
│   ├── ARCHITECTURE.md      # step 5
│   ├── tasks/               # step 6: README.md + TASK-NNN-slug.md
│   └── tracker.md           # GitHub tracker settings (only if used)
├── AGENTS.md  CLAUDE.md     # rules for any agent working in the project
└── src/ ...                 # step 7: the code, laid out as SDD/ARCHITECTURE.md says
```

## General rules

- Steps 1-6 produce Markdown files only. Step 7 is the only step that writes code.
- Each decision lives in its own record (or its own row in a decision log) and has an ID, Status, Date, and Related links.
- Every question is asked as a choice: 2-3 real options, the recommended one first, plus a last option, `Not decided yet`. The options offered and the option chosen are recorded in the file.
- A changed decision is recorded as a new decision; the old one is marked `Superseded by ...`, and a past decision's history is never rewritten.
- Numbers are permanent: never renumber or reuse an ID.
- Anything not yet decided is recorded as `Not decided yet` (status `Not approved`) or `Blocked`, and nothing may be built on it. A recommended option is never treated as a decision.
- No assumptions: whatever is not stated in an approved spec or confirmed by the user becomes a question.
- Moving to the next step requires the current step's decisions to be `Approved` (or clearly recorded as `Not approved` / `Blocked` with the reason).
- Language: the skills talk to you in your language; every file is written in English unless you ask otherwise.
- A big project is split into **epics** (`EPIC-NNN`, optional), **features** (`FEAT-NNN`), and **tasks** (`TASK-NNN`). Optionally it is mirrored to GitHub as issues and sub-issues (see "GitHub tracking"). Features Each feature has its own lifecycle (`Planned later -> Specifying -> Designing -> Planning -> Building -> Done`), and only the current feature's work is specified, designed, planned, and built in a session. Every PRD and task names its feature.
- **No ad hoc changes.** Every code change is a task (Build, Fix, or Refactor); every spec change is a new decision. Bugs and issues are triaged first, then routed.
- **No automated testing when the project's approved TDR says so.** No test folders, files, fixtures, harnesses, test-only scripts, test-only dependencies, test configs, or test evidence may be created or required; verification uses production builds, type checks, ESLint, Prettier where configured, the checker and Markdown review for specs/docs, and concise manual/runtime checks in the running app recorded in the task Implementation record. A failed or not-run required check blocks `Done`; performance and browser targets are checked by documented manual observation only. Historical test records stay as history and never gate active work.
- Parallel work uses separate threads in separate git worktrees on tasks with disjoint `Touches`; spec work is serialized.
- Everything the process produces lives in `SDD/` (including `SDD/product-design/` and `SDD/engineering-plan/`). Application code never goes there; it goes at the project root.
- **Product Design is independent** after Business Analysis approval: it keeps visual identity, design system, and healthy components, updates affected parts only, and delivers an interactive HTML prototype for visual review with its own recorded approval.
- **Engineering may run in parallel with visual review:** TDRs, database, design system, architecture, and task planning may proceed while visual review is open; the engineering approval gates implementation and is never bypassed.
- **Traceability and reuse:** preserve links to v1 and earlier work, classify affected parts as Reuse, Adjust, Remove, or New, and reuse healthy components instead of rebuilding.
- **Measurement:** record actual time, tokens, cost, and rework separately for human, AI, tool, and total where possible.

- Every reference to another record is a clickable relative link (`PRD-004`, `TDR-002`, `DB-006`, `DS-012`, `ARCH-003`, `TASK-005`), so one click reaches the target. Single-file specs carry an anchor per decision-log row.
- **Stage approvals, not per-question approvals:** record written owner answers as decisions as they are given, and request one written approval per major stage/deliverable (Business Analysis, Product Design visual review, Engineering Planning & Technical Specifications). Stop and ask before moving from one major stage to the next, not for every question, record, or routine action.
- Work can pause anywhere. The files are the state: a new session only needs the project folder and the word "continue". Saying "stop and save" mid-step saves the decisions made so far and records the questions not yet asked as `Not approved`.
- The business does not have to be known all at once. The steps run on the PRDs that exist; areas not specified yet are listed as "Planned later", and new requirements are added later through the addition flow.
- Everything stays in sync: when a record changes, everything that references it is found (impact analysis) and updated through its own skill, in step order. Nothing downstream is left pointing at a superseded decision.
- No conflicts: the specs and tasks are checked against each other (mechanically by the checker script, and semantically by the audit) at every step boundary and before implementation starts. A conflict is resolved by a new decision, never by silently picking one side.
- Rules are verified, not trusted: after every step the checker (`spec-driven-development/scripts/sdd_check.py check`) must report 0 errors before the next step starts.

## Statuses

| Applies to | Statuses |
|---|---|
| PRD, TDR, DB, DS, ARCH decisions | `Approved`, `Not approved`, `Blocked`, `Superseded by ...`, `Rejected` (TDRs also `Deprecated`) |
| Tasks | `Ready`, `Not approved`, `Blocked`, `In progress`, `Done`, `Superseded by ...`, `Cancelled` (kinds: `Build`, `Fix`, `Refactor`) |
| Features | `Planned later`, `Specifying`, `Designing`, `Planning`, `Building`, `Done`, `Cancelled`, `Superseded by ...` |
| Epics | `Planned later`, `Active`, `Done` (all its features Done), `Cancelled`, `Superseded by ...` |

---

## 1. Create the features and PRDs

**Goal:** Split the product into features, then define each feature's behavior without any technical decision.

**Inputs:** The business description and user requirements (it may be partial; one feature at a time).

**Outputs:**
- `SDD/features/FEAT-001-slug.md` (one file per feature) and `SDD/features/README.md`.
- `SDD/prds/PRD-001-slug.md`, `PRD-002-...` (one decision per file), each with a `Feature:` field, and `SDD/prds/README.md` as the index of every decision, its status, and the pending (`Not approved`) list.

**Each PRD contains:** Status, Date, Feature, Related, Context, Options offered and your choice, Decision, Consequences, Acceptance criteria (Given/When/Then).

**Feature lifecycle** (advanced by the checker, which verifies each gate):

| Status | Gate to enter it |
|---|---|
| Planned later | none (named, not specified) |
| Specifying | none |
| Designing | at least one PRD, all Approved |
| Planning | no related TDR/DB/DS/ARCH decision Not approved |
| Building | at least one task, none Not approved |
| Done | every task Done |

**Gate:** The feature's PRDs are `Approved` (project-wide PRDs too).

**Tool:** `prd-writer`.

---

## 2. Create the TDRs

**Goal:** Choose the technologies and stack that will implement the PRDs.

**Inputs:** All approved PRDs.

**Outputs:**
- `SDD/tdrs/TDR-001-slug.md`, `TDR-002-...` (one technical decision per file).
- `SDD/tdrs/README.md` as the index of statuses, the stack at a glance, the pending list, and deferred decisions.

**Each TDR contains:** Status, Date, Related, Context, Options offered and your choice, Decision, Options considered (pros and cons), Consequences, Verification, Revisit when.

**Gate:** All TDRs are `Approved`, and every deferred item is recorded as `Blocked` or `Deferred` in the README.

**Tool:** `tdr-writer`.

---

## 3. Create the Database Design

**Goal:** Turn the PRDs and TDRs into a complete data model.

**Inputs:** The approved PRDs + the approved TDRs.

**Outputs:**
- `SDD/DATABASE.md` (one single file).

**Required content:** Diagram, tables or collections, fields, relationships, enumerations, constraints, indexes, business rules and where they are enforced, lifecycle and retention, security and privacy, migrations and seed data (described, not created), and a decision log with `DB-001...` decisions.

**Gate:** All DB decisions are `Approved`, and every `Blocked` decision is recorded with its reason.

**Tool:** `database-designer`.

---

## 4. Create the Design System

**Goal:** Define the visual language and component rules that implement the approved product and technology decisions.

**Inputs:** The approved PRDs + the approved TDRs + the database design (for states, status labels, and storage constraints) + your design brief (style and colors).

**Outputs:**
- `SDD/design-system/README.md` with the file index, decision log, and pending list.
- `SDD/design-system/tokens.md` as the single source of truth for values.
- `SDD/design-system/colors.md`, `typography.md`, `spacing-and-layout.md`, `shape-and-elevation.md`, `motion.md`, and `iconography.md`.
- `SDD/design-system/components.md`, `accessibility.md`, `rtl-and-i18n.md`, and `framework-mapping.md`.

**Required content:** Design principles, primitive/semantic/component tokens, color and contrast, type, spacing and layout, shape and elevation, motion, iconography, component inventory and specs, accessibility, RTL and internationalization, framework mapping, and a decision log with `DS-001...` decisions.

**Gate:** All DS decisions are `Approved`, and every deferred item is recorded as `Not approved` or `Blocked`.

**Tool:** `design-system-builder`.

---

## 5. Create the Architecture

**Goal:** Turn the decisions into a file structure and enforceable dependency rules.

**Inputs:** The approved TDRs + the PRDs + the database design + the design system.

**Outputs:**
- `SDD/ARCHITECTURE.md` (one single file; frontend and backend each get their own section when the project has both).

**Required content:** Annotated folder tree, domain map (domain -> PRDs -> data in `SDD/DATABASE.md` -> module path -> key UI components), layers and dependency rules (matrix), module boundaries and public APIs, data-layer placement (entities, repositories, migrations, seeds, where each rule is enforced), design-system placement (tokens, theme, base components, RTL/i18n), naming conventions, cross-cutting concerns, where-does-X-go, enforcement, and a decision log with `ARCH-001...` decisions and their statuses. Names of tables, modules, and components must match `SDD/DATABASE.md` and the design system exactly.

**Gate:** All ARCH decisions are `Approved`, and every deferred decision is recorded as `Not approved` or `Blocked`.

**Tool:** `architecture-builder`.

---

## 6. Plan the Tasks

**Goal:** Break the approved specs into small, independent tasks, each planned as What / Why / How, so nothing is left to guess during coding.

**Inputs:** All approved specs: `SDD/prds/`, `SDD/tdrs/`, `SDD/DATABASE.md`, `SDD/design-system/`, `SDD/ARCHITECTURE.md`, plus any existing code.

**Outputs:**
- `SDD/tasks/TASK-001-slug.md`, `TASK-002-...` (one problem per task).
- `SDD/tasks/README.md` with fixed sections: index, execution order, Not approved and Blocked tasks, spec coverage, spec changes made during planning, execution gate, and out of scope.
- If planning exposes a missing, wrong, or conflicting spec, the affected spec is updated (with your approval, as a new decision that supersedes the old one) and the change is recorded in `SDD/tasks/README.md` and in the task that triggered it.

**Each task contains:** Status, Date, Feature, Kind (Build, Fix, Refactor), Depends on, Blocked by, Sources (the specs it comes from), Touches (paths or modules it changes), Thread (None until claimed), What (with Out of scope), Why, How, Acceptance criteria, Blockers, Open questions, Planning decisions, Spec changes.

**Rules:**
- Tasks are planned one feature at a time.
- One task = one problem. A large task is split into smaller tasks, each with its own What/Why/How and acceptance criteria.
- No assumptions in a task. Anything unclear is asked as a choice and decided together before it is written.
- Every approved spec item is covered by at least one task, or is listed as out of scope with a reason.
- Acceptance criteria and `How` steps must be verifiable without automated tests when the project's approved TDR says so: plans require build/type-check/lint/format checks and concrete manual/runtime checks, never test files, fixtures, test suites, test evidence folders, or test-only scripts. A Refactor task requires unchanged behavior verified by the same build/type-check/lint/format and manual checks; never "same test count".

**Gate:** Every task is `Ready`, or is `Not approved` / `Blocked` with the exact item that must be resolved. A task is `Ready` only when every decision it relies on is `Approved`, its blockers are `None`, it has no open questions, and its acceptance criteria are complete.

**Tool:** `task-planner`.

---

## 7. Implement the Tasks

**Goal:** Turn one planned task into working, verified code.

**Inputs:** One task from `SDD/tasks/` and the specs listed in its Sources, plus the existing code.

**Outputs:**
- The code and changes the task requires, at the project root in the places `SDD/ARCHITECTURE.md` defines (never inside `SDD/`), and nothing else. When the approved TDR sets a no-testing policy, no test files, fixtures, harnesses, test configs, or test evidence are created.
- An `Implementation record` appended to the task file (files changed, a pass/fail result for every acceptance criterion, deviations, follow-ups).
- The task status and `SDD/tasks/README.md` updated.

**Rules:**
- One task per run, and only when its status is `Ready` and every task in Depends on is `Done`. Otherwise nothing is started.
- Follow the task's How in order, and follow the TDRs, `SDD/ARCHITECTURE.md`, `SDD/DATABASE.md`, and the design system exactly.
- Stay inside the task's scope. Anything else found along the way is recorded as a follow-up, not done.
- If the plan does not match reality, stop and ask as a choice. If a spec must change, the task becomes `Blocked` and goes back to step 6; the spec is never edited during implementation.
- No commit, push, or deployment unless you ask for it.

**Gate (per task):** The task is `Done` only when every acceptance criterion has a recorded, passing check - command output for builds, type checks, lint/format, or concrete manual/runtime observations in the running app (or documented manual verification for specs/docs); when a no-testing policy applies, no test suite is run or created and test evidence is not required. A failed or not-run required check blocks `Done`. Otherwise it stays `In progress` or `Blocked` with the reason. When a task is `Done`, its dependents are re-checked and become `Ready` if nothing else blocks them.

**Tool:** `task-implementer`.

---


## Product Design (independent stage after Business Analysis)

**Inputs:** approved Business Analysis and PRDs, current design system, existing prototype/theme, TDR/PRD constraints.

**Outputs:** `SDD/product-design/README.md` (impact analysis classifying affected parts as Reuse / Adjust / Remove / New, visual-review submission and approval record) and `SDD/product-design/prototype/geo-wathiq-v2-prototype.html` (interactive visual review prototype). The design-system package (`SDD/design-system/`) holds the evolved visual language and component specs as proposed decisions.

**Gate:** visual review approved in writing by the business owner; pending records stay `Not approved`; implementation still waits for engineering approval.

## Engineering Planning & Technical Specifications

**Inputs:** approved PRDs, accepted Business Analysis, existing v1 specs and prototype.

**Outputs:** `SDD/tdrs/`, `SDD/DATABASE.md`, `SDD/design-system/`, `SDD/ARCHITECTURE.md`, `SDD/engineering-plan/` (README, `PROJECT-TECHNICAL-SPEC.md`, four feature technical specs, `IMPACT-ANALYSIS.md`, `DELIVERY-AND-OPERATIONS.md`, `ESTIMATES.md`, `MEASUREMENT.md`), and `SDD/tasks/`.

**Gate:** one written technical-owner approval for the Engineering Planning package; every technical decision is `Approved` or explicitly deferred/blocked; tasks are `Not approved` until their sources are approved and their own gate is met.

## After the steps

- Implementation starts only from the approved specs and a `Ready` task.
- Any requirements change goes back to the step that owns it and creates a new decision instead of editing the old one. The agent then finds everything that references the old decision and updates it in step order (PRD → TDR → Database Design → Design System → Architecture → Tasks), then re-plans the affected tasks: tasks whose sources changed are updated, `Done` tasks that no longer match are replaced by new tasks, and the old ones are marked `Superseded`.
- New requirements (a new feature, a business area that was "planned later") follow the same path: new PRDs first, then whatever they affect downstream, then new tasks.
- At any time, "status" shows where the project is, "audit" checks the specs and tasks against each other, and "continue" resumes from the first step that is not done.

## Bugs, issues, and changes

Nothing is fixed ad hoc. A reported problem is **triaged** first and then routed:

| It is... | Route |
|---|---|
| A defect (the spec says X, the code does Y) | Fix task: reproduce and record the failure scenario first (manual/runtime check or build/type/lint check), then the fix, then verification; no automated regression test when a no-testing policy applies |
| A spec gap, an unclear or conflicting spec | Change flow: a new decision that supersedes the old, then everything that depends on it |
| Behavior that matches the spec but the user wants it different | Change flow |
| A new requirement | Addition flow (new feature or new PRDs) |
| A structure or quality problem with no behavior change | Refactor task, executed by `sdd-refactor` |

`sdd-code-review` reviews a task, a feature, or a diff against the specs and routes each finding the same way.

## Parallel threads

Several agent sessions (threads) can work at the same time if they cannot step on each other: one git worktree per thread, tasks with disjoint `Touches` and finished dependencies (the checker's `parallel` command finds them), one claimed task per thread (`claim`), and spec work serialized in a single planning thread.

## GitHub tracking (optional)

With the GitHub CLI (`gh`), the hierarchy is mirrored to GitHub: **epic -> feature -> task** as issues and sub-issues. The files in `SDD/` stay the source of truth; GitHub mirrors them and stays in sync through the whole cycle (stage and status labels, closing on Done). Every record shows its issue in its header (`Issue:`) and in the README index (`Issue` column). Bugs, runtime failures, and review findings that show up as GitHub issues are imported through triage and tracked against Fix and Refactor tasks. Settings live in `SDD/tracker.md`. Tool: `sdd-github-tracker`.
