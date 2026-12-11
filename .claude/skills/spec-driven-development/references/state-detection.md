# State detection (manual fallback)

Use this only when the checker script cannot run (no Python or no shell). Otherwise run `sdd_check.py status` and `check`.

Paths are inside `SDD/`. Read the README or log named below first, then spot-check the files it indexes (a README can disagree with the files; report the disagreement and trust the files). Open full records only when needed.

| # | Output | Where statuses live | Pending means |
|---|---|---|---|
| 1 | `SDD/features/README.md`, `FEAT-NNN-*.md`; `SDD/prds/README.md`, `PRD-NNN-*.md` | each PRD's `Status:`; README index and pending section | any PRD `Not approved` |
| 2 | `SDD/tdrs/README.md`, `TDR-NNN-*.md` | each TDR's `Status:`; README index, pending, deferred | any TDR `Not approved` (`Blocked`/`Deferred` must be listed) |
| 3 | `SDD/DATABASE.md` | decision log, `Status` column (`DB-NNN`) | any row `Not approved` |
| 4 | `SDD/design-system/README.md` | decision log (`DS-NNN`) and pending list | any row `Not approved` |
| 5 | `SDD/ARCHITECTURE.md` | decision log (`ARCH-NNN`) and pending section | any row `Not approved` |
| 6 | `SDD/tasks/README.md`, `TASK-NNN-*.md` | task `Status:`, README index, section 3 | any task `Not approved`/`Blocked` without the exact blocker named; uncovered approved spec items (section 4) |
| 7 | code + task files | task `Status:` and each task's `Implementation record` | tasks not `Done` (`Ready` ones are the queue) |

Paused items: a decision whose Outcome, Decision, or options cell says "not asked yet" is **paused** (saved mid-step), different from "Not decided yet" (the user postponed it).

## Checks to do by hand

1. **Superseded references:** collect IDs whose status is `Superseded by ...`; search downstream files for them. Each hit is stale.
2. **Newer upstream:** compare dates in the records; an upstream decision dated after a dependent record may make it stale.
3. **Dangling IDs:** an ID cited that does not exist.
4. **README vs files:** index status differs from the file's `Status:`.
5. **Task consistency:** `Ready` with a Not approved source, open questions, or a "Not decided yet" choice; `Done` without an Implementation record; dependencies on missing tasks; cycles.
6. **Links:** every ID mention is a link that resolves; decision-log rows of single-file specs carry `<a id="...">` anchors.

A step with findings is In progress even if its own decisions are all Approved.

Status words: `Approved`, `Not approved`, `Blocked`, `Deferred`, `Deprecated`, `Superseded by ...`, `Rejected` (decisions); `Ready`, `Not approved`, `Blocked`, `In progress`, `Done`, `Superseded by ...`, `Cancelled` (tasks). No status means not approved. Never infer approval from a recommended option or a chat message.

## Features (manual)

Each feature's stage is its `Status:` (`Planned later`, `Specifying`, `Designing`, `Planning`, `Building`, `Done`). Verify the gate by hand before moving it: Designing needs at least one PRD (`Feature:` field) and all Approved; Planning needs no related TDR/DB/DS/ARCH record Not approved (records whose Related lists the feature's PRDs); Building needs at least one task and none Not approved; Done needs every task Done. Tasks carry `Feature`, `Kind`, `Touches`, and `Thread`; two tasks may run in parallel only if neither depends on the other and their Touches do not overlap.
