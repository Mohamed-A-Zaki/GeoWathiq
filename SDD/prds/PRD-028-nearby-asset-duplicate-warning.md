# PRD-028: Nearby-asset duplicate warning

- **Status:** Superseded by [PRD-034](PRD-034-nearby-asset-duplicate-warning.md)
- **Date:** 2026-12-15
- **Baseline:** v2 (the v1 decision is retained only for traceability)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-021](PRD-021-asset-location-requirement.md), [PRD-033](PRD-033-map-location-capture.md), [PRD-034](PRD-034-nearby-asset-duplicate-warning.md)

## Context
The v1 baseline warned about any existing asset within 50 metres. The v2 business owner narrowed the check to 10 metres or less and to assets of the same category, excluding soft-deleted assets and the asset being edited. The v1 distance and scope are therefore replaced.

## Options offered and your choice
**Q1. At what distance should the system warn about a nearby existing asset?**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | 10 metres | ✅ | |
| B | 25 metres | | |
| C | 50 metres | | ✅ |
| D | Not decided yet | | |

**Q2. When a nearby asset is found, should the system warn or block?**

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Warn but allow saving | ✅ | ✅ |
| B | Block saving until the admin confirms | | |
| C | Not decided yet | | |

**Outcome:** Superseded: the v1 50-metre, all-category warning was replaced by [PRD-034](PRD-034-nearby-asset-duplicate-warning.md) on 2026-12-15.

## Decision
Superseded. The current decision is [PRD-034](PRD-034-nearby-asset-duplicate-warning.md): a warning at 10 metres or less, same category only, soft-deleted assets and the asset being edited excluded, and saving is not blocked.

## Consequences
- This record has no current behavior of its own; it preserves the v1 decision for traceability.
- The current distance, category scope, edit exclusions, and warning behavior are in [PRD-034](PRD-034-nearby-asset-duplicate-warning.md).

## Acceptance criteria
None in this record. The current acceptance criteria are in [PRD-034](PRD-034-nearby-asset-duplicate-warning.md).
