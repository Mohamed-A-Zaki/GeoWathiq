# FEAT-002: Asset registry

- **Status:** Specifying
- **Date:** 2026-12-15
- **Epic:** None
- **Depends on:** [FEAT-001](FEAT-001-foundation-access.md)

## Summary
Provide the core registry for field assets. System Admins can create and maintain assets and their categories, and both roles can find assets through search and filters.

## In scope
- Asset records with an automatic asset number, name, category, status, location, optional photo, optional notes, and registration date.
- Asset statuses: Good, Needs maintenance, Out of service.
- Asset category management with an Arabic name and an English name, both required and unique within their language.
- Location capture by a map pin, with an optional device-GPS shortcut, inside Saudi Arabia.
- Nearby-asset warning at 10 metres or less, same category only, warning without blocking.
- Soft deletion of assets, with no restore screen in the current scope.
- Viewing, searching, and filtering assets.

## Out of scope
- The read-only map view: markers by status, details, and map search/filter (lives in [FEAT-003](FEAT-003-geo-map.md)).
- Dashboard aggregates (lives in [FEAT-004](FEAT-004-dashboard.md)).
- Roles and access control (lives in [FEAT-001](FEAT-001-foundation-access.md)).
