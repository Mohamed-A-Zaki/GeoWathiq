# Planning checklist (use in Phase 1 to find gaps, conflicts, and missing tasks)

Check every item against the specs. Anything not answered by an Approved spec, by the user, or by existing code is a **question**, never an assumption.

## Spec health
- [ ] Every PRD/TDR/ARCH/DB/design item used by a task is Approved. List the Not approved / Deferred ones and the tasks they block.
- [ ] No two specs contradict each other (a PRD vs. a TDR, SDD/ARCHITECTURE.md vs. SDD/DATABASE.md, design system vs. framework choice). Each contradiction is a question with a "change spec X" option.
- [ ] Every PRD requirement has data it needs in SDD/DATABASE.md, a place in SDD/ARCHITECTURE.md, and a UI path in the design system. A requirement missing one of them is a gap.
- [ ] Every acceptance criterion in a PRD is measurable. Vague words (fast, many, soon) are questions.
- [ ] Existing code matches the specs, or the difference is a task or a question.

## Foundation tasks the specs may not mention (ask, do not assume)
- [ ] Project setup and tooling named in the TDRs (package manager, build, lint, format, type check).
- [ ] Environments, configuration, and secrets handling.
- [ ] Database setup, migrations, and seed data (including the first admin account, if roles exist).
- [ ] Auth foundations (sessions/tokens, password handling, role guards) as required by TDRs/PRDs.
- [ ] Shared layers from SDD/ARCHITECTURE.md (API client, error handling, logging, i18n/RTL, routing, layout shell).
- [ ] Design system implementation: tokens, base components, theme, RTL, accessibility rules.
- [ ] Verification setup and CI, as far as the TDRs decide them (build, type check, lint, format; when an approved TDR removes automated testing, no test setup, test dependencies, test configs, fixtures, or test evidence appear in any task).

## Per-feature tasks
- [ ] Data layer (tables/collections, constraints) separated from business rules, separated from UI.
- [ ] Each business rule in a PRD has its own task or a clearly assigned part of one task, with its boundary cases.
- [ ] Each role's permissions: who can do what, and what happens when a forbidden action is attempted.
- [ ] Empty, loading, error, and validation states for each screen.
- [ ] Money, dates, and numbers: units, rounding, time zone, boundaries (exactly at the limit, at zero, on the last day of a period).
- [ ] Failure behavior: duplicate submissions, concurrent actions, expired sessions.

## Splitting check (apply to every task)
- [ ] The What has one outcome and no joining "and".
- [ ] One concern: one module, layer, table group, or component family.
- [ ] Verifiable by its own acceptance criteria, independent of unfinished tasks.
- [ ] Implementable and reviewable in one focused sitting.
- [ ] Revertible without breaking unrelated tasks.
If any check fails, split the task and re-run the check on each piece.

## Dependencies and blockers
- [ ] Each task lists the tasks it truly needs (not "just in case").
- [ ] No dependency cycles.
- [ ] Every blocker names an exact item (spec ID, task, access, content, credentials) and what clears it.
- [ ] Tasks that touch the same files or tables are ordered or explicitly allowed in parallel.

## Spec change triggers
- [ ] A task cannot be written without a rule the specs lack: propose a new PRD/TDR/ARCH/DB/design decision.
- [ ] A task would contradict an Approved spec: propose superseding the spec, or changing the task.
- [ ] A spec is too coarse to plan (several decisions in one): propose splitting it.
Each trigger becomes a choice question and, if approved, a spec change recorded in the README.

## Feature scope and parallel work
- [ ] The feature to plan is chosen; only its PRDs and related decisions were read.
- [ ] Every task has a Feature (or `None (project-wide)` with a reason) and a Kind.
- [ ] Touches is derived from ARCHITECTURE.md for every task. Tasks planned to run in parallel have disjoint Touches and no dependency between them.
- [ ] Cross-feature dependencies appear as `Depends on` task IDs and as the feature's `Depends on`.
- [ ] Fix tasks have a reproduction scenario (manual/runtime or build/type/lint when no-testing applies); Refactor tasks state "same behavior" with the verification plan (same test count only if an approved TDR keeps tests; otherwise build/type-check/lint/format plus manual/runtime checks and no tests created).
