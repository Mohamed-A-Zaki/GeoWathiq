# SDD/DATABASE.md template (single file)

Use this structure for the one and only output file, `SDD/DATABASE.md`. Fill every section from Approved PRDs/TDRs and confirmed decisions; mark anything undecided as "Not decided yet" and anything blocked as "Blocked by <id>". Tag each design decision with its permanent ID, e.g. `[DB-004]`. Choose the diagram form from the database type (see SKILL.md).

````markdown
# Database Design

## Purpose and inputs
One short paragraph, plus the PRDs and TDRs this design is derived from, with their IDs.

## Database at a glance
- Type and engine: <relational / document / key-value / graph / mixed / Not decided yet> (TDR-0XX)
- ORM / query builder / migration tool: <from TDRs, or Not decided yet>
- Key conventions: IDs [DB-00X], timestamps [DB-00X], money [DB-00X], soft delete [DB-00X]
- Number of tables/collections: N

## Data model diagram

### Relational: Entity Relationship Diagram
```mermaid
erDiagram
    USER ||--o{ LOAN : makes
    BOOK ||--o{ COPY : has
    COPY ||--o{ LOAN : "is borrowed in"
    USER {
        uuid id PK
        string email UK
        string name
        string role
    }
```
Legend: `||--o{` one-to-many, `}o--o{` many-to-many (resolved by a join table), `||--||` one-to-one.

### Non-relational equivalents (use the one that matches the TDR)
- **Document:** a `classDiagram` or `flowchart` of collections; solid arrows = references, nested boxes or "embeds" labels = embedded sub-documents.
- **Key-value / wide-column:** an access-pattern table (query → partition key → sort key → items) and a key diagram.
- **Graph:** a `flowchart` of node labels with properties and typed relationships.
- **Mixed:** one diagram per store plus a "what lives where" table.
- **Engine not decided:** a conceptual ER diagram (entities and relationships only).

## Entities and relationships
| Entity | Purpose | PRD sources |
|---|---|---|

| Relationship | Cardinality | Implemented as (FK / join table / embed / reference) | Delete behavior | PRD / rule ID |
|---|---|---|---|---|

## Tables / collections
One subsection per table or collection, in the order of the diagram.

### `<table_name>` [DB-0XX]
Purpose: one line. PRD sources: PRD-0XX.

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|

Indexes: <name: fields, unique?, which query it serves>.
(For document stores: show the document shape and say which sub-documents are embedded and why.
For key-value/wide-column: show the key design and the items stored.)

## Enumerations and lookup values
| Name | Allowed values | Allowed transitions | PRD source |
|---|---|---|---|

## Business rules and where they are enforced
| Rule (from PRD-0XX) | Enforced by (DB constraint / unique index / transaction / application) | Mechanism | Decision ID |
|---|---|---|---|

## Conventions
IDs, naming (aligned with SDD/ARCHITECTURE.md if present), timestamps and time zone, money representation, soft delete, audit/history, nullability policy. Each with its decision ID.

## Indexes and main queries
| Query / access pattern (from PRDs) | Index or key that serves it | Table/collection |
|---|---|---|

## Data lifecycle and retention
Creation, updates, archiving/deletion, backups and retention as decided in TDRs/PRDs; otherwise "Not decided yet".

## Security and privacy of data
Sensitive fields (e.g. passwords stored only as hashes per the TDR), access by role as decided in TDRs/PRDs.

## Migrations and seed data
Only what the TDRs decided (tool, policy); required seed values from PRDs (e.g. the first admin role, status values). No scripts are written by this skill.

## Decision log
| ID | Decision (one line) | Source | Status | Options offered (⭐ recommended, ✅ chosen) | Related | Date |
|---|---|---|---|---|---|---|

## Not approved (pending)
Every Not approved or Blocked decision with its open question, the recommended option, and the blocker if any.
````
