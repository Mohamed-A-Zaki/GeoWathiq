# PRD-027: Map location capture via pin

- **Status:** Superseded by [PRD-033](PRD-033-map-location-capture.md)
- **Date:** 2026-12-15
- **Baseline:** v2 (the v1 decision is retained only for traceability)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-021](PRD-021-asset-location-requirement.md), [PRD-033](PRD-033-map-location-capture.md), [PRD-034](PRD-034-nearby-asset-duplicate-warning.md)

## Context
The v1 baseline required the System Admin to set an asset's location with a map pin and excluded a device-GPS shortcut. The v2 business owner kept the pin as the primary method but allowed device GPS as an optional enhancement, so the v1 record no longer states the current decision.

## Options offered and your choice
**Question:** How does the System Admin set an asset's location on the map?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Pin on the map | ✅ | ✅ |
| B | Device GPS current location | | |
| C | Both GPS and pin | | |
| D | Not decided yet | | |

**Outcome:** Superseded: the v1 pin-only decision was replaced by [PRD-033](PRD-033-map-location-capture.md) on 2026-12-15.

## Decision
Superseded. The v1 pin-only rule, including the exclusion of device GPS, no longer applies. The current decision is [PRD-033](PRD-033-map-location-capture.md): the pin is the primary capture method and device GPS is an optional enhancement.

## Consequences
- This record has no current behavior of its own; it preserves the v1 decision for traceability.
- The current rules, including the Saudi Arabia boundary and the nearby-asset check, are in [PRD-021](PRD-021-asset-location-requirement.md), [PRD-033](PRD-033-map-location-capture.md), and [PRD-034](PRD-034-nearby-asset-duplicate-warning.md).

## Acceptance criteria
None in this record. The current acceptance criteria are in [PRD-033](PRD-033-map-location-capture.md).
