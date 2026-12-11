# Quality checklist (run before presenting)

Model and diagram:
- [ ] The database type is stated with its TDR, and the diagram form matches it (ER diagram for relational; collection/embedding diagram for document; access patterns and key design for key-value/wide-column; node/relationship diagram for graph; conceptual ER diagram if the engine is not Approved).
- [ ] Every entity in the diagram has a detail section, and every detail section appears in the diagram, with identical names.
- [ ] Every relationship has a cardinality, an implementation (FK, join table, embed, reference), and a delete behavior; the Mermaid source is valid.
- [ ] Many-to-many relationships are resolved (join table or reference/embedding) in the physical model.

Traceability:
- [ ] Every table/collection, field, and relationship traces to an Approved PRD, or is a labeled Derived technical need (join table, audit column); nothing is invented.
- [ ] Every PRD entity and rule (limits, fees, uniqueness, statuses, roles) appears in the model or in "Business rules and where they are enforced".
- [ ] No design decision relies on a Not approved TDR/PRD as if it were decided: such decisions are Blocked.

Details:
- [ ] Every field has a type (neutral if the engine is not Approved), nullability, and key/constraint information.
- [ ] Money, time/time zone, IDs, soft delete, and status values and transitions are each defined once and referenced by decision ID.
- [ ] Each business rule says where it is enforced (database or application) and by which mechanism; concurrency-sensitive rules name the TDR mechanism.
- [ ] Every main query from the PRDs has an index, key, or access path.
- [ ] Naming follows `SDD/ARCHITECTURE.md` if it exists and is consistent throughout.

Decision log:
- [ ] One row per DB decision with a permanent, unique, never-reused ID, also tagged `[DB-NNN]` where it applies.
- [ ] The row matches the source: exact options for Open; "Derived from ..." for Derived; "Assumed default" for Default; "Blocked by ..." for Blocked.
- [ ] Open rows list the exact options offered, in order, with the recommended (⭐) and chosen (✅) marked and "Not decided yet" present.
- [ ] Status is consistent: Approved only if an option was chosen, derived, or confirmed; "Not decided yet" and Blocked always mean Not approved.
- [ ] Not approved decisions say what is pending and which option was recommended; no invented design text.

Consistency:
- [ ] No two decisions contradict each other, and none contradicts an Approved TDR or PRD.
- [ ] Diagram, relationships table, table details, rules table, indexes, decision log, and pending list agree with each other.

Output scope:
- [ ] Exactly one file was created: `SDD/DATABASE.md`. No SQL, migrations, schema/ORM files, seeds, placeholder files, config, code, or installs, and no existing project file was touched.
- [ ] When run for a feature, every new record lists that feature's PRDs in Related, and nothing already Approved was re-asked or edited.
