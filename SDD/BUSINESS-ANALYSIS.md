# Business analysis: coverage and completeness review (v2)

- **Status:** Approved by the business owner on 2026-12-16 (stage approval recorded in [APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md))
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (second answer batch, owner directions D-01 to D-05, non-functional coverage, stage approval and three owner implementation notes); 2026-12-27 (owner written directive removing all automated testing; active references now point to [PRD-072](prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](prds/PRD-073-supported-browsers.md), and [TDR-045](tdrs/TDR-045-no-automated-testing-policy.md))
- **Baseline:** v2 (the v1 approvals at tag `v1-baseline` are history, not current approvals)
- **Sources:** [BUSINESS-BRIEF.md](BUSINESS-BRIEF.md), the answer logs [ANSWERS-2026-12-15.md](open-questions/ANSWERS-2026-12-15.md) and [ANSWERS-2026-12-16.md](open-questions/ANSWERS-2026-12-16.md), the [stage approval record](open-questions/APPROVALS-2026-12-16.md), and the [client confirmation register](open-questions/CLIENT-CONFIRMATION.md)
- **Decision set:** [prds/README.md](prds/README.md) — 47 records: 42 Approved, 0 Not approved, 5 Superseded
- **Business questions:** 38 of 38 answered (16 on 2026-12-15, 22 on 2026-12-16); 0 open
- **Technical questions:** 12 deferred to Engineering Planning

> The 2026-12-16 answers approved the individual decisions listed in [ANSWERS-2026-12-16.md](open-questions/ANSWERS-2026-12-16.md). The business owner then approved the complete Business Analysis stage on 2026-12-16, with three implementation notes. The approval record is in [APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md). Product Design and Engineering Planning now proceed from this approved baseline.

## 1. Purpose

This review checks that the v2 business analysis covers every requirement in the original brief, records the owner's answers without inventing decisions, covers non-functional requirements, validation rules, input limits, performance, and security, and names every remaining decision. It is the package the business owner approves before Product Design begins.

## 2. Coverage of the original brief

### 2.1 Users, permissions, and access

| Brief requirement | Where it is covered | Status |
|---|---|---|
| Two user types: System Admin and Viewer | [PRD-001](prds/PRD-001-user-roles-and-permissions.md) | Approved; two roles only, no per-user granular permissions (BQ-036) |
| The System Admin manages assets and categories and views all data and indicators | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-015](prds/PRD-015-asset-category-management.md) | Approved |
| The Viewer views, searches, and explores the map without modifying | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-007](prds/PRD-007-unauthorized-access-handling.md) | Approved |
| Data protection and user permissions are taken into account | [PRD-046](prds/PRD-046-security-requirements-baseline.md), [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-007](prds/PRD-007-unauthorized-access-handling.md), [PRD-010](prds/PRD-010-session-duration.md) | Approved at business level; technical mechanisms in Engineering Planning |
| Only an administrator creates accounts; no self-registration | [PRD-002](prds/PRD-002-admin-only-account-provisioning.md) | Approved |
| Accounts can be edited, roles assigned, accounts enabled/disabled, passwords reset | [PRD-003](prds/PRD-003-account-management.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md) | Approved; no hard delete of accounts; no forced password change |
| Sign-in and session behavior | [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-010](prds/PRD-010-session-duration.md) | Approved; exact session values deferred to Engineering Planning |
| Account data fields | [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | Approved; username, full name, password, role, account status; no email field (BQ-037); edits separate from password reset (owner note N-01) |

### 2.2 Asset management

| Brief requirement | Where it is covered | Status |
|---|---|---|
| Register and manage assets | [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-020](prds/PRD-020-asset-photo.md), [PRD-021](prds/PRD-021-asset-location-requirement.md) | Approved |
| Asset number | [PRD-017](prds/PRD-017-asset-number-generation.md) | Approved; automatic, unique, not editable |
| Asset name | [PRD-013](prds/PRD-013-asset-core-data-fields.md) | Approved; required, at most 100 characters, names may repeat |
| Category on an asset | [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-015](prds/PRD-015-asset-category-management.md) | Approved; required, exactly one category |
| Status on an asset | [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md) | Approved; defaults to Good, admin may choose another before saving, free changes between any two statuses after |
| Geographic location | [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-033](prds/PRD-033-map-location-capture.md) | Approved; required, inside Saudi Arabia, coordinates only (BQ-028) |
| Asset photo | [PRD-020](prds/PRD-020-asset-photo.md) | Approved; optional, one photo, JPG/PNG, at most 5 MB |
| Notes | [PRD-013](prds/PRD-013-asset-core-data-fields.md) | Approved; optional, at most 1,000 characters |
| Registration date | [PRD-023](prds/PRD-023-asset-registration-date.md) | Approved; recorded automatically, not editable (BQ-024) |
| Three statuses: Good, Needs maintenance, Out of service | [PRD-014](prds/PRD-014-asset-statuses.md) | Approved; fixed vocabulary |
| Add, edit, and delete assets | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md) | Approved; deletion is a soft delete; records retained, no restore function |
| Search and filtering in the asset list | [PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-042](prds/PRD-042-date-display-and-timezone.md) | Approved; text search by name or number; filters by category, status, registration-date range; Arabic/English matching rules |
| One list behavior across the registry screens | [PRD-036](prds/PRD-036-registry-list-pagination-and-sorting.md) | Approved; 10 rows per page, newest first, sorting rules |

### 2.3 Categories

| Brief requirement | Where it is covered | Status |
|---|---|---|
| Manage asset categories, with light poles, trees, and guide signs as examples | [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-043](prds/PRD-043-initial-category-data.md) | Approved; the three examples are seeded as initial data and remain manageable, not immutable (BQ-013) |
| Category fields and uniqueness | [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md) | Approved; Arabic and English names, both required and unique within their language |
| Deleting a category that is in use | [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md) | Approved; blocked, including when a soft-deleted asset uses it |

### 2.4 Interactive map

| Brief requirement | Where it is covered | Status |
|---|---|---|
| Set the location when an asset is registered | [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-033](prds/PRD-033-map-location-capture.md) | Approved; map pin primary, device GPS optional; coordinates sufficient, no written address or geocoding |
| Show all assets on the map | [PRD-024](prds/PRD-024-map-assets-by-status.md) | Approved; non-deleted assets only |
| Distinguish assets by status | [PRD-024](prds/PRD-024-map-assets-by-status.md) | Approved |
| Show asset data when an asset is selected | [PRD-025](prds/PRD-025-map-asset-details.md) | Approved |
| Search and filter on the map | [PRD-026](prds/PRD-026-map-search-and-filtering.md) | Approved; same rules as [PRD-022](prds/PRD-022-asset-search-and-filtering.md) |
| Identify nearby assets to avoid duplicate registration | [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md) | Approved; 10 m or less, same category, warning only |

### 2.5 Dashboard

| Brief requirement | Where it is covered | Status |
|---|---|---|
| Total number of assets | [PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-031](prds/PRD-031-dashboard-total-scope.md) | Approved; every status included, soft-deleted excluded |
| Number of assets by category | [PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-030](prds/PRD-030-dashboard-zero-count-display.md) | Approved; zero-count categories shown |
| Number of assets by status | [PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-030](prds/PRD-030-dashboard-zero-count-display.md) | Approved; zero-count statuses shown |
| Who sees the dashboard | [PRD-008](prds/PRD-008-dashboard-visibility.md) | Approved; both roles |
| Where each role lands after sign-in | [PRD-037](prds/PRD-037-role-based-landing-and-dashboard-home.md) | Approved; both land on the dashboard, which is the home page (BQ-035) |
| Dashboard presentation (cards, tables, charts) | [PRD-029](prds/PRD-029-dashboard-indicators.md) | Approved; KPI cards, tables, or simple charts allowed; no mandatory drill-down, advanced analytics, or extra filters (BQ-029) |

### 2.6 General, non-functional, and delivery requirements

| Brief requirement | Where it is covered | Status |
|---|---|---|
| Web application | [PRD-005](prds/PRD-005-responsive-web-access.md), [PRD-073](prds/PRD-073-supported-browsers.md) | Approved |
| Arabic and English | [PRD-004](prds/PRD-004-arabic-first-language-and-switching.md), [PRD-042](prds/PRD-042-date-display-and-timezone.md) | Approved; Arabic default, saved switch, RTL/LTR; Gregorian dates DD/MM/YYYY in Riyadh timezone |
| Desktop and mobile through the browser | [PRD-005](prds/PRD-005-responsive-web-access.md) | Approved |
| Supported browsers | [PRD-073](prds/PRD-073-supported-browsers.md) | Approved; current stable Chrome, Edge, Firefox, and Safari; verified by manual checks in the running app (no automated browser suite) |
| Use inside Saudi Arabia | [PRD-021](prds/PRD-021-asset-location-requirement.md) (asset geography); hosting constraint in [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md) | Geography approved; hosting deferred to Engineering Planning with future KSA government hosting kept possible (BQ-018) |
| Initial scale of 50 users and 10,000 assets | [PRD-072](prds/PRD-072-performance-and-capacity-targets.md) | Clarified: initial usage volume, not maximum capacity and not a 50-concurrent-user requirement |
| Performance: page load within 3 s; search/filter within 2 s | [PRD-072](prds/PRD-072-performance-and-capacity-targets.md) | Approved; verified by documented manual observation under the local trial conditions; no automated performance harness ([TDR-045](tdrs/TDR-045-no-automated-testing-policy.md)) |
| Simple, easy user experience | [PRD-005](prds/PRD-005-responsive-web-access.md) | Approved in principle; detailed design later |
| Scope limited to the brief and approved decisions | [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md) | Approved; no import, export, SSO/Nafath, email field, audit screen, restore screen, or extra reports |
| Delivery and acceptance | [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md); this analysis §3.10 | Approved; runnable app, demo, review, final approval; verification by builds, type checks, lint, format, and manual/runtime checks (no automated tests, [TDR-045](tdrs/TDR-045-no-automated-testing-policy.md)); no staging environment or paper signatures required for the trial |
| Documentation and training | This analysis §3.10 | Approved; clear operation/delivery documentation required, short user guide optional, no mandatory training (BQ-034) |
| Audit and logging | [PRD-044](prds/PRD-044-business-audit-and-technical-logging.md) | Approved; no business audit trail; technical and security logs per engineering design (BQ-019) |
| Retention and backup | [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md) | Approved; soft-deleted assets retained, no automatic deletion, no restore; backup/restore studied in Engineering Planning (BQ-033) |
| Date display and timezone | [PRD-042](prds/PRD-042-date-display-and-timezone.md) | Approved; Gregorian calendar, DD/MM/YYYY, Riyadh timezone (UTC+3) (BQ-031) |

## 3. Non-functional requirements coverage

The owner required the analysis to cover non-functional requirements, validation rules, input limits, performance, and security (direction D-04). Each is covered at the business level below; technical mechanisms are carried to Engineering Planning.

### 3.1 Validation rules and input limits

All rules are validated by the backend as well as shown in the interface (see [PRD-046](prds/PRD-046-security-requirements-baseline.md)).

| Area | Rule or limit | Record |
|---|---|---|
| Asset required fields | Name, category, status, and location required; asset number and registration date are automatic; photo and notes optional | [PRD-013](prds/PRD-013-asset-core-data-fields.md) |
| Asset name | At most 100 characters; names may repeat | [PRD-013](prds/PRD-013-asset-core-data-fields.md) |
| Asset notes | At most 1,000 characters | [PRD-013](prds/PRD-013-asset-core-data-fields.md) |
| Asset number | Generated automatically, unique across all assets, not editable | [PRD-017](prds/PRD-017-asset-number-generation.md) |
| Registration date | Recorded automatically, not editable, unchanged by edits or soft delete | [PRD-023](prds/PRD-023-asset-registration-date.md) |
| Asset status | Exactly one of Good, Needs maintenance, Out of service; required; default Good; System Admin may move between any two statuses | [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md) |
| Asset location | Required; inside Saudi Arabia; pin on map primary, device GPS optional | [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-033](prds/PRD-033-map-location-capture.md) |
| Nearby-asset warning | 10 m or less, same category, excludes soft-deleted assets and the asset being edited; warning only, does not block saving | [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md) |
| Asset photo | Zero or one photo; JPG or PNG; at most 5 MB | [PRD-020](prds/PRD-020-asset-photo.md) |
| Category fields | Arabic name and English name required, each unique within its language; description not required | [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md) |
| Category deletion | Blocked while any asset uses the category, including a soft-deleted asset | [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md) |
| Account fields | Username, full name, password, role, and account status; no email field; normal account-data edits do not require a password change | [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-006](prds/PRD-006-username-and-authentication.md) |
| Account edits vs password reset | Editing account data is separate from resetting a password; normal edits do not require a new password | [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md) |
| Account credentials | Username unique and case-insensitive; password case-sensitive; System Admin sets and resets passwords; no forced change at first sign-in | [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md) |
| Account safety | At least one active System Admin always; an admin cannot disable their own account or change their own role; no hard delete of accounts | [PRD-003](prds/PRD-003-account-management.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md) |
| Sessions | Must expire; account disable or role change takes effect on the next protected request | [PRD-010](prds/PRD-010-session-duration.md) |
| Search text | Partial, case-insensitive match on asset name or asset number; Arabic/English normalization (spelling variants, diacritics, tatweel) without changing stored data | [PRD-022](prds/PRD-022-asset-search-and-filtering.md) |
| Filters | Category, status, and registration-date range; range inclusive at both ends, one boundary may be set alone; same rules on list and map | [PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-026](prds/PRD-026-map-search-and-filtering.md) |
| Dates | Gregorian calendar, DD/MM/YYYY, Riyadh timezone (UTC+3) | [PRD-042](prds/PRD-042-date-display-and-timezone.md) |
| Pagination and sorting | 10 rows per page; newest first; sorting on accounts and categories; sortable columns name and created date | [PRD-036](prds/PRD-036-registry-list-pagination-and-sorting.md) |
| Uniqueness summary | Asset number unique; category names unique per language; username unique; asset name not unique | [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-013](prds/PRD-013-asset-core-data-fields.md) |

### 3.2 Performance and capacity

- **Page load:** within 3 seconds.
- **Search and filtering:** results within 2 seconds on the asset list and the map.
- **Manual verification conditions:** environment (hardware, local database), data volume (50 accounts and 10,000 assets unless another dataset is stated), and warm/cold cache state are recorded with the observation; the targets are verified by documented manual observation in the running app, with no automated performance harness ([PRD-072](prds/PRD-072-performance-and-capacity-targets.md), [TDR-045](tdrs/TDR-045-no-automated-testing-policy.md)).
- **Capacity:** 50 accounts and 10,000 assets are the initial usage volume, not a maximum capacity and not a requirement for 50 simultaneous users. No product rule rejects data solely for exceeding those figures.

Record: [PRD-072](prds/PRD-072-performance-and-capacity-targets.md) (supersedes [PRD-040](prds/PRD-040-performance-and-capacity-targets.md)); browsers: [PRD-073](prds/PRD-073-supported-browsers.md) (supersedes [PRD-041](prds/PRD-041-supported-browsers.md)); verification policy: [TDR-045](tdrs/TDR-045-no-automated-testing-policy.md).

### 3.3 Browsers and responsive access

- Current stable versions of Google Chrome, Microsoft Edge, Mozilla Firefox, and Apple Safari, on desktop and mobile where the browser is available.
- Responsive web access on desktop and mobile through the browser; no native app required.

Records: [PRD-041](prds/PRD-041-supported-browsers.md), [PRD-005](prds/PRD-005-responsive-web-access.md).

### 3.4 Dates, timezone, and language

- Gregorian calendar, format DD/MM/YYYY, Riyadh timezone (UTC+3) for displaying and filtering dates. No Hijri view in scope.
- Arabic is the default interface language; Arabic and English are both supported; the user's choice is saved; RTL for Arabic, LTR for English. The calendar rule does not change with language.

Records: [PRD-042](prds/PRD-042-date-display-and-timezone.md), [PRD-004](prds/PRD-004-arabic-first-language-and-switching.md).

### 3.5 Security baseline

Consolidated in [PRD-046](prds/PRD-046-security-requirements-baseline.md), derived from the approved decisions:

- backend enforcement of every permission, not only interface hiding;
- two roles only: System Admin and Viewer;
- local username/password sign-in only; no SSO, Nafath, or self-registration;
- passwords stored securely, never shown in plain text after being set, never written to logs;
- sessions expire; disable/role change effective on the next protected request;
- at least one active System Admin; an admin cannot disable their own account or change their own role;
- backend validation of required fields, text limits, uniqueness, asset number, photo format and 5 MB limit, and the Saudi Arabia location boundary;
- technical and security logs without credentials, restricted to authorized technical operators;
- data-protection, backup, restore, password hashing, transport protection, cookie/token design, rate limiting, headers, and secrets management are Engineering Planning decisions that must achieve these outcomes.

### 3.6 Business audit and technical logging

- **Business audit:** no audit-history screen or function in the current scope; no user-facing record of who created, changed, or deleted assets, categories, or accounts.
- **Technical and security logs:** required for diagnostics and security monitoring, defined in Engineering Planning (content, levels, retention, access). No passwords or credentials in logs.

Record: [PRD-044](prds/PRD-044-business-audit-and-technical-logging.md).

### 3.7 Retention, backup, and restore

- Soft-deleted assets and their photos are retained; no automatic deletion after 30 days or any fixed schedule; no restore function or deleted-records screen.
- A soft-deleted asset still counts as using its category.
- Backup, restore, and data-protection mechanisms are studied in Engineering Planning; no production backup frequency or retention policy is imposed by this stage.

Record: [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md).

### 3.8 Scope and exclusions

In scope: assets, categories, map, dashboard, sign-in and accounts, roles and permissions, bilingual support, responsive web access, supported browsers, performance targets, dates/timezone.

Out of scope for the first release: Excel/CSV import (future proposal only), Excel/PDF export and extra reports, SSO/Nafath/external identity, account email field, business audit trail, restore/deleted-records screen, written address or geocoding, mandatory dashboard drill-down/advanced analytics/extra filters, per-user granular permissions or role builder, mandatory production hosting environment, paid services or external hosting commitments without prior approval. Any addition requires a new recorded owner decision.

Record: [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md).

### 3.9 Delivery, acceptance, documentation, and training

- **Hosting constraint (BQ-018):** for the current trial, deliver a runnable, testable application without requiring a production environment. Future operation on government servers or suitable hosting inside Saudi Arabia must remain possible; architecture, security, and operations impact is studied in Engineering Planning. No paid services or external hosting commitments without prior approval.
- **Acceptance (BQ-020):** [historical answer of 2026-12-16] deliver the runnable application, run the actual tests, provide results and evidence, then demonstrate, review, and obtain final approval. No external staging environment and no paper signatures are required for the trial. **Updated 2026-12-27:** the owner removed all automated testing; acceptance is demonstrated with builds, type checks, lint, format, and concise manual/runtime checks recorded in the task records ([TDR-045](tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](prds/PRD-072-performance-and-capacity-targets.md), [PRD-073](prds/PRD-073-supported-browsers.md)).
- **Training and documentation (BQ-034):** no mandatory user training; clear documentation of how to operate and deliver the application is required; a short user guide may be added if appropriate.
- **Process (D-05):** no separate approval per question or routine action; record the actual decisions and approve the major stages. Product Design is an independent stage after Business Analysis approval; engineering studies may run in parallel with visual review without bypassing the engineering approval required before implementation. Traceability to earlier work and corrective tasks is preserved; impact analysis and reuse of sound components are required instead of rebuilding specs or code; time, tokens, cost, and rework continue to be measured to evaluate the framework and skills. See [PROCESS.md](PROCESS.md).

## 4. Traceability: owner answers to records

### 4.1 First batch — 2026-12-15

Recorded in [ANSWERS-2026-12-15.md](open-questions/ANSWERS-2026-12-15.md). Answered: BQ-003, BQ-004, BQ-005, BQ-007, BQ-008, BQ-009, BQ-011, BQ-012, BQ-014, BQ-015, BQ-016, BQ-017, BQ-022, BQ-026, BQ-027, BQ-030, the [PRD-036](prds/PRD-036-registry-list-pagination-and-sorting.md) pagination questions, and the custom answers for [PRD-007](prds/PRD-007-unauthorized-access-handling.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md), and [PRD-021](prds/PRD-021-asset-location-requirement.md).

### 4.2 Second batch — 2026-12-16

Recorded in [ANSWERS-2026-12-16.md](open-questions/ANSWERS-2026-12-16.md).

| BQ | Approved decision | Carried by |
|---|---|---|
| BQ-010 | Required: name, category, status, location; asset number and registration date automatic and not editable; photo and notes optional; name max 100 chars, notes max 1,000; names may repeat; asset number unique | [PRD-013](prds/PRD-013-asset-core-data-fields.md) |
| BQ-038 | New asset defaults to Good; admin may choose another status before saving | [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md) |
| BQ-023 | Admin can move between any two statuses; no workflow or status history | [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md) |
| BQ-024 | Registration date automatic and not editable | [PRD-023](prds/PRD-023-asset-registration-date.md) |
| BQ-025 | Text search by name or number; filters by category, status, registration-date range; inclusive, one-sided allowed; same on list and map; Arabic/English normalization without changing stored data | [PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-026](prds/PRD-026-map-search-and-filtering.md) |
| BQ-035 | Both roles land on the dashboard; it is the home page | [PRD-037](prds/PRD-037-role-based-landing-and-dashboard-home.md) |
| BQ-001 | First-release scope limited to the brief and approved decisions | [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md) |
| BQ-002 | No Excel/CSV import in the current release; future proposal only | [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md) |
| BQ-006 | Local accounts only; no SSO or Nafath | [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md) |
| BQ-013 | Seed the three example categories as initial data; admin manages them; not hard-coded immutable | [PRD-043](prds/PRD-043-initial-category-data.md), [PRD-015](prds/PRD-015-asset-category-management.md) |
| BQ-018 | Runnable/testable app for the trial without a production environment; future KSA government hosting remains possible; studied in Engineering Planning; no paid services or external hosting without prior approval | [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md), §3.9 |
| BQ-019 | No business audit screen or history; technical and security logs per engineering design | [PRD-044](prds/PRD-044-business-audit-and-technical-logging.md) |
| BQ-020 | [Historical answer 2026-12-16] Runnable app, actual tests, results and evidence, demo, review, final approval; no external staging or paper signatures required. Updated 2026-12-27: automated tests removed; acceptance via builds/type checks/lint/format and manual/runtime checks ([TDR-045](tdrs/TDR-045-no-automated-testing-policy.md)) | §3.9 |
| BQ-021 | No Excel/PDF export or additional reports | [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md) |
| BQ-028 | Coordinates are sufficient; no written address or geocoding | [PRD-033](prds/PRD-033-map-location-capture.md) |
| BQ-029 | Total, by category, by status; KPI cards, tables, or simple charts allowed; no mandatory drill-down, advanced analytics, or extra filters | [PRD-029](prds/PRD-029-dashboard-indicators.md) |
| BQ-031 | Gregorian calendar, DD/MM/YYYY, Riyadh timezone | [PRD-042](prds/PRD-042-date-display-and-timezone.md) |
| BQ-032 | Keep and evolve the previous visual identity/design system; no external brand assets; design shown for visual review and approval | Design-system step (recorded in [ANSWERS-2026-12-16.md](open-questions/ANSWERS-2026-12-16.md)); no new PRD |
| BQ-033 | Soft-deleted assets retained indefinitely; no automatic 30-day deletion; no restore; backup, restore, and data protection studied in Engineering Planning | [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md) |
| BQ-034 | No mandatory training; clear operation/delivery documentation required; optional short user guide | §3.9 |
| BQ-036 | Two roles only; no granular per-user permissions or role builder | [PRD-001](prds/PRD-001-user-roles-and-permissions.md) |
| BQ-037 | No mandatory or optional email field; account uses username, full name, password, role, account status | [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) (supersedes [PRD-012](prds/PRD-012-account-core-fields.md)) |
| N-01 | Account-data editing is separate from password reset; normal edits do not require a password change | [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) |
| N-02 | Input limits are defined for usernames and category names before implementation | [Project Technical Specification](engineering-plan/PROJECT-TECHNICAL-SPEC.md#validation-and-input-limits), [TDR-022](tdrs/TDR-022-validation-and-input-limits.md) |

### 4.3 Owner directions in the same message

| ID | Direction | Carried by |
|---|---|---|
| D-01 | Page load within 3 s and search/filter within 2 s under clear documented conditions | [PRD-072](prds/PRD-072-performance-and-capacity-targets.md) (supersedes [PRD-040](prds/PRD-040-performance-and-capacity-targets.md); manual observation per [TDR-045](tdrs/TDR-045-no-automated-testing-policy.md)) |
| D-02 | 50 accounts and 10,000 assets are initial usage volume, not maximum capacity, and not a mandatory 50 concurrent users | [PRD-072](prds/PRD-072-performance-and-capacity-targets.md) |
| D-03 | Current stable Chrome, Edge, Firefox, and Safari | [PRD-073](prds/PRD-073-supported-browsers.md) (supersedes [PRD-041](prds/PRD-041-supported-browsers.md)) |
| D-04 | Non-functional coverage: validation rules, input limits, performance, and security | §3, [PRD-046](prds/PRD-046-security-requirements-baseline.md) |
| D-05 | Stage approvals instead of per-question/per-action approval; Product Design independent after Business Analysis approval; engineering studies parallel with visual review without bypassing implementation approval; preserve traceability; impact analysis and reuse; continue measuring time/tokens/cost/rework and evaluate framework/skills | [PROCESS.md](PROCESS.md) |

### 4.4 Superseded v1 records retained for traceability

| Superseded record | Replaced by |
|---|---|
| [PRD-027](prds/PRD-027-map-location-capture.md) (superseded) Map location capture via pin | [PRD-033](prds/PRD-033-map-location-capture.md) |
| [PRD-028](prds/PRD-028-nearby-asset-duplicate-warning.md) (superseded) Nearby-asset duplicate warning | [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md) |
| [PRD-032](prds/PRD-032-account-deletion-and-creator-protection.md) (superseded) Account deletion and asset-creator protection | [PRD-003](prds/PRD-003-account-management.md) |
| [PRD-035](prds/PRD-035-forced-initial-password-change.md) (superseded) Forced initial password change | [PRD-011](prds/PRD-011-initial-password-and-reset.md) |

## 5. What changed from v1

| Area | v1 decision | v2 decision |
|---|---|---|
| Sign-in identifier | Email | Username, unique and case-insensitive |
| Account email field | Present | No email field, mandatory or optional (BQ-037) |
| Account removal | Hard delete with guards | Enable/disable; no hard delete |
| Password first use | Forced change at first sign-in | No forced change; admin sets and resets |
| Permissions model | Granular model in v1 records | Two roles only; no per-user granular permissions (BQ-036) |
| Dashboard visibility and landing | Admin-only dashboard; role-specific landing | Both roles see the dashboard; both land on it as home (BQ-035) |
| Dashboard content | Indicators defined in v1 records | Total/by category/by status; KPI cards, tables, or simple charts allowed; no mandatory drill-down/extra filters (BQ-029) |
| Asset required fields | All eight, including required photo | Name, category, status, location required; number and date automatic; photo and notes optional; limits 100/1,000 chars; names may repeat (BQ-010) |
| Asset number and registration date | v1 rules | Number automatic, unique, not editable; registration date automatic, not editable (BQ-009, BQ-024) |
| Status default and changes | v1 unspecified/assumed | Default Good; admin may choose before saving; any-to-any changes; no workflow or status history (BQ-038, BQ-023) |
| Asset deletion | Permanent hard delete | Soft delete; no restore screen; retained indefinitely; no automatic purge (BQ-012, BQ-033) |
| Asset photo | Required | Optional, one photo, JPG/PNG up to 5 MB |
| Nearby-asset warning | 50 m, all categories | 10 m or less, same category only, warning only (BQ-015, BQ-016) |
| Category names and initial data | Single name + description | Arabic and English names both required and unique per language; three example categories seeded as manageable initial data (BQ-026, BQ-013) |
| Category deletion | Blocked when in use | Blocked when in use, including soft-deleted assets (BQ-027) |
| Search and filters | v1 field set | Text search by name or number; filters category, status, inclusive registration-date range (one-sided allowed); same on list and map; Arabic/English normalization without altering stored data (BQ-025) |
| Import / export | v1 added export | No import, no Excel/PDF export, no additional reports (BQ-002, BQ-021) |
| Identity integration | v1 candidate | Local accounts only; no SSO or Nafath (BQ-006) |
| Business audit trail | v1 had audit trail | No business audit screen/history; technical and security logs required (BQ-019) |
| Session | Until manual sign-out | Must expire; exact values deferred to Engineering Planning |
| Lists | 20 rows, sorting on assets only | 10 rows per page; newest first; sorting on accounts and categories; sortable columns name and created date |
| Dates | Open | Gregorian, DD/MM/YYYY, Riyadh timezone (BQ-031) |
| Hosting | Production hosting assumptions | Trial app without a production environment; future KSA government hosting remains possible; studied in Engineering Planning (BQ-018) |
| Acceptance | External staging and paper sign-off | Runnable app, demo, review, final approval; verification by builds, type checks, lint, format, and manual/runtime checks, no automated tests (BQ-020 as updated 2026-12-27; [TDR-045](tdrs/TDR-045-no-automated-testing-policy.md)) |
| Training and documentation | Training required | No mandatory training; clear operation/delivery docs required; optional short user guide (BQ-034) |
| Branding | Client brand assets expected | Keep and evolve previous visual identity/design system; design shown for visual review (BQ-032) |
| Performance and capacity | Undefined | Page load ≤ 3 s; search/filter ≤ 2 s; 50 accounts/10,000 assets initial volume, not a cap, not 50 concurrent users (D-01, D-02) |
| Browsers | Undefined | Current stable Chrome, Edge, Firefox, Safari (D-03) |
| Scope | v1 additions | Limited to the brief and approved decisions; exclusions recorded (BQ-001; [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md)) |

## 6. Business questions still open

**None.** All 38 business questions in the [client confirmation register](open-questions/CLIENT-CONFIRMATION.md) have a recorded owner answer: 16 on 2026-12-15 and 22 on 2026-12-16. The send-ready question sheet [CLIENT-QUESTIONS-2026-12-15.ar.md](open-questions/CLIENT-QUESTIONS-2026-12-15.ar.md) is kept as the record of what was sent.

## 7. Decisions deferred to Engineering Planning

These are technical questions (TQ), not business gaps. The business principle is approved; the technical value or mechanism is decided by the technical owner in Engineering Planning and recorded in TDRs:

- stack (keep or change the v1 stack) — TQ-001;
- hosting and operations, including future KSA government hosting possibility — TQ-002, BQ-018;
- map provider, tiles, coordinate system, geocoding/GPS handling — TQ-003, BQ-028;
- authentication mechanism (cookie, server session, token) — TQ-004;
- photo storage, compression, malware scanning, file naming — TQ-005;
- backup, restore, and data-protection mechanisms for database and photos — TQ-006, BQ-033;
- API shape (REST/OpenAPI or GraphQL) — TQ-007;
- testing/verification approach and documented performance observation conditions — TQ-008, D-01; resolved 2026-12-27: no automated testing, verification by builds/type checks/lint/format and manual/runtime checks ([TDR-045](tdrs/TDR-045-no-automated-testing-policy.md), [PRD-072](prds/PRD-072-performance-and-capacity-targets.md));
- monitoring, logging implementation (content, levels, retention, access), and alerts — TQ-009, BQ-019;
- map clustering and database indexes at 10,000 assets, and performance/capacity design — TQ-010, D-02;
- import approach if later approved — TQ-011 (not in current scope);
- accessibility target and supported browser versions — TQ-012, D-03; resolved: WCAG 2.2 AA and current stable Chrome, Edge, Firefox, Safari, checked manually in the running app ([PRD-073](prds/PRD-073-supported-browsers.md), [TDR-045](tdrs/TDR-045-no-automated-testing-policy.md));
- session lifetime and idle timeout — BQ-007;
- first-administrator creation, credential protection, and admin-assisted recovery — BQ-022;
- username format, password policy and hashing, transport protection — BQ-005;
- asset number format and generation mechanism — BQ-009;
- exact recording precision of registration dates — [PRD-023](prds/PRD-023-asset-registration-date.md).

## 8. Consistency checks performed

| Check | Result |
|---|---|
| Every brief area maps to at least one PRD or a recorded decision | Pass |
| Every business question (38/38) has a recorded owner answer with source, date, channel, and answer | Pass |
| No PRD states a decision without a recorded owner answer or direct derivation from one | Pass |
| All 42 current PRDs are `Approved`; 0 `Not approved`; 5 superseded records kept | Pass |
| v1 numbers reused; replaced decisions kept as Superseded records | Pass |
| Required fields, limits, and uniqueness owned consistently across PRDs | Pass ([PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-006](prds/PRD-006-username-and-authentication.md)) |
| Category and status requiredness owned by [PRD-013](prds/PRD-013-asset-core-data-fields.md), not pre-decided by [PRD-014](prds/PRD-014-asset-statuses.md) or [PRD-015](prds/PRD-015-asset-category-management.md) | Pass |
| Map has no asset without a location | Pass ([PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-024](prds/PRD-024-map-assets-by-status.md)) |
| Map search/filter and list search/filter use one rule set | Pass ([PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-026](prds/PRD-026-map-search-and-filtering.md)) |
| Account model has no email field | Pass ([PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)) |
| Account-data edits do not require a password / password reset is separate | Pass ([PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md)) |
| Username and category-name input limits are decided before implementation | Pass at engineering level ([Project Technical Specification](engineering-plan/PROJECT-TECHNICAL-SPEC.md#validation-and-input-limits), [TDR-022](tdrs/TDR-022-validation-and-input-limits.md)); approved 2026-12-16 with Engineering Planning |
| Dashboard visibility, landing, indicators, and presentation are consistent | Pass ([PRD-008](prds/PRD-008-dashboard-visibility.md), [PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-037](prds/PRD-037-role-based-landing-and-dashboard-home.md)) |
| Soft delete, retention, category-in-use, and dashboard/list/map exclusion are consistent | Pass ([PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md)) |
| Non-functional requirements (validation, limits, performance, browsers, dates, security, logging, retention) are each carried by a record | Pass (§3, [PRD-040](prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](prds/PRD-041-supported-browsers.md), [PRD-042](prds/PRD-042-date-display-and-timezone.md), [PRD-044](prds/PRD-044-business-audit-and-technical-logging.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md)) |
| Every approved PRD carries Given/When/Then acceptance criteria including boundary cases | Pass |
| Traceability links resolve in the SDD folder | Pass after `sdd_check.py linkify` / `check` |

## 9. Approval status and readiness verdict

**Coverage:** complete at the business level. Every requirement in the original brief is mapped to an approved product record, and non-functional requirements, validation rules, input limits, performance, and security are covered.

**Decisions:** all 38 business questions are answered and all 43 current PRDs are approved. No business question or PRD remains open. Technical questions and mechanisms are explicitly deferred to Engineering Planning.

**Stage approval:** **Approved on 2026-12-16** by the business owner (delivered by the project owner in the OpenCode session). The approval is recorded in [APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md) with three implementation notes (N-01 to N-03). The approval covers the Business Analysis package and its 42 approved current PRDs; it does not approve the Engineering Planning package or implementation.

**After approval:**
- **Product Design** was approved on 2026-12-16 ([SDD/product-design/README.md](product-design/README.md), [design system](design-system/README.md), [approval record](open-questions/APPROVALS-2026-12-16.md)).
- **Engineering Planning** was approved by the technical owner on 2026-12-16 ([SDD/engineering-plan/README.md](engineering-plan/README.md), [approval record](open-questions/APPROVALS-2026-12-16.md)); the engineering approval gates implementation.
- The **v1 prototype remains archived** at tag `v1-baseline`; implementation proceeds only through approved tasks, and 26 tasks are `Done`, [TASK-023](tasks/TASK-023-test-harness-and-measurement.md) and [TASK-029](tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) are `Ready`, and 7 tasks are `Blocked` ([tasks/README.md](tasks/README.md)).
- Implementation requires the approved tasks and their own gates; any scope addition needs a new recorded owner decision.

**Approval record:**

| Stage | Decision | Approved by | Role | Date | Channel / evidence |
|---|---|---|---|---|---|
| Business Analysis | **Approved** | Business owner (delivered by the project owner in the OpenCode session) | Business owner | 2026-12-16 | Written chat message in the OpenCode session; record: [APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md) |
