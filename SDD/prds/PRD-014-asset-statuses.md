# PRD-014: Asset statuses

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; the default and change rules are pending in [PRD-038](PRD-038-asset-status-assignment-and-changes.md))
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-038](PRD-038-asset-status-assignment-and-changes.md)

## Context
The business brief defines three asset conditions. The system needs a fixed vocabulary so lists, the map, filters, and dashboard counts use the same statuses.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
The system defines exactly three asset statuses:

- **Good (بحالة جيدة)**
- **Needs maintenance (يحتاج إلى صيانة)**
- **Out of service (خارج الخدمة)**

The set is fixed. Users cannot create, rename, or delete statuses. When a status is recorded for an asset, it must be exactly one of the three. Whether the status is required when an asset is registered is part of the required-fields decision in [PRD-013](PRD-013-asset-core-data-fields.md). The default status for a new asset and how the status may change are defined in [PRD-038](PRD-038-asset-status-assignment-and-changes.md).

## Consequences
- Lists, filters, the map, and the dashboard use the same three status labels.
- The status vocabulary is stable for reporting.
- A recorded status is always one of the three values; an unknown value is invalid.
- The default and transition rules are pending in [PRD-038](PRD-038-asset-status-assignment-and-changes.md).

## Acceptance criteria
- **Given** an asset with a recorded status, **When** its status is inspected, **Then** it is exactly one of Good, Needs maintenance, or Out of service.
- **Given** an asset form, **When** the user selects a status outside the three values, **Then** the system rejects it.
- **Given** an administrator managing statuses, **When** they look for a create, rename, or delete status action, **Then** no such action is available.
- **Given** a status filter, **When** it is shown, **Then** it offers exactly the three fixed statuses.
