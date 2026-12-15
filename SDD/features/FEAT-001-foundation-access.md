# FEAT-001: Foundation access

- **Status:** Specifying
- **Date:** 2026-12-15
- **Epic:** None
- **Depends on:** None

## Summary
Establish the foundation for GeoWathiq (جيو واثق): the two roles, account administration, username sign-in, session behavior, and the Arabic-first responsive web shell used by every other feature. It ensures only authorized users can access the system and that an administrator can control who can use it.

## In scope
- Two roles with a clear permission boundary: System Admin and Viewer.
- Admin-managed accounts: create, edit, assign or change the role, enable/disable, and reset another user's password; no hard delete.
- Username and password sign-in, with a unique case-insensitive username and a case-sensitive password.
- Session expiry and next-request enforcement after an account is disabled or its role changes.
- Arabic-first interface with Arabic/English switching, RTL/LTR, and a saved language preference.
- Responsive web access on desktop and mobile browsers.

## Out of scope
- Asset and category data management (lives in [FEAT-002](FEAT-002-asset-registry.md)).
- Map display and location capture (lives in [FEAT-002](FEAT-002-asset-registry.md) and [FEAT-003](FEAT-003-geo-map.md)).
- Dashboard indicators (lives in [FEAT-004](FEAT-004-dashboard.md)).
- Technical choices (frameworks, database, hosting, API shape) are recorded later as TDRs.
