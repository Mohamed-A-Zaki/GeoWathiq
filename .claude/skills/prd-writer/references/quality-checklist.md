# Quality checklist (run before presenting)

For every PRD file:
- [ ] Filename matches `PRD-NNN-slug.md`; number unique and never reused.
- [ ] Title states a decision, not a topic.
- [ ] Exactly one decision; no "and" hiding a second one.
- [ ] "Options offered and your choice" matches the source: table for Open questions; "Provided by the user" for Stated; "Assumed default" for Default.
- [ ] The table lists the exact options offered, in order, with the recommended row and the chosen row marked, and the "Not decided yet" row present.
- [ ] Status is consistent with the choice: Approved only if an option was chosen, stated, or confirmed; "Not decided yet" always means Not approved.
- [ ] Not approved files say what is pending and which option was recommended; no invented decision text or criteria.
- [ ] Every number has a unit (days, EGP, books) and the boundary case is stated (Approved files).
- [ ] No technology choices (frameworks, databases, endpoints).
- [ ] Acceptance criteria include normal, boundary, and failure cases, each in Given/When/Then (Approved files).
- [ ] Related links point to PRDs that exist.

Across the folder:
- [ ] Each rule/number is defined in one PRD only; others link to it.
- [ ] No two PRDs contradict each other.
- [ ] README table lists every PRD with correct status and summary, and its "Not approved (pending)" section matches the files.
- [ ] Every explicit user requirement is covered by some PRD.
- [ ] Every assumption the user confirmed is recorded in a PRD, not only in chat.
- [ ] Every PRD has a `Feature:` field (`FEAT-NNN` that exists, or `None (project-wide)`); every feature has a file in `SDD/features/` and a row in its README; features not specified yet are `Planned later`; PRDs exist only for the feature being specified (plus project-wide rules).
