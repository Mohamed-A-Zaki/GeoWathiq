# PRD-023: Asset registration date

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-013](PRD-013-asset-core-data-fields.md)

## Context
The business lists a registration date among the asset's data. Its source must be defined so the date is consistent and cannot be back-dated or altered manually.

## Options offered and your choice
**Question:** How is the asset registration date set?

## Decision
The system sets the asset's registration date automatically when the asset is created, using the system's current date, and the date is not editable afterward.

The automatic, non-editable behavior was an assumed default confirmed by the user in the summary.

## Consequences
- The registration date accurately reflects when the asset was added.
- The System Admin never enters or changes the registration date.
- The date is displayed with the asset details but is read-only.

## Acceptance criteria
- **Given** a System Admin saving a new asset, **When** the save succeeds, **Then** the registration date is set to the current date without the admin entering it.
- **Given** a saved asset, **When** the System Admin edits the asset, **Then** the registration date cannot be changed.
- **Given** a saved asset, **When** its details are viewed, **Then** its registration date is displayed.
