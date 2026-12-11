# PRD-014: Asset statuses

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-024](PRD-024-map-assets-by-status.md), [PRD-029](PRD-029-dashboard-indicators.md)

## Context
The business tracks the condition of each field asset so maintenance needs and out-of-service assets can be identified. A fixed set of statuses keeps reporting and map distinction consistent across the system.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
An asset has exactly one status, from the following fixed set:
- **Good (بحالة جيدة).**
- **Needs maintenance (يحتاج إلى صيانة).**
- **Out of service (خارج الخدمة).**

A newly created asset defaults to **Good** unless the System Admin selects another status. Only the System Admin can change an asset's status. The set of statuses is fixed; new statuses are not added by users.

The default of Good on creation was an assumed default confirmed by the user in the summary.

## Consequences
- Status values are a fixed enumeration used consistently on the asset list, the map, and the dashboard.
- The label wording for each status in Arabic and English is defined in the design system.

## Acceptance criteria
- **Given** a System Admin creating an asset, **When** they do not choose a status, **Then** the asset is saved with status Good.
- **Given** a System Admin editing an asset, **When** they choose one of the three statuses, **Then** the asset's status changes to that value.
- **Given** an asset, **When** its status is inspected, **Then** it is exactly one of Good, Needs maintenance, or Out of service.
- **Given** a Viewer, **When** they attempt to change an asset's status, **Then** the system blocks the action (see [PRD-007](PRD-007-unauthorized-access-handling.md)).
