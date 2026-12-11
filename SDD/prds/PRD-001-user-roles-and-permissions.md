# PRD-001: User roles and permissions

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** None (project-wide)
- **Related:** [PRD-007](PRD-007-unauthorized-access-handling.md), [PRD-008](PRD-008-dashboard-visibility-admin-only.md)

## Context
GeoWathiq (جيو واثق) is used by a government entity to manage field assets. The business description defines two user types with different responsibilities. A clear, system-wide permission boundary is required so later features (assets, map, dashboard) enforce the same access rules.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
The system has exactly two roles:
- **System Admin (مدير النظام):** can manage assets and asset categories, and can view all data and indicators.
- **Viewer (مستخدم الاستعراض):** can view assets, search for them, and view them on the map; the Viewer cannot modify any data.

Role permissions apply across the whole system. A user has exactly one role.

## Consequences
- Every create/update/delete action on assets and categories is restricted to System Admin (detailed in [FEAT-002](../features/FEAT-002-asset-registry.md) PRDs).
- Dashboard visibility is restricted per [PRD-008](PRD-008-dashboard-visibility-admin-only.md).
- Unauthorized attempts are handled per [PRD-007](PRD-007-unauthorized-access-handling.md).
- Account management capabilities are defined separately in [PRD-002](PRD-002-admin-only-account-provisioning.md) and [PRD-032](PRD-032-account-deletion-creator-protection.md).

## Acceptance criteria
- **Given** a System Admin user, **When** they access an asset/category management action, **Then** the system allows the action.
- **Given** a Viewer user, **When** they access the asset list, search, or map view, **Then** the system allows read-only access.
- **Given** a Viewer user, **When** they attempt to create, edit, or delete an asset or category, **Then** the system blocks the action (see [PRD-007](PRD-007-unauthorized-access-handling.md)).
- **Given** any authenticated user, **When** their role is inspected, **Then** the system recognizes exactly one of: System Admin or Viewer.
