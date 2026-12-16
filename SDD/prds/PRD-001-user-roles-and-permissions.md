# PRD-001: User roles and permissions

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (BQ-036 confirmed the two roles only, with no per-user granular permissions)
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** None (project-wide)
- **Related:** [PRD-003](PRD-003-account-management.md), [PRD-007](PRD-007-unauthorized-access-handling.md), [PRD-008](PRD-008-dashboard-visibility.md), [PRD-046](PRD-046-security-requirements-baseline.md)

## Context
GeoWathiq (جيو واثق) is used by a government entity to manage field assets. The business description defines two user types with different responsibilities. A clear, system-wide permission boundary is required so every feature enforces the same access rules.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
The system has exactly two roles, and every user has exactly one role:

- **System Admin (مدير النظام):** can manage assets, asset categories, and user accounts; can view all data and the dashboard.
- **Viewer (مستخدم الاستعراض):** can view and search assets, view them on the map, and view the dashboard; the Viewer cannot create, edit, delete, or manage any data or account.

Permissions apply across the whole system. The backend enforces every permission; hiding an interface element is not sufficient (see [PRD-007](PRD-007-unauthorized-access-handling.md)). Dashboard visibility is defined in [PRD-008](PRD-008-dashboard-visibility.md). Account management is defined in [PRD-003](PRD-003-account-management.md).

## Consequences
- Every create, update, or delete action on assets and categories is restricted to the System Admin.
- The Viewer can read assets, search, use the map, and view the dashboard, but cannot modify data.
- The role is the unit of permission; the current scope does not define per-user granular permissions, and the owner confirmed on 2026-12-16 that the two roles only are in scope (BQ-036). If granular permissions or a role builder are required later, a new decision is needed.
- Unauthorized attempts are handled per [PRD-007](PRD-007-unauthorized-access-handling.md).

## Acceptance criteria
- **Given** a System Admin, **When** they access an asset, category, or account management action, **Then** the system allows the action.
- **Given** a Viewer, **When** they open the asset list, search, map, or dashboard, **Then** the system allows read-only access.
- **Given** a Viewer, **When** they attempt to create, edit, or delete an asset, category, or account, **Then** the system blocks the action and shows the not-authorized response.
- **Given** any authenticated user, **When** their role is inspected, **Then** the system recognizes exactly one of: System Admin or Viewer.
- **Given** a request sent directly to the backend without using the interface, **When** the user lacks the required role, **Then** the backend rejects the request.
