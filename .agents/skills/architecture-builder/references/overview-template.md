# SDD/ARCHITECTURE.md template

Write exactly one file, `SDD/ARCHITECTURE.md`, with these sections in this order. Fill every section from Approved decisions; mark anything undecided as "Not decided yet" and anything blocked as "Blocked by <id>". Omit a section only when it clearly does not apply to the project (say so in "Purpose and inputs"). Every rule carries its permanent ID as `[ARCH-001]`.

When the TDRs define both a frontend and a backend, the sections marked (FE/BE) get a **Frontend** and a **Backend** subsection.

````markdown
# Architecture

## Purpose and inputs
One short paragraph. List the specs this architecture follows, with IDs: TDRs, PRDs, `SDD/DATABASE.md` (DB-...), `SDD/design-system/` (DS-...). Say which optional inputs were missing and which rules are Blocked because of it. Say which sections were omitted and why.

## Architecture at a glance
- Style: <e.g. feature-first modular structure with layered dependencies>
- Stack (from TDRs): <layer -> technology, with TDR IDs>
- Key principles: 3-5 bullets taken from Approved rules, with rule IDs.

## Folder structure (FE/BE)
An annotated tree of the project, one line of purpose per folder. Nothing in it is created by this skill.

```text
<root>/
├── <folder>/   # purpose [ARCH-001]
│   └── ...
```

## Domain map
One row per business domain, tying the specs to the code.

| Domain | PRDs | Data (SDD/DATABASE.md) | Module path | Key UI components (design system) | Rule |
|---|---|---|---|---|---|
| <e.g. loans> | PRD-004, PRD-005 | `loans`, `loan_items` (DB-006) | `src/features/loans/` | LoanCard, LoanTable (DS-012) | ARCH-003 |

Names here must match the specs exactly. A domain with no data or no UI says "None".

## Layers and dependency rules (FE/BE)
- The layers/modules and what each is for.
- The dependency matrix (rows import from columns). ✅ = allowed, ❌ = forbidden, "via API" = only through the public entry point.

| Importer \ Imported | <layer A> | <layer B> | <layer C> |
|---|---|---|---|
| <layer A> | - | ✅ | ❌ |
| <layer B> | ❌ | - | via API |

- A Mermaid graph of the allowed directions (optional, keep it small).
- Cross-module rule: <e.g. features import each other only through their public index> [ARCH-0XX].
- Where business rules live and where they must not.

## Feature / module anatomy (FE/BE)
The standard internal structure of a module, with what is public and what is private.

## Data-layer placement (FE/BE, when the project stores data)
| Artifact | Location | Rule enforced here (per SDD/DATABASE.md) | Rule |
|---|---|---|---|
| Entities / models / schemas | per table group in the domain module | structure, types | ARCH-0XX |
| Repositories / queries | ... | ... | ARCH-0XX |
| Migrations | ... | - | ARCH-0XX |
| Seeds | ... | - | ARCH-0XX |
| DTOs and mapping | ... | - | ARCH-0XX |

Never restate fields or constraints; link `DB-0XX`.

## Design-system placement (frontend, when the project has a UI)
| Artifact | Location | Who may import it | Rule |
|---|---|---|---|
| Tokens and theme config (per framework mapping) | ... | ... | ARCH-0XX |
| Base UI components (primitives) | ... | ... | ARCH-0XX |
| Composed / feature components | ... | ... | ARCH-0XX |
| Icons and assets | ... | ... | ARCH-0XX |
| RTL / i18n resources | ... | ... | ARCH-0XX |
| Global styles | ... | ... | ARCH-0XX |

Never restate token values or component specs; link `DS-0XX`.

## Naming conventions
A table: kind of thing -> pattern -> example -> rule ID. Include data names (tables, columns, routes) only as pointers to `SDD/DATABASE.md`.

## Cross-cutting concerns
A table: concern (config, errors, logging, auth, i18n, validation, shared types) -> where it lives -> who may use it -> rule ID.

## Where does X go?
A cheat sheet table: "I am adding a ..." -> "Put it in ..." -> "It may import from ...".

## Enforcement
How each rule family is checked (tool chosen in an Approved TDR, CI step, or "Manual review only").

## Decision log
| ID | Rule (one line) | Source | Status | Options offered (recommended marked ⭐, chosen marked ✅) | Related | Date |
|---|---|---|---|---|---|---|
| ARCH-001 | Features are organized by domain | Open | Approved | A ⭐✅ Feature-first; B Layer-first; C Not decided yet | TDR-002, PRD-001, DB-003 | YYYY-MM-DD |

## Pending (Not approved / Blocked)
Every Not approved or Blocked rule with its open question, the recommended option, and the blocker if any.
````
