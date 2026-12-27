# Implementation checklist

## Pre-flight (Phase 2)
- [ ] The task, its Sources, and its dependencies' records were read in full.
- [ ] Every Source spec is still Approved and not superseded since the task's date.
- [ ] Every file, module, table, token, and component named in How exists as described, or its creation is itself a step of the task.
- [ ] No existing code already does part of this, or conflicts with it. If it does, a question is asked (reuse, replace, or adjust the task).
- [ ] No How step violates SDD/ARCHITECTURE.md placement, naming, or dependency rules, a TDR, SDD/DATABASE.md, or the design system.
- [ ] Library names and versions come from the TDRs (or lockfile); none chosen by preference.
- [ ] Nothing in the work depends on a guess: names, values, messages, behavior, edge cases, permissions. Each guess became a question.
- [ ] The tools needed to build, type-check, lint/format, run the app, and (only if an approved TDR keeps tests) test are available; if not, the user was told and the verification plan says what stays manual. Under a no-testing TDR, no test tooling is installed, restored, or required.
- [ ] The scope is clear: What, Out of scope, and the set of files expected to change.

## Quality gate before Done (Phases 3-5)
- [ ] Every How step was done in order, or its deviation was approved and recorded.
- [ ] Code follows SDD/ARCHITECTURE.md (location, naming, public entry points, allowed imports) and the TDR conventions (language, strictness, framework patterns, i18n/RTL).
- [ ] Data access matches SDD/DATABASE.md (names, types, constraints, indexes); UI uses design-system tokens and components with the required accessibility and RTL behavior.
- [ ] No hardcoded values that a spec defines elsewhere (limits, fees, durations, colors); they come from their single source.
- [ ] Errors, empty states, and validation behave as the acceptance criteria say.
- [ ] No secrets, credentials, or personal data written into code, logs, or test/verification records.
- [ ] Diff is limited to the task: no unrelated refactors, renames, or formatting changes; under a no-testing TDR, no test files, fixtures, harnesses, test-only scripts/dependencies/configs, or evidence folders were created.
- [ ] Build, type check, lint/format, and (only if an approved TDR keeps automated testing) the relevant tests were actually run; under a no-testing TDR, concise manual/runtime checks were performed; results are recorded as observed.
- [ ] Every acceptance criterion (normal, boundary, failure) has a recorded check and a passing result.
- [ ] Follow-ups were listed, not implemented, and no new tasks or spec edits were made.
- [ ] Task file: Implementation record appended; Status matches the evidence (Done only if every criterion passed); What/Why/How/criteria untouched except an approved How correction.
- [ ] `SDD/tasks/README.md`: index row, pending/blocked section, and dependents' state are updated and consistent with the task files.
- [ ] No commit, push, deployment, or destructive command was run unless requested.
