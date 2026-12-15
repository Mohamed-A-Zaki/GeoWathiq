# PRD-023: Asset registration date

- **Status:** Not approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision is pending; the archived v1 record is historical)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-013](PRD-013-asset-core-data-fields.md)

## Context
Every asset record needs a registration date so users can tell when it entered the registry. The v1 system set the date automatically and made it read-only; the owner has not yet re-confirmed that behavior in the v2 baseline.

## Options offered and your choice
**Question (BQ-024):** Is the registration date set automatically or entered by the admin?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Automatic, not editable (v1) | ✅ | |
| B | Automatic but editable by the admin | | |
| C | Entered by the admin | | |
| D | Not decided yet | ✅ | |

**Outcome:** Not approved: option D (not decided yet). Recommended: option A.

## Decision
Not decided yet. Recommended: option A — the system sets the registration date automatically at creation and the date is not editable. To be approved later.

The asset record includes a registration date regardless of the choice. The exact behavior — automatic or entered, editable or fixed — is pending.

## Consequences
- The asset form and the data model cannot finalize the date behavior until this is approved.
- If backdated records are needed for migration, option B or C may be required.
- The date is displayed with the asset details once the behavior is approved.

## Acceptance criteria
To be defined once the decision is approved. The following holds regardless:
- **Given** a saved asset, **When** its details are viewed, **Then** a registration date is shown.
- **Given** an asset creation, **When** the asset is saved, **Then** the registration date is recorded according to the approved behavior.
