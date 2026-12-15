# Business analysis: coverage and completeness review (v2)

- **Status:** Review draft for the business owner; not approved
- **Date:** 2026-12-15
- **Baseline:** v2 (the v1 approvals at tag `v1-baseline` are history, not current approvals)
- **Sources:** [BUSINESS-BRIEF.md](BUSINESS-BRIEF.md), the 2026-12-15 answers in [ANSWERS-2026-12-15.md](open-questions/ANSWERS-2026-12-15.md), and the [client confirmation register](open-questions/CLIENT-CONFIRMATION.md)
- **Decision set:** [prds/README.md](prds/README.md) (38 records: 29 Approved, 5 Not approved, 4 Superseded)

## 1. Purpose

This review checks that the v2 business analysis covers every requirement in the original brief, records the owner's answers without inventing decisions, and names every remaining business question. It is the package to review before Product Design and the technical steps begin.

## 2. Coverage of the original brief

### 2.1 Users, permissions, and access

| Brief requirement | Where it is covered | Status |
|---|---|---|
| Two user types: System Admin and Viewer | [PRD-001](prds/PRD-001-user-roles-and-permissions.md) | Approved |
| The System Admin manages assets and categories and views all data and indicators | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-015](prds/PRD-015-asset-category-management.md) | Approved |
| The Viewer views, searches, and explores the map without modifying | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-007](prds/PRD-007-unauthorized-access-handling.md) | Approved |
| Data protection and user permissions are taken into account | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-007](prds/PRD-007-unauthorized-access-handling.md), [PRD-010](prds/PRD-010-session-duration.md) | Approved in principle; security mechanics are Engineering Planning (TQ) |
| Only an administrator creates accounts; no self-registration | [PRD-002](prds/PRD-002-admin-only-account-provisioning.md) | Approved |
| Accounts can be edited, roles assigned, accounts enabled/disabled, passwords reset | [PRD-003](prds/PRD-003-account-management.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md) | Approved |
| Sign-in and session behavior | [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-010](prds/PRD-010-session-duration.md) | Approved; exact session values deferred |
| Account data fields | [PRD-012](prds/PRD-012-account-core-fields.md) | Approved; optional contact email is open (BQ-037) |

### 2.2 Asset management

| Brief requirement | Where it is covered | Status |
|---|---|---|
| Register and manage assets | [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-020](prds/PRD-020-asset-photo.md), [PRD-021](prds/PRD-021-asset-location-requirement.md) | Partly approved; required fields are open (BQ-010) |
| Asset number | [PRD-017](prds/PRD-017-asset-number-generation.md) | Approved |
| Asset name | [PRD-013](prds/PRD-013-asset-core-data-fields.md) | Field present; requiredness open (BQ-010) |
| Category on an asset | [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-015](prds/PRD-015-asset-category-management.md) | Field present; requiredness open (BQ-010) |
| Status on an asset | [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md) | Vocabulary approved; default (BQ-038) and transitions (BQ-023) open |
| Geographic location | [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-033](prds/PRD-033-map-location-capture.md) | Approved |
| Asset photo | [PRD-020](prds/PRD-020-asset-photo.md) | Approved (optional, one photo) |
| Notes | [PRD-013](prds/PRD-013-asset-core-data-fields.md) | Optional; part of the required-fields decision |
| Registration date | [PRD-023](prds/PRD-023-asset-registration-date.md) | Field present; source and editability open (BQ-024) |
| Three statuses: Good, Needs maintenance, Out of service | [PRD-014](prds/PRD-014-asset-statuses.md) | Approved |
| Add, edit, and delete assets | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md) | Approved; deletion is a soft delete |
| Search and filtering in the asset list | [PRD-022](prds/PRD-022-asset-search-and-filtering.md) | Open: which fields search covers (BQ-025) |
| One list behavior across the registry screens | [PRD-036](prds/PRD-036-registry-list-pagination-and-sorting.md) | Approved |

### 2.3 Categories

| Brief requirement | Where it is covered | Status |
|---|---|---|
| Manage asset categories, with light poles, trees, and guide signs as examples | [PRD-015](prds/PRD-015-asset-category-management.md) | Approved |
| Category fields and uniqueness | [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md) | Approved (Arabic and English names, both required) |
| Deleting a category that is in use | [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md) | Approved (blocked, including soft-deleted assets) |
| Initial category list at launch | Register question BQ-013 | Open |

### 2.4 Interactive map

| Brief requirement | Where it is covered | Status |
|---|---|---|
| Set the location when an asset is registered | [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-033](prds/PRD-033-map-location-capture.md) | Approved (map pin; GPS optional) |
| Show all assets on the map | [PRD-024](prds/PRD-024-map-assets-by-status.md) | Approved (non-deleted assets only) |
| Distinguish assets by status | [PRD-024](prds/PRD-024-map-assets-by-status.md) | Approved |
| Show asset data when an asset is selected | [PRD-025](prds/PRD-025-map-asset-details.md) | Approved |
| Search and filter on the map | [PRD-026](prds/PRD-026-map-search-and-filtering.md) | Approved as shared behavior; fields follow [PRD-022](prds/PRD-022-asset-search-and-filtering.md) |
| Identify nearby assets to avoid duplicate registration | [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md) | Approved (10 m, same category, warning only) |

### 2.5 Dashboard

| Brief requirement | Where it is covered | Status |
|---|---|---|
| Total number of assets | [PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-031](prds/PRD-031-dashboard-total-scope.md) | Approved |
| Number of assets by category | [PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-030](prds/PRD-030-dashboard-zero-count-display.md) | Approved (zero-count categories shown) |
| Number of assets by status | [PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-030](prds/PRD-030-dashboard-zero-count-display.md) | Approved (zero-count statuses shown) |
| Who sees the dashboard | [PRD-008](prds/PRD-008-dashboard-visibility.md) | Approved (both roles) |
| Where each role lands after sign-in | [PRD-037](prds/PRD-037-role-based-landing-and-dashboard-home.md) | Open (recommended: both land on the dashboard) |
| Dashboard presentation (cards, tables, charts) | Register question BQ-029 | Open |

### 2.6 General and delivery requirements

| Brief requirement | Where it is covered | Status |
|---|---|---|
| Web application | [PRD-005](prds/PRD-005-responsive-web-access.md) | Approved |
| Arabic and English | [PRD-004](prds/PRD-004-arabic-first-language-and-switching.md) | Approved; calendar and terminology open (BQ-031) |
| Desktop and mobile browsers | [PRD-005](prds/PRD-005-responsive-web-access.md) | Approved |
| Use inside Saudi Arabia | [PRD-021](prds/PRD-021-asset-location-requirement.md) (asset geography), BQ-018 (hosting and residency) | Geography approved; hosting open |
| 50 users and 10,000 assets at launch | Not a product decision; carried to Engineering Planning (TQ-010 and the architecture) | To be verified in design and tasks |
| Simple, easy user experience | [PRD-005](prds/PRD-005-responsive-web-access.md); design system step | Approved in principle; design comes later |
| Acceptance, training, audit, and operations | BQ-020, BQ-034, BQ-019, BQ-033, BQ-018 | Open |

## 3. What the 2026-12-15 answers changed from v1

| Area | v1 decision | v2 decision |
|---|---|---|
| Sign-in identifier | Email | Username (case-insensitive uniqueness) |
| Account removal | Hard delete with guards | Enable/disable; no hard delete |
| Dashboard visibility | System Admin only | Both roles |
| Asset deletion | Permanent hard delete | Soft delete; no restore screen |
| Asset photo | Required | Optional, one photo, JPG/PNG up to 5 MB |
| Nearby-asset warning | 50 m, all categories | 10 m or less, same category |
| Category names | One name and optional description | Arabic and English names, both required |
| Initial password | Forced change at first sign-in | No forced change |
| Session | Until manual sign-out | Must expire; values deferred |
| List pagination | 20 rows, sorting only on assets | Fixed 10 rows; sorting on accounts and categories too; newest first |
| Dashboard total | Included out-of-service | Confirmed; soft-deleted excluded |
| Dashboard zero counts | Shown | Confirmed |

## 4. Business questions still open

The following questions have no recorded owner answer. They stay `Not approved`; nothing is built on them. The full wording, options, and recommendation are in the [client confirmation register](open-questions/CLIENT-CONFIRMATION.md), and the same 22 questions are written as a send-ready Arabic sheet in [CLIENT-QUESTIONS-2026-12-15.ar.md](open-questions/CLIENT-QUESTIONS-2026-12-15.ar.md).

| ID | Question | Recommended | Affects |
|---|---|---|---|
| BQ-001 | Is the first release limited to the brief? | Yes | Scope and all planning |
| BQ-002 | Is an import of existing assets required? | No import | Scope and data migration |
| BQ-006 | Local accounts, entity SSO, or Nafath? | Local accounts | Account model and architecture |
| BQ-010 | Which asset fields are required? | Number, name, category, status, location required; photo and notes optional | [PRD-013](prds/PRD-013-asset-core-data-fields.md) |
| BQ-013 | Where do the initial categories come from? | Seed the three examples | Launch data |
| BQ-018 | On-premises, Saudi cloud, or local only? | On-premises in Saudi Arabia | Hosting and operations |
| BQ-019 | Is an audit trail required? | Yes, for assets and accounts | Data model and retention |
| BQ-020 | How is acceptance handled? | UAT on staging with written sign-off | Delivery gate |
| BQ-021 | Is Excel/PDF export required? | Excel export of assets and dashboard | Scope |
| BQ-023 | Can status change freely, or is there a workflow? | Any status to any status | [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md) |
| BQ-024 | Is the registration date automatic or entered? | Automatic, not editable | [PRD-023](prds/PRD-023-asset-registration-date.md) |
| BQ-025 | Which fields does search cover? | Number, name, category, status | [PRD-022](prds/PRD-022-asset-search-and-filtering.md) |
| BQ-028 | Coordinates only, or a written address? | Coordinates only | Map and geocoding |
| BQ-029 | What does the dashboard show, and in what form? | KPI cards and tables | [PRD-029](prds/PRD-029-dashboard-indicators.md) layout |
| BQ-031 | Gregorian or Hijri dates? | Gregorian | Every date field |
| BQ-032 | Does the client provide brand assets? | Yes | Design system |
| BQ-033 | Deleted-record retention and backup frequency? | 30 days and daily backups | Operations |
| BQ-034 | Is an Arabic guide and admin training required? | Yes | Delivery |
| BQ-035 | Where does each role land after sign-in? | Both roles land on the dashboard | [PRD-037](prds/PRD-037-role-based-landing-and-dashboard-home.md) |
| BQ-036 | Do "permissions" mean the two roles, or per-user permissions? | The two roles only | [PRD-001](prds/PRD-001-user-roles-and-permissions.md) |
| BQ-037 | Is an optional contact email needed? | No email in the current scope | [PRD-012](prds/PRD-012-account-core-fields.md) |
| BQ-038 | Does a new asset start as Good, or must the admin choose a status? | Default Good; the admin may change it before saving | [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md) |

BQ-035 to BQ-038 were added during this review; the earlier register had 34 questions.

## 5. Consistency checks performed

| Check | Result |
|---|---|
| Every brief area maps to at least one PRD or an open question | Pass |
| No PRD states a decision without a recorded owner answer | Pass after this review |
| Category and status requiredness are owned by [PRD-013](prds/PRD-013-asset-core-data-fields.md), not pre-decided by [PRD-014](prds/PRD-014-asset-statuses.md) or [PRD-015](prds/PRD-015-asset-category-management.md) | Fixed |
| The map does not accept an asset with no location, because [PRD-021](prds/PRD-021-asset-location-requirement.md) requires a location | Fixed in [PRD-024](prds/PRD-024-map-assets-by-status.md) |
| Map search does not claim an approved field set while [PRD-022](prds/PRD-022-asset-search-and-filtering.md) is open | Fixed in [PRD-026](prds/PRD-026-map-search-and-filtering.md) |
| The email question is not pre-decided by [PRD-012](prds/PRD-012-account-core-fields.md) | Fixed; the optional email remains open |
| Recommendation marks match the options actually offered | Fixed in [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-008](prds/PRD-008-dashboard-visibility.md), [PRD-010](prds/PRD-010-session-duration.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-033](prds/PRD-033-map-location-capture.md), [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md) |
| v1 numbers are reused and replaced decisions are kept as Superseded records | Pass ([PRD-027](prds/PRD-027-map-location-capture.md), [PRD-028](prds/PRD-028-nearby-asset-duplicate-warning.md), [PRD-032](prds/PRD-032-account-deletion-and-creator-protection.md), [PRD-035](prds/PRD-035-forced-initial-password-change.md)) |
| Every checklist item has a unit and a boundary case | Pass for approved PRDs; open PRDs define criteria after approval |

## 6. Readiness verdict

**Coverage:** complete. Every requirement in the original brief has a product record or a named question; no brief area is missing.

**Approval:** not complete. 29 PRDs are approved, 5 are open, and 22 business questions remain. The open questions include the required asset fields, the registration date, the search fields, the landing page, the status workflow, the initial categories, hosting, audit, acceptance, training, and branding.

**Next step:** the business owner reviews this package, answers the open questions, and signs the register. Until then, step 2 (TDRs) and Product Design do not start, and the v1 prototype stays frozen. Technical questions (TQ) remain deferred to Engineering Planning.
