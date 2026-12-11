# Quality checklist (run before presenting)

For every TDR file:
- [ ] Filename matches `TDR-NNN-slug.md`; number unique and never reused.
- [ ] Title states a decision, not a topic.
- [ ] Exactly one decision.
- [ ] "Options offered and your choice" matches the source: table for Open questions; "Provided by the user" for Stated; "Assumed default" for Default.
- [ ] The table lists the exact options offered, in order, with the recommended row and the chosen row marked, and the "Not decided yet" row present.
- [ ] Status is consistent with the choice: Approved only if an option was chosen, stated, or confirmed; "Not decided yet" always means Not approved.
- [ ] Not approved files say what is pending and which option was recommended; no invented decision text.
- [ ] At least two options considered with pros and cons; rejected ones have a "Why not"; the chosen one lists real cons (Approved files).
- [ ] "Options considered" uses the same labels as the choice table.
- [ ] Context cites constraints (team, scale, budget, deadline) and links PRDs where a product rule drives the choice.
- [ ] Versions: policy stated (e.g. latest stable, pinned in lockfile); no invented version numbers.
- [ ] Verification names a concrete check; "Revisit when" names concrete triggers (Approved files).
- [ ] No business rule is re-decided; it links the PRD instead.

Across the folder:
- [ ] Each technology/setting is decided in exactly one TDR.
- [ ] No two TDRs contradict each other (e.g. auth vs hosting vs API style).
- [ ] README index, "Stack at a glance", "Not approved (pending)", and "Deferred decisions" are complete and consistent with the files.
- [ ] Every decision the user listed is covered by a TDR.
- [ ] Every confirmed assumption is recorded in a TDR, not only in chat.
- [ ] When run for a feature, every new record lists that feature's PRDs in Related, and nothing already Approved was re-asked or edited.
