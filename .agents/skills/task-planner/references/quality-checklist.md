# Quality checklist (run before presenting)

For every task file:
- [ ] Filename matches `TASK-NNN-slug.md`; number unique and never reused; slug names the outcome.
- [ ] Sections present in the fixed order: header fields, What, Why, How, Acceptance criteria, Blockers, Open questions, Planning decisions, Spec changes. (An `## Implementation record` appended after them by `task-implementer` is allowed; never create or edit it here.)
- [ ] What is one sentence with one outcome; "Out of scope" is stated.
- [ ] The one-problem rule holds (single concern, independently verifiable, reviewable in one sitting, revertible).
- [ ] Why links to real Sources that exist and are Approved (or the task is Blocked / Not approved).
- [ ] How uses exact paths, names, tables, and tokens from the specs; no step relies on a guess. Every detail traces to a spec, code, or a recorded user choice.
- [ ] Acceptance criteria are Given/When/Then and cover normal, boundary, and failure cases, with units (Ready tasks).
- [ ] When an approved TDR removes automated testing: no How step, Touches path, acceptance criterion, or task record asks for test files, test folders, fixtures, harnesses, test-only scripts/dependencies/configs, or test evidence; verification uses production builds, type checks, ESLint, Prettier where configured, the checker/Markdown review for specs, and concise manual/runtime checks recorded in the Implementation record.
- [ ] Blockers is filled: exact item and what clears it, or "None".
- [ ] Open questions is filled or "None"; a task with an open question is never Ready.
- [ ] Planning decisions match the source: "Fully determined by..." for Derived; a table with the exact options offered, in order, recommended and chosen rows marked, "Not decided yet" row present, for Open.
- [ ] Status is consistent: Ready only if the execution gate passes; "Not decided yet" always means Not approved; unresolved dependencies on Not approved specs mean Blocked.
- [ ] Not approved / Blocked tasks contain no invented How, no invented criteria, and name what is pending and the recommended option.
- [ ] Depends on and Related links point to tasks and specs that exist; no dependency cycles.

Across the folder:
- [ ] `SDD/tasks/README.md` uses the fixed sections and columns, lists every task with the correct status, and its sections match the files.
- [ ] Pending section lists every Not approved and Blocked task with what it waits for and the recommended option.
- [ ] Spec coverage: every Approved spec item is covered by at least one task or listed as out of scope with a reason.
- [ ] No two tasks overlap in What; no rule or number is restated in a task in a way that could drift from its spec.
- [ ] The execution order respects every dependency.
- [ ] Every spec change is recorded in the README and in the triggering task, was approved by the user in the confirmation summary, and followed the owner skill's rules (new number, supersede, update README/decision log, no silent edits).
- [ ] Tasks affected by a spec change were updated.
- [ ] Nothing besides `SDD/tasks/` files and the confirmed spec edits was created or modified; no code, scaffolding, or placeholder files.
- [ ] Header fields present in order: Status, Date, Feature, Kind, Depends on, Blocked by, Sources, Touches, Thread (Thread is None at planning time).
- [ ] Feature exists (or `None (project-wide)`); Kind is Build, Fix, or Refactor; Fix/Refactor tasks cite their origin task in Sources.
- [ ] Ready tasks have Touches filled; tasks in the same wave have disjoint Touches.
- [ ] README index has the Feature column; the execution order is grouped by feature.
