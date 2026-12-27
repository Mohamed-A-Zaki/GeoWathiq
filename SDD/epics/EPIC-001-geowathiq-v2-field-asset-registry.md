# EPIC-001: GeoWathiq v2 field asset registry

- **Status:** Done
- **Updated:** 2026-12-27 (Done again after [TASK-102](../tasks/TASK-102-restore-password-reset-notice.md) and [TASK-104](../tasks/TASK-104-platform-integration-fixtures.md) completed; all four features [FEAT-001](../features/FEAT-001-foundation-access.md), [FEAT-002](../features/FEAT-002-asset-registry.md), [FEAT-003](../features/FEAT-003-geo-map.md), and [FEAT-004](../features/FEAT-004-dashboard.md) are Done)
- **Previous completion:** 2026-12-20 (all four features [FEAT-001](../features/FEAT-001-foundation-access.md), [FEAT-002](../features/FEAT-002-asset-registry.md), [FEAT-003](../features/FEAT-003-geo-map.md), and [FEAT-004](../features/FEAT-004-dashboard.md) are Done; [TASK-056](../tasks/TASK-056-map-locate-selected-asset.md) was the final task)
- **Date:** 2026-12-17
- **Issue:** [#102](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/102)

## Summary
GeoWathiq (جيو واثق) is a bilingual Arabic-first web application for a Saudi public-facilities authority to inventory field assets, record their data and geographic locations inside the Kingdom of Saudi Arabia, and track their condition. This epic groups the four v2 baseline features — Foundation access ([FEAT-001](../features/FEAT-001-foundation-access.md)), Asset registry ([FEAT-002](../features/FEAT-002-asset-registry.md)), Interactive map ([FEAT-003](../features/FEAT-003-geo-map.md)), and Dashboard ([FEAT-004](../features/FEAT-004-dashboard.md)) — that deliver the runnable local trial for System Admins and Viewers at the initial usage volume of 50 accounts and 10,000 assets.

## In scope
- Two roles: System Admin (manages assets, categories, accounts; sees all data and indicators) and Viewer (read-only view, search, map).
- Admin-managed local accounts (username, full name, password, role, status): no email, self-registration, SSO/Nafath, or hard delete; at least one active System Admin; separate edit/password reset; sessions expire, changes apply next request.
- Field assets: automatic unique non-editable number; required name (≤100 chars), category, status, location in Saudi Arabia; optional JPG/PNG photo (≤5 MB), notes (≤1,000 chars); automatic non-editable registration date (DD/MM/YYYY Gregorian, Riyadh time).
- Bilingual categories (Arabic and English names required, unique per language), three seeded categories, deletion blocked while in use.
- Statuses Good (default), Needs maintenance, Out of service with free changes; soft delete retained indefinitely; 10 m same-category non-blocking nearby warning.
- Shared search/filters (name/number, category, status, inclusive date range) with Arabic/English normalization and relevance order; read-only map by status with details; dashboard home (both roles): total, category/status counts, including zeros.
- Arabic-first, Arabic/English switch, RTL/LTR; responsive on current Chrome, Edge, Firefox, Safari; security baseline; page load ≤3 s, search/filter ≤2 s; local trial with backup/restore, logs, measurement.

## Out of scope
- Excel/CSV import, Excel/PDF export, and additional reports.
- SSO, Nafath, self-registration, account email field, and granular per-user permissions or a role builder.
- Business audit trail or history screen; restore function or deleted-records screen.
- Written addresses or geocoding; mandatory dashboard drill-down, advanced analytics, or extra dashboard filters.
- Native mobile applications, production hosting commitments, paid services or external hosting without prior approval; future hosting inside Saudi Arabia remains possible.
