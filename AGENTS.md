# Project rules: spec-driven development

This project is built from approved specs, in a fixed order:

Features + PRDs -> TDRs -> Database Design -> Design System -> Architecture -> Tasks -> Implementation

A big project is organized as epics -> features -> tasks (optionally mirrored to GitHub issues with `sdd-github-tracker`) and built **one feature at a time** (`SDD/features/`): Planned later -> Specifying -> Designing -> Planning -> Building -> Done.

Everything the process produces lives in `SDD/` (specs and plan only). Application code lives at the project root, laid out as `SDD/ARCHITECTURE.md` says.

## Business confirmation gate (v2 baseline reset)

- No spec decision is `Approved` without a recorded written answer from its owner: the client/business owner for business decisions, the technical owner for technical decisions. Record who answered, the date, the channel, and the answer itself.
- An agent recommendation, a chat summary, or silence is not a decision.
- Open questions are recorded with an ID (`BQ-NNN` for business, `TQ-NNN` for technical), their options, recommendation, owner, and status. Nothing is implemented on an unconfirmed decision.
- The v1 baseline is archived at tag `v1-baseline`; the current work is on `baseline/v2`. The prototype is frozen until the new specs are confirmed. See `SDD/PROCESS.md`.

## How to work

- Start with the `spec-driven-development` skill (in `.agents/skills`). It detects where the project is, runs the next step with the right skill, stops between steps to confirm, and asks only at decision points.
- Steps, gates, and statuses are defined in `.agents/skills/spec-driven-development/references/steps.md`. Read it before doing any spec or code work.
- Skills: `prd-writer`, `tdr-writer`, `database-designer`, `design-system-builder`, `architecture-builder`, `task-planner`, `task-implementer`, `sdd-code-review`, `sdd-refactor`, `sdd-github-tracker`.
- Checker (run from the project root): `python3 .agents/skills/spec-driven-development/scripts/sdd_check.py status | check | linkify | index | impact <ID> | facts | feature FEAT-NNN [--set Stage] | parallel | claim TASK-NNN --thread NAME | release TASK-NNN | tracker | tracker-diff FILE | set-issue ID N | labels`. `check` must report 0 errors before moving to the next step.

## No automated testing (approved 2026-12-27: TDR-045)

- Do not create, restore, or require automated tests of any kind: no E2E, unit, integration, component, API, backend, database, accessibility, performance-harness, or live-model test suites; no test folders, test files, fixtures, test harnesses, test-only scripts, test-only dependencies, test configs, or test evidence; no placeholder or "optional" test setup under another name. See `SDD/tdrs/TDR-045-no-automated-testing-policy.md` and `SDD/ARCHITECTURE.md` ([ARCH-077] to [ARCH-081]).
- Verify every task with what applies: production builds (`yarn build`), type checks, ESLint, Prettier where configured, SDD checker (`linkify`/`index`/`check`) for specs and docs, and concise manual/runtime checks in the running application when feasible. Record the commands run, results, and manual observations in the task's Implementation record. A failed or not-run required check blocks `Done`.
- Product performance targets (page load ≤3 s, search/filter ≤2 s) and supported browsers (current stable Chrome, Edge, Firefox, Safari) remain requirements, checked by documented manual observation where a change affects them; no automated harness is created (`SDD/prds/PRD-072-performance-and-capacity-targets.md`, `SDD/prds/PRD-073-supported-browsers.md`).
- Historical records (Done tasks, superseded decisions, old answer records) may still mention tests; they are history and do not gate current work. Active guidance, tooling, and templates must not require tests.

## Rules (always)

- Write code only for a task whose status is `Ready` in `SDD/tasks/`, using `task-implementer`. One task at a time. Code goes at the project root, never inside `SDD/`.
- Never build on anything marked `Not decided yet`, `Not approved`, or `Blocked`. A recommended option is not a decision.
- Never edit a decided spec. Record a new decision and mark the old one `Superseded by ...`, then update everything that referenced it (use `impact <ID>`), in step order.
- Approve **major stages/deliverables** with recorded written approvals (Business Analysis, Product Design visual review, Engineering Planning & Technical Specifications); do not require separate approval for every question, PRD, record, task, or routine action. Written answers still gate each decision.
- Product Design is an independent stage after Business Analysis approval; engineering studies may run in parallel with visual review without bypassing engineering approval before implementation. Preserve traceability/reuse (classify Reuse, Adjust, Remove, New) and keep the measurement log (time, tokens, cost, rework for human, AI, tool, total where possible).
- Stop and ask before moving from one major stage to the next, and between implemented tasks.
- No ad hoc changes: every code change is a task (Build, Fix, or Refactor) and every spec change is a new decision. When the user reports a bug or issue (`bug: ...`), triage it first (defect, spec gap, works as specified, new requirement, structure problem), confirm the route, then follow it. Stay inside this system.
- Work on one feature at a time and read only that feature's records.
- Parallel threads: one git worktree per thread, one claimed task per thread, disjoint `Touches`; spec work happens in one thread at a time.
- If something is unclear, ask it as a choice question (recommended option first, last option "Not decided yet"). Do not assume.
- If a spec must change while planning or coding, stop and go back to the step that owns it.
- Every reference to another record is a clickable relative link; run `linkify` after writing.
- Do not commit, push, or deploy unless asked.
- Talk to the user in their language; write all files in English.
- The user can say "stop and save" at any time; resume later with "continue".
- If `SDD/tracker.md` is enabled, keep GitHub in sync after every step and task (`sdd-github-tracker`). GitHub issues created outside SDD are triaged, not ignored; an issue closed on GitHub does not make a task Done until it is verified.
