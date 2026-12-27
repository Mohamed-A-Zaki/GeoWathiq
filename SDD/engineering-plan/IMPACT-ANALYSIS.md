# Impact Analysis — GeoWathiq v1 baseline to v2 correction cycle

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Baseline:** v1 archived at tag `v1-baseline`; v2 work on `baseline/v2`
- **Inputs:** [PRDs](../prds/README.md), [Business Analysis](../BUSINESS-ANALYSIS.md), [TDRs](../tdrs/README.md), [DATABASE.md](../DATABASE.md), [Design system](../design-system/README.md), [ARCHITECTURE.md](../ARCHITECTURE.md)
- **Related:** [Product Design](../product-design/README.md), [Engineering plan](README.md), [Tasks](../tasks/README.md), [Stage approval record](../open-questions/APPROVALS-2026-12-16.md)

## 1. Purpose and method

This analysis records what the v2 correction cycle **reuses**, **adjusts**, **removes**, and **adds** relative to the frozen v1 baseline, so healthy v1 code and specs are kept instead of rebuilt. Classification uses the four required categories from the process ([PROCESS.md](../PROCESS.md)) and is applied at three levels: product/spec decisions, application areas/components, and planning work packages. Nothing is implemented by this analysis.

## 2. Spec-level impact and supersessions

All 43 current PRDs are Approved (Business Analysis stage approved 2026-12-16; the search relevance addition [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md) was approved later the same day in [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md)). All 24 TDRs, 18 database decisions, and 44 architecture rules are Approved (Engineering Planning stage approved 2026-12-16). The Product Design package and `DS-001` to `DS-039` were approved separately on 2026-12-16 in the Product Design stage; [DS-040](../design-system/README.md#ds-040) was approved by the technical owner on 2026-12-18 in [ANSWERS-2026-12-18-visual-parity.md](../open-questions/ANSWERS-2026-12-18-visual-parity.md), superseding [DS-011](../design-system/README.md#ds-011).

| Superseded v1/v2 record | Current replacement | Reason |
|---|---|---|
| [PRD-012](../prds/PRD-012-account-core-fields.md) (superseded; account core fields) | [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | Account fields finalized with edit/password-reset separation, no email, no forced change |
| [PRD-027](../prds/PRD-027-map-location-capture.md) (superseded; map location capture) | [PRD-033](../prds/PRD-033-map-location-capture.md) | Pin capture retained; optional device-GPS shortcut restored as enhancement |
| [PRD-028](../prds/PRD-028-nearby-asset-duplicate-warning.md) (superseded; nearby-asset warning) | [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md) | 10 m proximity warning made non-blocking with clearer same-category/deleted/current exclusions |
| [PRD-032](../prds/PRD-032-account-deletion-and-creator-protection.md) (superseded; account deletion/creator protection) | [PRD-003](../prds/PRD-003-account-management.md) | Accounts are never deleted; enable/disable instead |
| [PRD-035](../prds/PRD-035-forced-initial-password-change.md) (superseded; forced initial password change) | [PRD-011](../prds/PRD-011-initial-password-and-reset.md) | No forced password change; initial password set by admin and separate reset action |

New v2 PRDs without a one-to-one v1 predecessor: [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md) (soft-deleted retention/no restore/purge), [PRD-046](../prds/PRD-046-security-requirements-baseline.md) (outcome-based security baseline), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md) (account fields and edit/reset separation), [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md) (search relevance ordering of asset list results). PRDs whose rules were materially corrected by recorded owner answers include [PRD-003](../prds/PRD-003-account-management.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-010](../prds/PRD-010-session-duration.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-024](../prds/PRD-024-map-assets-by-status.md), [PRD-029](../prds/PRD-029-dashboard-indicators.md)–[PRD-031](../prds/PRD-031-dashboard-total-scope.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md)–[PRD-042](../prds/PRD-042-date-display-and-timezone.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md) (all current approved versions live in [prds/](../prds/README.md)).

## 3. Area classification (Reuse / Adjust / Remove / New)

### 3.1 Stack, platform, and backend structure

| v1 area | Classification | v2 change | Source |
|---|---|---|---|
| TypeScript strict setup, Node.js, package workspaces | Reuse | No change to language/compiler model | [TDR-001](../tdrs/TDR-001-typescript.md) |
| React + Vite SPA, client-side routing, lazy feature routes | Reuse | Keep; add measured page-load conditions and public feature entry points | [TDR-002](../tdrs/TDR-002-react-vite-spa.md), [ARCH-010](../ARCHITECTURE.md#arch-010) |
| Tailwind v4 token mapping, shadcn/ui + Radix, Lucide icons, fonts | Reuse | Tokens refined for v2 design system; no component library change | [TDR-003](../tdrs/TDR-003-tailwind-v4.md), [TDR-004](../tdrs/TDR-004-shadcn-ui.md) |
| Zustand client stores + TanStack Query server state | Reuse | Explicit split: server data never copied into Zustand; invalidation keys for list/map/dashboard | [TDR-005](../tdrs/TDR-005-zustand.md), [TDR-006](../tdrs/TDR-006-tanstack-query.md), [ARCH-032](../ARCHITECTURE.md#arch-032) |
| NestJS modules/controllers/services + guards | Adjust | Feature-first modules aligned to domains; controller → service → data-access; new auth/users/categories/assets/dashboard/storage boundaries | [TDR-007](../tdrs/TDR-007-nestjs-v12.md), [ARCH-001](../ARCHITECTURE.md#arch-001), [ARCH-005](../ARCHITECTURE.md#arch-005) |
| PostgreSQL + PostGIS geography location | Reuse | Keep `geography(Point,4326)` + GiST; add proximity queries for 10 m warning, map feed, and shared filters | [TDR-008](../tdrs/TDR-008-postgres-postgis.md), [DB-006](../DATABASE.md#db-006) |
| REST `/api/v1` + OpenAPI + class-validator DTOs | Adjust | Shared error envelope, fixed 10-row pagination metadata/clamping, field-level error codes, photo multipart, dashboard summary, map feed, nearby query | [TDR-012](../tdrs/TDR-012-rest-api-openapi.md), [ARCH-028](../ARCHITECTURE.md#arch-028), [ARCH-030](../ARCHITECTURE.md#arch-030) |
| TypeORM entities + versioned migrations + seeds | Adjust | UUID v7 app IDs, native enums, functional unique indexes, partial/GiST/GIN indexes, soft-delete queries, idempotent setup and opt-in demo seeds | [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [DATABASE.md](../DATABASE.md) |
| Error handling and logging | Adjust | One translated error envelope; structured technical/security logs with restricted access and no credentials; no business audit trail | [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [ARCH-028](../ARCHITECTURE.md#arch-028) |
| Local trial hosting and environment setup | Adjust | Runnable local trial with env config, documented backup/restore, log handling, future KSA hosting kept possible; no paid/cloud commitment | [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [DELIVERY-AND-OPERATIONS.md](DELIVERY-AND-OPERATIONS.md) |
| Testing stack (Vitest, Jest/Supertest, Playwright) | Remove | Removed on 2026-12-27 under the owner's no-testing directive: no test suites, test files, fixtures, harnesses, scripts, test-only dependencies, configs, or evidence; verification is production builds, type checks, ESLint, Prettier where configured, and concise manual/runtime checks; the opt-in demo dataset remains for manual performance observation | [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [ARCH-078](../ARCHITECTURE.md#arch-078) (supersedes [TDR-020](../tdrs/TDR-020-testing-strategy.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)) |
| ESLint, Prettier, import boundaries | Reuse | Keep tooling; enforce feature public entry points/layer boundaries via rules and review | [TDR-021](../tdrs/TDR-021-lint-format-eslint-prettier.md), [ARCH-034](../ARCHITECTURE.md#arch-034) |

### 3.2 Identity, accounts, and access

| v1 area | Classification | v2 change | Source |
|---|---|---|---|
| Two roles (System Admin, Viewer) and backend authorization | Reuse | Keep roles; no granular permissions; authorization re-read per request | [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [ARCH-029](../ARCHITECTURE.md#arch-029) |
| Email sign-in / email account field | Remove | No email field (mandatory or optional), no email column/spec; username-only sign-in | [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md) |
| Username uniqueness and sign-in | Adjust | Case-insensitive `lower(username)` uniqueness across all accounts including disabled; case-sensitive password; generic error | [PRD-006](../prds/PRD-006-username-and-authentication.md), [DB-009](../DATABASE.md#db-009) |
| Account create/edit and initial password | Adjust | Create collects initial password; edit full name/username/role/status with no password field; separate explicit reset-password action; no forced first-login change | [PRD-003](../prds/PRD-003-account-management.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md) |
| Account hard delete / creator-protection deletion rules | Remove | Accounts never deleted; rows retained; enable/disable instead; creator FK RESTRICT | [PRD-003](../prds/PRD-003-account-management.md), [DB-003](../DATABASE.md#db-003) |
| Account status, self and last-active-admin protection | New | Active/inactive status; admin cannot disable self/change own role; transaction prevents zero active System Admins | [PRD-009](../prds/PRD-009-minimum-one-active-admin.md), [ARCH-041](../ARCHITECTURE.md#arch-041) |
| Password hashing and policy | Adjust | Argon2id per-password salt; 8–128 printable case-sensitive characters; never trimmed/echoed/logged; parameters recorded | [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md) |
| HttpOnly cookie auth + sessions | Adjust | Signed stateless JWT HttpOnly cookie; approved 30 min idle / 8 h absolute; sliding refresh capped by absolute expiry; per-request active/role re-read; sign-out clears cookie; no session table | [TDR-009](../tdrs/TDR-009-http-only-cookie-auth.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md) |
| CSRF protection | Adjust | SameSite=Lax plus Origin/Referer check for all mutating requests | [ARCH-037](../ARCHITECTURE.md#arch-037) |
| First-admin bootstrap / recovery | New | Idempotent setup seed from deployment env credentials; admin-assisted password reset only; no self-service recovery | [DB-004](../DATABASE.md#db-004), [DELIVERY-AND-OPERATIONS.md](DELIVERY-AND-OPERATIONS.md) |
| Role-based landing redirect | Remove | Both roles land on dashboard `/`; no separate home or role redirect | [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md), [ARCH-039](../ARCHITECTURE.md#arch-039) |
| Not-authorized experience | Adjust | Localized not-authorized view for Viewer admin routes; backend always enforces 401/403 | [PRD-007](../prds/PRD-007-unauthorized-access-handling.md) |
| Unauthorized/account UI screens | Adjust | Remove email/forced-change visuals; add separate create/edit/reset/status dialogs and protection messages | [DS-034](../design-system/README.md#ds-034), [TEC-SPEC-FEAT-001](TECH-SPEC-FEAT-001.md) |

### 3.3 Categories and assets

| v1 area | Classification | v2 change | Source |
|---|---|---|---|
| Asset fields, list, form, detail | Adjust | Required name ≤100 (duplicates allowed), category, status, location inside KSA; optional photo and notes ≤1,000; auto non-editable asset number and registration date; limits mirrored front/back | [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-023](../prds/PRD-023-asset-registration-date.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md) |
| Category CRUD and in-use deletion guard | Adjust | Bilingual names required/unique per language (English case-insensitive), optional description ≤500; deletion blocked while any asset row incl. soft-deleted uses it; pagination/sorting | [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) |
| Initial three categories | Reuse / Adjust | Keep light poles, trees, guide signs as seeded data; now manageable bilingual categories (not immutable) | [PRD-043](../prds/PRD-043-initial-category-data.md), [DB-012](../DATABASE.md#db-012) |
| Asset number generation | Adjust | Immutable unique prefixed sequence string `AST-` + padded sequence | [PRD-017](../prds/PRD-017-asset-number-generation.md), [DB-002](../DATABASE.md#db-002) |
| Status set and assignment | Adjust | Three fixed statuses; new asset defaults to Good; any-to-any status change without reason/history | [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md) |
| Required asset photo | Remove | Photo optional zero or one JPG/PNG ≤5 MB; asset saves without photo; details handle no photo | [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-025](../prds/PRD-025-map-asset-details.md) |
| Photo storage and serving | New / Adjust | Storage abstraction + local disk private uploads dir, magic-byte + extension validation, non-guessable keys, authenticated serving, atomic replace, file retained with soft-deleted asset | [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [ARCH-038](../ARCHITECTURE.md#arch-038), [DB-013](../DATABASE.md#db-013) |
| Location capture pin and optional GPS | Adjust | Leaflet pin click/drag required inside KSA; optional device-GPS shortcut; no address/geocoding; accessible coordinate inputs | [PRD-021](../prds/PRD-021-asset-location-requirement.md), [PRD-033](../prds/PRD-033-map-location-capture.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md) |
| Nearby duplicate warning | Adjust | 10 m or less, same category only, non-deleted excluding current asset, on create and location/category edit; warning lists matches and never blocks saving | [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md), [ARCH-016](../ARCHITECTURE.md#arch-016) |
| Soft delete | Adjust | `DELETE` sets `deleted_at`; confirmation required; excluded from list/search/map/dashboard; row and photo retained indefinitely; no auto-purge/restore | [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [DB-007](../DATABASE.md#db-007) |
| Search and filters | Adjust / New | Partial case-insensitive name/number search + Arabic/English normalization; category/status/inclusive Riyadh date range with one-sided bounds; same matching rules on list and map; stored normalized `name_search` + GIN trigram; `%`/`_` escaped; asset list relevance ordering while searching with no column sort (exact full name/asset-number → prefix → partial; ties newest-first; `sort=relevance` contract; map order unchanged) | [PRD-022](../prds/PRD-022-asset-search-and-filtering.md), [PRD-048](../prds/PRD-048-asset-search-relevance-ordering.md), [TDR-024](../tdrs/TDR-024-search-relevance-sort-contract.md), [DB-011](../DATABASE.md#db-011) |
| List pagination and sorting | Adjust | Shared fixed 10-row pages on accounts/categories/assets; default newest first; sortable columns; range line, numbered pages with ellipses, prev/next in reading direction; out-of-range page moves to last page; complete category options regardless of pagination | [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) |
| Address fields and geocoding | Remove | No written address, address search, or reverse geocoding | [PRD-033](../prds/PRD-033-map-location-capture.md), [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md) |
| Import/export, restore screen, business audit | Remove / Out of scope | Not built in first release; no business audit UI; no import/export/restore screens | [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md) |

### 3.4 Interactive map

| v1 area | Classification | v2 change | Source |
|---|---|---|---|
| Leaflet + configurable tile URL, Saudi bounds | Reuse | Keep OSM-compatible configurable tile URL; no reverse geocoding; configurable future KSA tile endpoint | [TDR-015](../tdrs/TDR-015-leaflet-openstreetmap.md) |
| Markers and legend | Adjust | Markers distinguish status by color + glyph; always-present text legend; self-contained divIcon; clusters for 10,000 assets | [PRD-024](../prds/PRD-024-map-assets-by-status.md), [DS-032](../design-system/README.md#ds-032) |
| Map search/filter | Adjust | Same filter rules as asset list via shared service/filter controls; map feed returns every matching non-deleted asset (no 10-row cap); empty state with clear filters | [PRD-026](../prds/PRD-026-map-search-and-filtering.md), [TECH-SPEC-FEAT-003.md](TECH-SPEC-FEAT-003.md) |
| Map details panel | Adjust | Read-only details for both roles; shows asset number, name, category, status, optional photo, optional notes, registration date; no edit controls | [PRD-025](../prds/PRD-025-map-asset-details.md) |
| Map-specific search/date rules or edit actions | Remove | One shared rule set with list; no map-based editing | [PRD-026](../prds/PRD-026-map-search-and-filtering.md) |
| Loading/empty/error/read-only states | New | Explicit loading skeleton, empty (with clear filters), error-with-retry, Viewer read-only | [DS-038](../design-system/README.md#ds-038) |

### 3.5 Dashboard

| v1 area | Classification | v2 change | Source |
|---|---|---|---|
| Dashboard indicators and UI cards | Adjust | Total + by-category + by-status; total includes Out of service, excludes soft-deleted; every category and all three statuses shown including zero; four compact KPI tiles | [PRD-029](../prds/PRD-029-dashboard-indicators.md)–[PRD-031](../prds/PRD-031-dashboard-total-scope.md), [DS-028](../design-system/README.md#ds-028), [DS-029](../design-system/README.md#ds-029) |
| Shared dashboard visibility and landing | Adjust | Both roles land on `/` and see identical read-only dashboard; Viewer nav includes dashboard | [PRD-008](../prds/PRD-008-dashboard-visibility.md), [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md) |
| Role-specific home/redirect | Remove | No role-based redirect or separate home page | [ARCH-039](../ARCHITECTURE.md#arch-039) |
| Aggregate endpoint and zero-fill | New | One backend endpoint returning total, every category, all three statuses with zero counts; cache invalidation after asset mutations | [ARCH-044](../ARCHITECTURE.md#arch-044), [TECH-SPEC-FEAT-004.md](TECH-SPEC-FEAT-004.md) |

### 3.6 Visual language and design system

| v1 area | Classification | v2 change | Source |
|---|---|---|---|
| Deep Saudi Green primary, Slate Blue secondary, cool slate neutrals, IBM Plex Sans Arabic/Latin, sharp minimal radii, border-first elevation, compact density | Reuse | Retain identity and tokens; v2 review confirms and records all token values | [Design system](../design-system/README.md) |
| Status semantic colors and map markers | Adjust | Confirm contrast and add glyph pairing for markers and badges | [DS-007](../design-system/README.md#ds-007), [DS-032](../design-system/README.md#ds-032) |
| Account, login, dashboard, asset form, category screens | Adjust / New | Updated screens/dialogs fit the corrected rules and include loading/empty/error/read-only states | [Product Design](../product-design/README.md), [prototype](../product-design/prototype/geo-wathiq-v2-prototype.html) |
| Email/forced-change visuals, role-specific dashboard redirect | Remove | Removed from all screens | [DS-034](../design-system/README.md#ds-034), [ARCH-039](../ARCHITECTURE.md#arch-039) |
| RTL logical properties, language switch, date/number display | Reuse / Adjust | Keep logic; clarify no hard-coded `dir=ltr`, map not mirrored, Western digits, DD/MM/YYYY Riyadh | [TDR-019](../tdrs/TDR-019-i18n-react-i18next.md), [DS-031](../design-system/README.md#ds-031) |

### 3.7 Operations, security, and verification

| v1 area | Classification | v2 change | Source |
|---|---|---|---|
| Environment configuration | Adjust | Env-based DB URL, JWT secret, cookie settings, session durations, uploads dir, tile URL, log location/level; fail-fast validation | [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [ARCH-027](../ARCHITECTURE.md#arch-027) |
| Local database + migration/seed commands | Reuse / Adjust | Keep local PostgreSQL/PostGIS; migrations include PostGIS/trigram + all constraints; seed first admin, 3 categories; opt-in 50/10,000 demo seed | [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [DB-004](../DATABASE.md#db-004), [DB-014](../DATABASE.md#db-014) |
| Backup/restore for DB + uploads | New | Documented local trial backup/restore and restore drill covering PostgreSQL/PostGIS and private uploads; retention facts documented | [DB-015](../DATABASE.md#db-015), [DELIVERY-AND-OPERATIONS.md](DELIVERY-AND-OPERATIONS.md) |
| Technical/security logs | New | Structured logs, restricted access, approved rotation/retention defaults, credentials never logged; no business audit trail | [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md#5-technical-and-security-logging) |
| Performance targets and measurement | New | 3 s page-load and 2 s search/filter targets verified by documented manual observation in the local trial with the seeded initial volume (50 accounts / 10,000 assets); environment, dataset, and cold/warm states recorded in the task Implementation record; no automated harness | [PRD-072](../prds/PRD-072-performance-and-capacity-targets.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) (supersedes [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md)) |
| Supported browsers and accessibility | Adjust | Current stable Chrome/Edge/Firefox/Safari checked manually in the running app when a change affects them (version recorded); WCAG 2.2 AA baseline, keyboard/focus, zoom, RTL/LTR checked manually; no automated browser or accessibility tools | [PRD-073](../prds/PRD-073-supported-browsers.md), [DS-017](../design-system/README.md#ds-017), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md) (supersedes [PRD-041](../prds/PRD-041-supported-browsers.md)) |
| Stage approvals and measurement | Adjust | Stage deliverable approvals recorded with written owner answers; separate measurement of human/AI/tool/total time/tokens/cost/rework | [PROCESS.md](../PROCESS.md), [MEASUREMENT.md](MEASUREMENT.md) |

## 4. Work packages and task mapping

The work is decomposed into atomic tasks (originally 35: 27 original tasks plus [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) and visual-parity tasks [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) to [TASK-035](../tasks/TASK-035-global-visual-check.md), with later features and the 2026-12-27 no-testing tasks [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md) and [TASK-115](../tasks/TASK-115-apply-no-testing-policy-to-sdd-docs-and-skills.md) added; the technical package, Product Design, and Design System stages were approved 2026-12-16; all 27 original tasks' Q1 planning decisions were answered 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)), [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) on 2026-12-18, the visual-parity route A was approved 2026-12-18 ([answer](../open-questions/ANSWERS-2026-12-18-visual-parity.md)), and on 2026-12-18 the technical owner answered Q1 for the seven visual-parity tasks (option A) and advanced all four features to `Building` in writing ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)); current task status is tracked in [tasks/README.md](../tasks/README.md)):

| Work package | Tasks | Outcome |
|---|---|---|
| Backend/frontend/database foundation | [TASK-001](../tasks/TASK-001-backend-app-foundation-and-security.md), [TASK-003](../tasks/TASK-003-frontend-platform-foundation.md), [TASK-004](../tasks/TASK-004-postgis-typeorm-foundation.md), [TASK-005](../tasks/TASK-005-initial-schema-entities-and-constraints.md), [TASK-006](../tasks/TASK-006-bilingual-app-shell-rtl.md), [TASK-008](../tasks/TASK-008-shared-validation-limits-and-error-contract.md) | Runnable stack, schema, i18n/RTL shell, validation limits |
| Authentication, accounts, seeding | [TASK-002](../tasks/TASK-002-auth-and-session-backend.md), [TASK-007](../tasks/TASK-007-signin-and-route-guards-frontend.md), [TASK-009](../tasks/TASK-009-accounts-administration-backend.md), [TASK-010](../tasks/TASK-010-bootstrap-and-demo-seeds.md), [TASK-020](../tasks/TASK-020-accounts-administration-frontend.md) | Username sign-in, sessions, accounts admin, seed/demo data |
| Categories and assets backend | [TASK-011](../tasks/TASK-011-categories-backend.md), [TASK-012](../tasks/TASK-012-photo-storage-backend.md), [TASK-013](../tasks/TASK-013-assets-core-backend.md), [TASK-014](../tasks/TASK-014-nearby-warning-backend.md), [TASK-015](../tasks/TASK-015-asset-search-filter-sort-pagination-backend.md) | Category/asset APIs, photo storage, nearby query, shared search/filter/list/map feed |
| Asset and category UI | [TASK-016](../tasks/TASK-016-asset-form-frontend.md), [TASK-018](../tasks/TASK-018-asset-location-picker-frontend.md), [TASK-021](../tasks/TASK-021-categories-administration-frontend.md), [TASK-025](../tasks/TASK-025-asset-list-search-ui.md) | Asset form/location picker, category UI, asset list/search/delete UI |
| Map | [TASK-017](../tasks/TASK-017-map-foundation-markers-clustering.md), [TASK-019](../tasks/TASK-019-map-page-filters-details.md) | Markers/clustering canvas, map page with filters and details |
| Dashboard | [TASK-026](../tasks/TASK-026-dashboard-aggregates-backend.md), [TASK-027](../tasks/TASK-027-dashboard-home-frontend.md) | Aggregate endpoint, shared dashboard home/landing |
| Operations, verification, delivery | [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md), [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) (historical; harness removed by [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md)), [TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md), [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md), [TASK-115](../tasks/TASK-115-apply-no-testing-policy-to-sdd-docs-and-skills.md) | Backup/restore/log operations, local trial runbook, removal of test tooling/evidence, and no-testing guidance; performance/accessibility/browser checks are manual ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)) |

Dependency order and parallel waves are in [tasks/README.md](../tasks/README.md); effort ranges and AI-leverage assumptions are in [ESTIMATES.md](ESTIMATES.md).

## 5. Dependencies between affected parts

- Validation limits (`TASK-008`) and schema constraints (`TASK-005`) must land before feature endpoints accept input.
- Auth/session (`TASK-002`) + role guards/frontend guards (`TASK-007`, `TASK-009`) gate all admin/read endpoints and screens.
- Categories (`TASK-011`) and photo storage (`TASK-012`) precede assets CRUD (`TASK-013`); nearby (`TASK-014`) and search/list/map feed (`TASK-015`) build on the assets module.
- Shared list/pagination/filter rules span accounts (`TASK-009`/`TASK-020`), categories (`TASK-011`/`TASK-021`), assets (`TASK-015`/`TASK-025`), and map (`TASK-019`).
- Dashboard aggregates (`TASK-026`) depend on schema and auth; dashboard frontend (`TASK-027`) depends on guards and aggregates; all asset mutations invalidate dashboard query keys.
- Backup/restore (`TASK-022`) depends on DB foundation, seeds, and uploads storage; delivery runbook (`TASK-024`) depends on configuration and backup procedure. The historical test harness (`TASK-023`) was removed by [TASK-114](../tasks/TASK-114-remove-all-testing-tooling-and-evidence.md); no test harness remains or is required ([TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)).

## 6. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Task dependencies and stage transition pending | Implementation waits on remaining dependency gates and the next stage confirmation | Engineering Planning, Product Design, and Design System approved 2026-12-16; all DS decisions are `Approved` ([DS-040](../design-system/README.md#ds-040) approved 2026-12-18, superseding [DS-011](../design-system/README.md#ds-011)); all 27 original tasks' Q1 planning decisions answered 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)), [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) answered 2026-12-18, and visual-parity route A approved 2026-12-18; on 2026-12-18 the technical owner answered Q1 for the seven visual-parity tasks (option A) and advanced all four features to `Building` in writing ([owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)); 26 tasks are `Done`, [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) and [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) are `Ready`, and 7 tasks are `Blocked` (remaining parity tasks await dependencies); all four features are `Building` |
| Validation limits are approved values across specs | Forms could drift if constants are duplicated | Central constants per app + manual boundary checks at the approved limits; approved values in [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md)/[ARCH-042](../ARCHITECTURE.md#arch-042); any change goes through a new decision |
| KSA boundary polygon precision/legal boundary | Valid points near borders or neighbouring countries misclassified | Approved shared boundary rule with a documented polygon source/precision committed as a shared constant; manual inside/outside checks with representative points; task review confirms the dataset |
| Arabic normalization variants | Search misses expected spelling or over-matches | Single shared normalizer for `name_search` and query, explicit variant table, stored display value untouched, manual checks with real Arabic examples |
| 10,000-marker map and aggregate performance | Missed ≤3 s / ≤2 s targets | GiST/GIN/btree indexes, map feed minimal payload + clustering, manual observation with the seeded dataset and documented conditions before claiming acceptance |
| Stateless idle expiry with JWT | Idle refresh misbehaves or sliding never ends | Absolute `abs` claim cap, touch interval, manual checks for idle refresh/absolute expiry/logout |
| Admin safety race | Concurrent updates leave zero active admins | Transaction with row lock/unique check; manual or reviewed check of the concurrent-update path |
| Photo failures/data loss | Orphan files or lost old photo | Write new → update row → delete old; cleanup temp/new on failure; backup includes uploads; manual check of the replacement failure path |
| Credentials leakage | Security requirement breach | Never log/return secrets; manual log inspection for redaction; environment-only secrets; `.env` ignored |
| Missing measurement data | Process requirement for actual time/tokens/cost/rework | [MEASUREMENT.md](MEASUREMENT.md) records pre-template values honestly as not measured/not available and defines the capture method going forward |

## 7. Verification of this analysis

- Every superseded PRD listed in section 2 is marked `Superseded by` its replacement and the replacement back-links it ([prds/README.md](../prds/README.md)).
- Every Approved PRD is referenced by at least one task or explicitly covered in [tasks/README.md](../tasks/README.md#4-spec-coverage).
- Every classification row links to a current v2 source; no v1-only decision is treated as approved.
- `python .agents/skills/spec-driven-development/scripts/sdd_check.py check` reports 0 errors when the package is complete.
