# Clickable references

Every mention of another record must be a clickable relative Markdown link, so a reader can jump straight to it.

## How to do it

Write the bare ID while drafting (`PRD-004`, `TDR-002`, `DB-006`, `DS-012`, `ARCH-003`, `TASK-005`). When the checker script is available (`spec-driven-development/scripts/sdd_check.py`, installed next to this skill), run `python3 <skills-dir>/spec-driven-development/scripts/sdd_check.py linkify` from the project root after writing files. It converts every bare ID into the right relative link, turns mentions of `SDD/DATABASE.md`-style files in inline code into links, and adds the anchors that single-file specs need. It is safe to run repeatedly. Then run `... links` and fix every error. If the script is not available, create the links yourself with the formats below.

## Link targets

| ID | File | Link form |
|---|---|---|
| `PRD-NNN` | `SDD/prds/PRD-NNN-slug.md` | file |
| `TDR-NNN` | `SDD/tdrs/TDR-NNN-slug.md` | file |
| `TASK-NNN` | `SDD/tasks/TASK-NNN-slug.md` | file |
| `DB-NNN` | `SDD/DATABASE.md` | `#db-nnn` anchor |
| `DS-NNN` | `SDD/design-system/README.md` | `#ds-nnn` anchor |
| `ARCH-NNN` | `SDD/ARCHITECTURE.md` | `#arch-nnn` anchor |

Single-file specs get an anchor in the ID cell of each decision-log row: `<a id="db-001"></a>DB-001` (lowercase ID).

## Relative paths (computed from the folder of the file that contains the link)

| From | To a PRD | To a TDR | To DB / DS / ARCH | To a TASK |
|---|---|---|---|---|
| `SDD/prds/*.md` | `PRD-004-slug.md` | `../tdrs/TDR-002-slug.md` | `../DATABASE.md#db-006`, `../design-system/README.md#ds-012`, `../ARCHITECTURE.md#arch-003` | `../tasks/TASK-005-slug.md` |
| `SDD/tdrs/*.md` | `../prds/PRD-004-slug.md` | `TDR-002-slug.md` | same as above | `../tasks/...` |
| `SDD/tasks/*.md` | `../prds/...` | `../tdrs/...` | same as above | `TASK-005-slug.md` |
| `SDD/DATABASE.md`, `SDD/ARCHITECTURE.md` | `prds/PRD-004-slug.md` | `tdrs/TDR-002-slug.md` | `#db-006` in the same file, others `design-system/README.md#ds-012` | `tasks/...` |
| `SDD/design-system/*.md` | `../prds/...` | `../tdrs/...` | `README.md#ds-012`, `../DATABASE.md#db-006` | `../tasks/...` |

## Rules

- Link text is the ID itself: `[PRD-004](../prds/PRD-004-late-fee.md)`.
- Do not link inside code blocks, inline code (except a file name such as `SDD/DATABASE.md`), or headings. Do not link a record to itself.
- Never create a link to a file that does not exist. Leave the bare ID, and treat the missing record as a pending item or a Blocker.
- Link files, not folders (link a folder's `README.md`).
- Every link must resolve: `... links` must report 0 errors before you present your work.
