# PRD-038: Asset status assignment and changes

- **Status:** Not approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision is pending; the archived v1 record is historical)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-014](PRD-014-asset-statuses.md)

## Context
The asset status vocabulary is fixed in [PRD-014](PRD-014-asset-statuses.md), and only the System Admin may modify assets per [PRD-001](PRD-001-user-roles-and-permissions.md). The brief does not say whether a new asset starts with a default status or requires the administrator to choose one, and it does not say whether the status can move freely between the three values. The v1 behavior (default Good, free changes) is the recommendation, not a current approval. The questions are tracked as BQ-038 (status at creation) and BQ-023 (allowed changes) in the [client confirmation register](../open-questions/CLIENT-CONFIRMATION.md).

## Options offered and your choice

**Q1. Status at creation**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Defaults to Good; the System Admin may choose another status before saving | ✅ | |
| B | The System Admin must choose one of the three statuses; there is no default | | |
| C | Another default (write it) | | |
| D | Not decided yet | ✅ | |

**Q2. Changing the status after creation**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | The System Admin can move freely between any two of the three statuses | ✅ | |
| B | A workflow is required (Good to Needs maintenance to Out of service) with notes | | |
| C | The status is read-only after creation | | |
| D | Not decided yet | ✅ | |

**Outcome:** Not approved: option D (not decided yet) for both questions. Recommended: Q1 option A and Q2 option A. The register carries these as BQ-038 (Q1) and BQ-023 (Q2).

## Decision
Not decided yet. Recommended behavior: a new asset defaults to **Good**, the System Admin may choose another status before saving, and after creation the System Admin can move freely between the three statuses without a workflow or a required note. To be approved later.

The following is already fixed independently of this decision: the status set is exactly Good, Needs maintenance, and Out of service ([PRD-014](PRD-014-asset-statuses.md)); only the System Admin can change an asset's status ([PRD-001](PRD-001-user-roles-and-permissions.md)); the Viewer cannot change it.

## Consequences
- The asset form, validation, and edit flow cannot be finalized until this decision is approved.
- If a workflow is chosen, the workflow states, allowed transitions, and required notes become additional product rules.
- If the status is read-only after creation, correction of a wrong initial status needs its own rule.
- The dashboard and map already count and display the three statuses; this decision changes how an asset enters and moves between them, not the vocabulary.

## Acceptance criteria
To be defined once the decision is approved. The following holds regardless:
- **Given** a Viewer, **When** they attempt to change an asset's status, **Then** the system blocks the action.
- **Given** an asset with a recorded status, **When** the status is inspected, **Then** it is one of the three statuses in [PRD-014](PRD-014-asset-statuses.md).
- **Given** a status change that is allowed, **When** the asset is saved, **Then** the asset list, map, and dashboard reflect the new status on their next load.
