# Data design topic checklist

Use this to find data-design decisions nobody made yet. Skip topics that clearly do not apply; list them as deferred only if they will matter later. Always follow the Approved TDRs (database type, engine, ORM) and Approved PRDs (entities and rules).

## 1. Entities and attributes
- Every noun in the PRDs that must be remembered; every attribute the PRDs mention (and which are required).
- Roles and accounts: one table with a role, or separate tables per role.
- Things PRDs imply but do not name (e.g. a join table, a status history, a copy/item of a catalog entry).

## 2. Relationships
- Cardinality of each relationship (1-1, 1-N, N-N) and whether each side is optional.
- Many-to-many resolved by a join table that may carry its own attributes (relational), or by references/embedding (document).
- Ownership and delete behavior: restrict, cascade, set null, or soft delete.

## 3. Keys and IDs
- Primary key type (sequential integer, UUID, ULID, natural key) unless a TDR fixed it.
- Natural uniqueness from PRDs (e.g. unique email); composite keys; document `_id` strategy.

## 4. Types and representations
- Money (integer minor units vs decimal) and currency; dates and times (UTC, time zone for "day" boundaries); text length limits; booleans vs statuses; enums vs lookup tables.
- Arabic/RTL and multilingual text: encoding, collation, translated fields (separate columns, translation table, or localized sub-documents).

## 5. Constraints and rule enforcement
- Required fields, uniqueness, check constraints, referential integrity.
- Limits and counters from PRDs (e.g. maximum per user): database constraint, transaction with locking, or application-level check.
- Contested resources (e.g. the last available unit): the concurrency mechanism chosen in the TDRs.

## 6. Derived and historical data
- Compute on read vs store derived values (totals, overdue amounts, counters).
- Snapshot vs history table vs current-value for data that changes (prices, fees, addresses, loan terms).
- Status fields: allowed values, transitions, and who may change them; status history if PRDs need it.

## 7. Lifecycle
- Created/updated timestamps; created-by/updated-by; soft delete vs hard delete; archiving; audit trail.
- Retention periods, backups, and data export or deletion obligations from PRDs.

## 8. Indexes and access patterns
- Main queries from the PRDs (search, list, filter, sort, pagination) and the index or key that serves each.
- For key-value/wide-column stores: access patterns first, then key design.
- Uniqueness indexes that enforce PRD rules.

## 9. Non-relational specifics (when the TDR chose such a store)
- Document: embed vs reference per relationship (size growth, read pattern, update frequency), document size limits, schema validation.
- Key-value/wide-column: partition and sort keys, hot-partition risk, secondary indexes, TTL.
- Graph: node labels, relationship types and directions, properties on relationships.

## 10. Security and privacy
- Sensitive fields (credentials stored as hashes, personal data), encryption needs, access by role as decided in TDRs/PRDs.

## 11. Volume and growth
- Expected data volume from TDR non-functional targets; tables likely to grow large; partitioning or archiving triggers.

## 12. Migrations and seeds
- Migration approach and tool from TDRs; required seed data from PRDs (initial roles, statuses, lookup values).
