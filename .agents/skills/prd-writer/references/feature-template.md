# Feature records (fixed structure)

One file per feature: `SDD/features/FEAT-001-short-slug.md` (three-digit number, kebab-case slug naming the feature). Numbers are permanent. A feature groups the PRDs that define it (via each PRD's `Feature:` field), the downstream decisions that reference those PRDs, and the tasks that implement it (via each task's `Feature:` field). The feature file does **not** list them; the checker derives the lists, so they cannot drift.

````markdown
# FEAT-001: <Feature name>

- **Status:** Planned later | Specifying | Designing | Planning | Building | Done | Cancelled | Superseded by FEAT-0XX
- **Date:** YYYY-MM-DD
- **Epic:** EPIC-001 (or "None")
- **Depends on:** FEAT-0XX, FEAT-0YY (or "None")

## Summary
2-3 sentences: what the feature gives the user and why it exists.

## In scope
- <capability, stated as an outcome>

## Out of scope
- <what is deliberately not part of this feature, and where it lives if elsewhere>
````

## Stage meaning (advanced by the checker, which verifies each gate)

| Status | Meaning | Gate to enter it |
|---|---|---|
| Planned later | Named, not specified | none |
| Specifying | PRDs being written | none |
| Designing | PRDs approved; TDR/DB/DS/ARCH additions for the feature being decided | at least one PRD, all Approved |
| Planning | Design decisions approved; tasks being planned | no related TDR/DB/DS/ARCH item Not approved |
| Building | Tasks planned and approved; being implemented | at least one task, none Not approved |
| Done | Every task Done | all tasks Done |

## `SDD/features/README.md` (fixed)

````markdown
# Features

| ID | Feature | Status | Depends on | Summary |
|---|---|---|---|---|
| FEAT-001 | <name> | Specifying | None | <one line> |

Statuses and gates: see the stage table in `references/feature-template.md` of the prd-writer skill, or `spec-driven-development/references/steps.md`.
````

Project-wide PRDs and tasks use `Feature: None (project-wide)`. Prefer a "foundation" feature for shared setup tasks, so almost everything belongs to a feature.

## Epics (optional)

For a big project, features are grouped into epics: `SDD/epics/EPIC-001-short-slug.md`. A feature names its epic in its `Epic:` field; the epic file does not list its features (the checker derives them). An epic is only a grouping: it has no PRDs and no tasks of its own.

````markdown
# EPIC-001: <Epic name>

- **Status:** Planned later | Active | Done | Cancelled | Superseded by EPIC-0XX
- **Date:** YYYY-MM-DD

## Summary
2-3 sentences: the theme and the outcome for the user.

## In scope
- <what the epic covers>

## Out of scope
- <what it does not cover>
````

`SDD/epics/README.md` (fixed): `| ID | Epic | Status | Summary |`, one row per epic. An epic is `Done` only when all its features are Done.
