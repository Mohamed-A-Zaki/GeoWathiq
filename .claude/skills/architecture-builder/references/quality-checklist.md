# Quality checklist (run before presenting)

For every ARCH rule (a `[ARCH-NNN]` tag in its section and a row in the decision log):
- [ ] ID unique and never reused; the tag appears in the section where the rule belongs and nowhere else defines it.
- [ ] States a rule, not a topic; exactly one rule, no "and" hiding a second one.
- [ ] Traces to an Approved TDR, PRD, DB or DS decision, a user choice, or a confirmed default (see Related); introduces no technology, product behavior, table, or component that is not in them.
- [ ] The decision-log cell matches the source: exact options offered for Open; "Derived from TDR-0XX / DB-0XX / DS-0XX; no options were offered" for Derived; "Assumed default, confirmed by the user" for Default; "Blocked by ..." for Blocked.
- [ ] For Open rules, the options are in the order offered, with the recommended (⭐) and chosen (✅) marked and "Not decided yet" present.
- [ ] Status is consistent: Approved only if an option was chosen, derived, or confirmed; "Not decided yet" and Blocked always mean Not approved.
- [ ] Not approved / Blocked rules say what is pending and which option was recommended; no invented rule text.
- [ ] Approved rules use MUST / MUST NOT with concrete paths or patterns and are checkable by reading a path or an import.
- [ ] At least one allowed and one forbidden example that matches the folder tree.
- [ ] Enforcement names a tool only if an Approved TDR chose it; otherwise "Manual review only".

Across the file:
- [ ] The dependency matrix covers every layer/module, has no cycles, and agrees with every rule.
- [ ] No two rules contradict each other, and none contradicts an Approved TDR, PRD, DB or DS decision.
- [ ] Every folder in the tree has a purpose, and every naming rule has an example that exists in the tree.
- [ ] No rule depends on a Not approved spec item as if it were decided: such rules are Blocked.
- [ ] Domain map: every PRD domain has a row; table/collection names match `SDD/DATABASE.md` exactly; component names match the design system exactly; module paths exist in the tree.
- [ ] Data-layer placement agrees with where `SDD/DATABASE.md` says each business rule is enforced; migrations and seeds have a location if `SDD/DATABASE.md` describes them.
- [ ] Design-system placement agrees with `framework-mapping.md` (tokens and theme where the chosen UI library needs them) and with the TDR-chosen styling stack.
- [ ] No schema fields, constraints, token values, or component specs are restated; they are linked by ID.
- [ ] Every mismatch found by the cross-spec consistency check was asked as a question or recorded as Blocked.
- [ ] Frontend and Backend subsections exist where the TDRs define both, and each rule sits in the right one.
- [ ] Tree, matrix, domain map, naming table, "Where does X go?", decision log, and pending list agree with each other.

Output scope:
- [ ] Exactly one file, `SDD/ARCHITECTURE.md`, was written; no other files, folders, placeholders, config, code, or installs, and no existing project file was touched.
- [ ] When run for a feature, every new record lists that feature's PRDs in Related, and nothing already Approved was re-asked or edited.
