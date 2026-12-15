# PRDs

Product requirement decisions for GeoWathiq (جيو واثق). Each PRD records one decision. See the feature map in [../features/README.md](../features/README.md).

## Index

| ID | Title | Status | Feature | Summary |
|---|---|---|---|---|
| [PRD-001](PRD-001-user-roles-and-permissions.md) | User roles and permissions | Approved | None (project-wide) | Two roles (System Admin, Viewer) with system-wide permission boundary. |
| [PRD-002](PRD-002-admin-only-account-provisioning.md) | Admin-only account provisioning | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | Only System Admin creates accounts; no self-registration. |
| [PRD-003](PRD-003-admin-account-management.md) | Admin account management and deletion | Superseded by [PRD-032](PRD-032-account-deletion-creator-protection.md) | [FEAT-001](../features/FEAT-001-foundation-access.md) | Superseded: deletion rules replaced by [PRD-032](PRD-032-account-deletion-creator-protection.md) (creator protection). |
| [PRD-004](PRD-004-arabic-first-language-and-switching.md) | Arabic-first language and switching | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | Arabic default, Arabic/English switch, RTL/LTR, saved preference. |
| [PRD-005](PRD-005-responsive-web-access.md) | Responsive web access | Approved | None (project-wide) | Web app usable on desktop and mobile browsers. |
| [PRD-006](PRD-006-login-identifier-and-authentication.md) | Login identifier and authentication | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | Sign in with email + password; generic invalid-credentials error. |
| [PRD-007](PRD-007-unauthorized-access-handling.md) | Unauthorized access handling | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | Block unauthorized action with "not authorized" message; keep user signed in. |
| [PRD-008](PRD-008-dashboard-visibility-admin-only.md) | Dashboard visibility is admin-only | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | Dashboard visible to System Admin only. |
| [PRD-009](PRD-009-minimum-one-active-admin.md) | Minimum one active admin | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | System must always retain at least one active System Admin. |
| [PRD-010](PRD-010-session-persistence-until-logout.md) | Session persistence until logout | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | Session remains active until manual sign-out. |
| [PRD-011](PRD-011-admin-created-initial-password.md) | Admin-created initial password | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | Admin sets initial password and can reset it; never shown in plain text. |
| [PRD-012](PRD-012-account-core-fields.md) | Account core fields | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | Account fields: name, unique email, role, password, creation time. |
| [PRD-013](PRD-013-asset-core-data-fields.md) | Asset core data fields | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | The eight data items every asset carries and which are required. |
| [PRD-014](PRD-014-asset-statuses.md) | Asset statuses | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | Three fixed statuses; each asset has one, new assets default to Good. |
| [PRD-015](PRD-015-asset-category-management.md) | Asset category management | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | Admin manages categories; every asset belongs to exactly one. |
| [PRD-016](PRD-016-asset-category-fields-and-uniqueness.md) | Asset category fields and uniqueness | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | Unique name + optional description. |
| [PRD-017](PRD-017-asset-number-generation.md) | Asset number generation and uniqueness | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | Auto-generated, unique, read-only asset number. |
| [PRD-018](PRD-018-asset-deletion.md) | Asset deletion | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | Permanent hard delete with confirmation; no restore. |
| [PRD-019](PRD-019-asset-category-deletion-when-in-use.md) | Category deletion when in use | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | Block deleting a category that still has assets. |
| [PRD-020](PRD-020-asset-photo.md) | Asset photo | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | Exactly one photo per asset; required. |
| [PRD-021](PRD-021-asset-location-requirement.md) | Asset location requirement | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | Location is required at registration. |
| [PRD-022](PRD-022-asset-search-and-filtering.md) | Asset search and filtering | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | Search by number/name/category; filter by category/status. |
| [PRD-023](PRD-023-asset-registration-date.md) | Asset registration date | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | Set automatically at creation; not editable. |
| [PRD-024](PRD-024-map-assets-by-status.md) | Assets displayed on the map by status | Approved | [FEAT-003](../features/FEAT-003-geo-map.md) | All assets on the map, markers distinguished by status. |
| [PRD-025](PRD-025-map-asset-details.md) | Asset details on map selection | Approved | [FEAT-003](../features/FEAT-003-geo-map.md) | Selecting a marker shows read-only asset details. |
| [PRD-026](PRD-026-map-search-and-filtering.md) | Map search and filtering | Approved | [FEAT-003](../features/FEAT-003-geo-map.md) | Same search/filter fields as the list, applied to map markers. |
| [PRD-027](PRD-027-map-location-capture.md) | Map location capture via pin | Superseded by [PRD-033](PRD-033-map-location-capture.md) | [FEAT-003](../features/FEAT-003-geo-map.md) | Superseded: capture moved to [FEAT-002](../features/FEAT-002-asset-registry.md) by [PRD-033](PRD-033-map-location-capture.md). |
| [PRD-028](PRD-028-nearby-asset-duplicate-warning.md) | Nearby-asset duplicate warning | Superseded by [PRD-034](PRD-034-nearby-asset-duplicate-warning.md) | [FEAT-003](../features/FEAT-003-geo-map.md) | Superseded: warning moved to [FEAT-002](../features/FEAT-002-asset-registry.md) by [PRD-034](PRD-034-nearby-asset-duplicate-warning.md). |
| [PRD-029](PRD-029-dashboard-indicators.md) | Dashboard indicators | Approved | [FEAT-004](../features/FEAT-004-dashboard.md) | Total assets, by category, by status; admin-only. |
| [PRD-030](PRD-030-dashboard-zero-count-display.md) | Dashboard zero-count display | Approved | [FEAT-004](../features/FEAT-004-dashboard.md) | Every category/status shown, with 0 when empty. |
| [PRD-031](PRD-031-dashboard-total-scope.md) | Dashboard total includes out-of-service assets | Approved | [FEAT-004](../features/FEAT-004-dashboard.md) | Total and by-status counts include out-of-service assets. |
| [PRD-032](PRD-032-account-deletion-creator-protection.md) | Account deletion and asset-creator protection | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | Supersedes [PRD-003](PRD-003-admin-account-management.md); users who created assets cannot be hard-deleted. |
| [PRD-033](PRD-033-map-location-capture.md) | Map location capture via pin | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | Supersedes [PRD-027](PRD-027-map-location-capture.md); location is set by a pin in the asset form. |
| [PRD-034](PRD-034-nearby-asset-duplicate-warning.md) | Nearby-asset duplicate warning | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | Supersedes [PRD-028](PRD-028-nearby-asset-duplicate-warning.md); warn within 50 m but allow saving. |
| [PRD-035](PRD-035-forced-initial-password-change.md) | Forced initial password change for the seeded admin | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | The seeded admin must set a new password before any other function. |
| [PRD-036](PRD-036-registry-list-pagination-and-sorting.md) | Registry list pagination and sorting | Approved | None (project-wide) | Fixed 10 rows per page, newest-first default, and column sorting for the asset, account, and category lists. |
| [PRD-037](PRD-037-role-based-landing-dashboard-home.md) | Role-based landing page and the dashboard as the admin home | Approved | [FEAT-004](../features/FEAT-004-dashboard.md) | System Admin lands on `/` as the Dashboard with welcome, role, quick-access cards, KPIs, and charts; Viewer lands on `/assets`; `/dashboard` redirects to `/`; Home nav item is removed. |

## Not approved (pending)

None.

## Unconfirmed defaults

None (all assumptions were confirmed in the summary before writing).

## Glossary

- **System Admin (مدير النظام):** Role that manages assets/categories/accounts and can view all data and indicators.
- **Viewer (مستخدم الاستعراض):** Role that can view/search assets and view the map; no modification.
- **Asset (أصل):** A field asset managed by the system (defined in [FEAT-002](../features/FEAT-002-asset-registry.md)).
- **Asset category (تصنيف الأصل):** A grouping of assets such as light poles, trees, or guide signs (defined in [FEAT-002](../features/FEAT-002-asset-registry.md)).
- **Asset status (حالة الأصل):** One of Good, Needs maintenance, or Out of service (defined in [FEAT-002](../features/FEAT-002-asset-registry.md)).

## Out of scope / for later ADRs

- Frontend stack: React + Vite, TypeScript, Tailwind v4, shadcn/ui, Zustand, TanStack Query (user-stated; to be recorded as TDRs).
- Backend stack: NestJS v12, TypeScript (user-stated; to be recorded as TDRs).
- Auth mechanism: HTTP-only cookie authentication (user-stated; to be recorded as TDR).
- Database: PostgreSQL + PostGIS (user-stated; to be recorded as TDR/DB design).
- Project structure: separate `frontend/` and `backend/` folders (user-stated; to be recorded as TDR/Architecture).
- Design identity: Saudi Government Minimalism (#176B52, #36566F, IBM Plex Sans Arabic/IBM Plex Sans, RTL-first) (user-stated; to be recorded in Design System).
- Scaffolding via CLIs (Vite, NestJS) — to be done during implementation per architecture/tasks.
