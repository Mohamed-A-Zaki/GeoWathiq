# FEAT-002: Asset registry

- **Status:** Designing
- **Date:** 2026-12-11
- **Epic:** None
- **Depends on:** [FEAT-001](FEAT-001-foundation-access.md)
- **Issue:** [#2](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/2)

## Summary
Provide the core registry for field assets. System Admins can create and maintain assets and their categories, and users can find assets through search and filters.

## In scope
- Asset CRUD for System Admin (asset number, name, category, status, location, photo, notes, registration date).
- Asset statuses: Good, Needs maintenance, Out of service.
- Asset category management (e.g., light poles, trees, guide signs).
- Viewing, searching, and filtering assets.

## Out of scope
- Map visualization and proximity detection (lives in [FEAT-003](FEAT-003-geo-map.md)).
- Dashboard aggregates (lives in [FEAT-004](FEAT-004-dashboard.md)).
- Roles and access control (lives in [FEAT-001](FEAT-001-foundation-access.md)).
