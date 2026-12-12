# FEAT-001: Foundation access

- **Status:** Building
- **Date:** 2026-12-11
- **Epic:** None
- **Depends on:** None
- **Issue:** [#1](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/1)

## Summary
Establish the project foundation for GeoWathiq (جيو واثق): user roles and permissions, account access, and the baseline web experience (Arabic-first RTL with English support) used by all later features. It ensures only authorized users can access the system and that admins can manage who can use it.

## In scope
- Two roles with clear permissions: System Admin and Viewer.
- Admin-managed user accounts (create, edit, delete) and login using email and password.
- Session behavior and access-control enforcement (authorized access only, clear denial for unauthorized actions).
- Arabic-first interface with Arabic/English switching and saved language preference, working on desktop and mobile browsers.

## Out of scope
- Asset and category data management (lives in [FEAT-002](FEAT-002-asset-registry.md)).
- Map display and location capture (lives in [FEAT-002](FEAT-002-asset-registry.md) and [FEAT-003](FEAT-003-geo-map.md)).
- Dashboard indicators (lives in [FEAT-004](FEAT-004-dashboard.md)).
- Technical choices (frameworks, database, hosting, API shape) — recorded later as TDRs.
