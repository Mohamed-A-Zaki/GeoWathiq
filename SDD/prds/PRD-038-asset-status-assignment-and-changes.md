# PRD-038: Asset status assignment and changes

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (BQ-038 and BQ-023 answers recorded)
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-001](PRD-001-user-roles-and-permissions.md), [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-014](PRD-014-asset-statuses.md), [PRD-024](PRD-024-map-assets-by-status.md), [PRD-029](PRD-029-dashboard-indicators.md)

## Context
The asset status vocabulary is fixed in [PRD-014](PRD-014-asset-statuses.md), and only the System Admin may modify assets per [PRD-001](PRD-001-user-roles-and-permissions.md). The brief does not say whether a new asset starts with a default status or requires the administrator to choose one, and it does not say whether the status can move freely between the three values. On 2026-12-16 the owner answered both questions.

## Options offered and your choice

**Q1. Status at creation (BQ-038)**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Defaults to Good; the System Admin may choose another status before saving | ✅ | ✅ |
| B | The System Admin must choose one of the three statuses; there is no default | | |
| C | Another default (write it) | | |
| D | Not decided yet | | |

**Q2. Changing the status after creation (BQ-023)**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | The System Admin can move freely between any two of the three statuses | ✅ | ✅ |
| B | A workflow is required (Good to Needs maintenance to Out of service) with notes | | |
| C | The status is read-only after creation | | |
| D | Not decided yet | | |

**Outcome:** Approved: Q1 option A and Q2 option A chosen on 2026-12-16 (see [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md)).

## Decision
**Status at creation.** A new asset's status defaults to **Good**. The System Admin may keep Good or choose Needs maintenance or Out of service before saving. The status is required when the asset is saved (see [PRD-013](PRD-013-asset-core-data-fields.md)).

**Changing the status.** After creation, the System Admin can change an asset's status from any one of the three statuses to any other status. There is no maintenance workflow, no restricted transition, and no required note or reason. There is no status-change history in the current scope; the asset holds its current status.

Only the System Admin can change an asset's status; the Viewer cannot change it (see [PRD-001](PRD-001-user-roles-and-permissions.md)). The status set remains exactly Good, Needs maintenance, and Out of service ([PRD-014](PRD-014-asset-statuses.md)).

## Consequences
- The asset form preselects Good; the System Admin can change it before saving.
- Any status can be changed to any other status at any time by the System Admin.
- No status workflow, transition rules, or status-history screen are required.
- On the next load, the asset list, the map ([PRD-024](PRD-024-map-assets-by-status.md)), and the dashboard counts ([PRD-029](PRD-029-dashboard-indicators.md)) reflect the new status.
- A Viewer sees the recorded status but has no control to change it.

## Acceptance criteria
- **Given** a System Admin opening a new asset form, **When** the form loads, **Then** the status is preselected as Good.
- **Given** a new asset form, **When** the System Admin changes the status to Needs maintenance and saves, **Then** the asset is saved with Needs maintenance.
- **Given** a new asset form, **When** the status is left as Good and the required fields are filled, **Then** the asset is saved with Good.
- **Given** a saved asset, **When** the System Admin changes its status from Good to Out of service, **Then** the new status is saved without requiring a note.
- **Given** a saved asset, **When** the System Admin changes its status from Out of service to Needs maintenance, **Then** the new status is saved.
- **Given** a saved asset with a photo and other fields, **When** its status changes, **Then** the other fields remain unchanged.
- **Given** a Viewer, **When** they attempt to change an asset's status, **Then** the system blocks the action.
- **Given** a status change is saved, **When** the list, map, and dashboard next load, **Then** each reflects the new status.
- **Given** a saved asset, **When** its record is inspected, **Then** it holds only its current status and no status-change history is exposed.
