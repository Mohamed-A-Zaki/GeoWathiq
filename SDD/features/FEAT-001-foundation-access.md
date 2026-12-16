# FEAT-001: Foundation access

- **Status:** Planning
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (final approved decisions recorded; Business Analysis, Engineering Planning, and Product Design / Design System stages approved; moved to Planning)
- **Epic:** [EPIC-001](../epics/EPIC-001-geowathiq-v2-field-asset-registry.md)
- **Depends on:** None
- **Issue:** [#103](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/103)

## Summary
Establish the foundation for GeoWathiq (جيو واثق): the two roles, account administration, username sign-in, session behavior, and the Arabic-first responsive web shell used by every other feature. It ensures only authorized users can access the system and that an administrator can control who can use it.

## In scope
- Two roles with a clear permission boundary: System Admin and Viewer; no per-user granular permissions or role builder.
- Admin-managed accounts: create, edit, assign or change the role, enable/disable, and reset another user's password; no hard delete.
- Account fields: username, full name, password, role, and account status; no email field (mandatory or optional).
- Username and password sign-in, with a unique case-insensitive username and a case-sensitive password; local accounts only, no SSO or Nafath, no self-registration.
- No forced password change at first sign-in.
- At least one active System Admin at all times; an admin cannot disable their own account or change their own role.
- Session expiry and next-request enforcement after an account is disabled or its role changes.
- Arabic-first interface with Arabic/English switching, RTL/LTR, and a saved language preference.
- Responsive web access on desktop and mobile browsers; current stable Chrome, Edge, Firefox, and Safari.
- Security baseline and page-load performance target (see [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md)).

## Out of scope
- Asset and category data management (lives in [FEAT-002](FEAT-002-asset-registry.md)).
- Map display and location capture (lives in [FEAT-002](FEAT-002-asset-registry.md) and [FEAT-003](FEAT-003-geo-map.md)).
- Dashboard indicators (lives in [FEAT-004](FEAT-004-dashboard.md)).
- SSO, Nafath, self-registration, account email, account hard delete, and granular per-user permissions.
- Technical choices (frameworks, database, hosting, API shape, session values, hashing) are recorded later as TDRs.
