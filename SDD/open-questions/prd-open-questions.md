# GeoWathiq — PRD Open Questions (Options, Recommendations, and Choices)

This document collects every decision question from the **"Options offered and your choice"**
section of the PRDs in this folder. For each question it lists:

- the question asked,
- the options offered (A, B, C, ...),
- the option recommended by the assistant,
- the option you chose,
- the recorded outcome.

Legend: ✅ = marked in the source PRD in that column, — = not marked.

Source generated on 2026-12-15 from the PRDs in [`SDD/prds/`](../prds/README.md).

---

## Summary

| PRD | Topic | Recommended | Your choice |
|---|---|---|---|
| [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md) | Who creates user accounts? | A | **A** |
| [PRD-003](../prds/PRD-003-admin-account-management.md) † | Account management actions (besides creation) | A | **B** |
| [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md) | Default language and switching behavior | A | **A** |
| [PRD-006](../prds/PRD-006-login-identifier-and-authentication.md) | Sign-in identifier | A | **B** |
| [PRD-007](../prds/PRD-007-unauthorized-access-handling.md) | Handling unauthorized access attempts | A | **A** |
| [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md) | Who can see the dashboard? | A | **A** |
| [PRD-009](../prds/PRD-009-minimum-one-active-admin.md) | Deleting the last remaining admin | A | **A** |
| [PRD-010](../prds/PRD-010-session-persistence-until-logout.md) | Session duration | A | **C** |
| [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md) | Category fields and name uniqueness | A | **A** |
| [PRD-017](../prds/PRD-017-asset-number-generation.md) | Asset number assignment and uniqueness | A | **A** |
| [PRD-018](../prds/PRD-018-asset-deletion.md) | What happens when an asset is deleted? | A | **B** |
| [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) | Deleting a category that still has assets | A | **A** |
| [PRD-020](../prds/PRD-020-asset-photo.md) | Is the asset photo required? How many? | A | **B** |
| [PRD-021](../prds/PRD-021-asset-location-requirement.md) | Is location required at registration? | A | **A** |
| [PRD-027](../prds/PRD-027-map-location-capture.md) † | How is location set on the map? | A | **A** |
| [PRD-028](../prds/PRD-028-nearby-asset-duplicate-warning.md) † Q1 | Duplicate warning distance | A | **C** |
| [PRD-028](../prds/PRD-028-nearby-asset-duplicate-warning.md) † Q2 | Block or warn on nearby asset? | A | **A** |
| [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md) | Show categories/statuses with zero count? | A | **A** |
| [PRD-031](../prds/PRD-031-dashboard-total-scope.md) | Does total include "Out of service"? | A | **A** |
| [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) | Hard-deleting a user who created assets | A | **A** |
| [PRD-033](../prds/PRD-033-map-location-capture.md) | How is location set on the map? | A | **A** |
| [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md) Q1 | Duplicate warning distance | A | **C** |
| [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md) Q2 | Block or warn on nearby asset? | A | **A** |
| [PRD-035](../prds/PRD-035-forced-initial-password-change.md) | Seeded admin's first sign-in password | A | **A** |
| [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) Q1 | Page size | A | **A** |
| [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) Q2 | Sorting on account/category tables | — | **B** |
| [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) Q3 | Sortable columns | — | **B** |
| [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) Q4 | Default list order | — | **B** |
| [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) Q5 | Pagination details | A | **A** |

† Superseded PRD — kept for history; see the replacement noted in its section.

Totals: **36 PRDs**, **23 PRDs with option-based questions**, **29 questions** in total.

---

## Project-wide

### [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) — Registry list pagination and sorting

**Status:** Approved · **Date:** 2026-12-12 · **Feature:** None (project-wide)

#### Q1. Page size
**Question:** Is the page size fixed at 10 rows, or is 10 only the default with a user-selectable size?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Fixed 10 rows per page on all three lists | ✅ | ✅ |
| B | Default 10 rows with a page-size selector (10/20/50) | — | — |
| C | Not decided yet | — | — |

#### Q2. Sorting
**Question:** Do the account and category tables need column sorting like the asset table, or is the current alphabetical order enough?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep alphabetical order only; add pagination only | — | — |
| B | Add column sorting like the asset table | — | ✅ |
| C | Not decided yet | — | — |

#### Q3. Sortable columns
**Question:** Which columns are sortable in the account and category tables? (Asset columns stay as they are: asset number, name, registration date.)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Accounts: name, email, role, created date; categories: name, created date | — | — |
| B | Accounts and categories: name and created date only; assets unchanged | — | ✅ |
| C | Every visible column | — | — |
| D | Not decided yet | — | — |

#### Q4. Default order
**Question:** What order is shown when a list first opens?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Accounts and categories by name ascending; assets keep newest first | — | — |
| B | Newest first on all three lists | — | ✅ |
| C | Not decided yet | — | — |

#### Q5. Pagination details
**Question:** Should the account and category lists use exactly the asset list's pagination details (range line plus numbered pages and previous/next), or page numbers only?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Exactly like the asset list: range line, numbered pages, previous/next | ✅ | ✅ |
| B | Numbered page buttons only, without the range line | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: options A, B, B, B, and A chosen for Q1–Q5.

---

## FEAT-001 — Foundation & access

### [PRD-002](../prds/PRD-002-admin-only-account-provisioning.md) — Admin-only account provisioning

**Status:** Approved · **Date:** 2026-12-11

**Question:** Who creates user accounts?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | System Admin only creates/manages accounts (no self-registration) | ✅ | ✅ |
| B | Self-registration with System Admin approval/activation | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-003](../prds/PRD-003-admin-account-management.md) — Admin account management and deletion

**Status:** Superseded by [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) · **Date:** 2026-12-11
> This decision was replaced by [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md). Kept here for history.

**Question:** What account management actions can a System Admin perform (besides creation)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create + edit + disable/enable + reset password (no hard delete; use disable) | ✅ | — |
| B | Create + edit + hard delete | — | ✅ |
| C | Create only (no later management) | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: option B chosen.

### [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md) — Arabic-first language and switching

**Status:** Approved · **Date:** 2026-12-11

**Question:** What is the default language and switching behavior?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Default Arabic; user can switch Arabic/English at any time and the choice is saved for the account/session | ✅ | ✅ |
| B | Default Arabic; switching available but not saved (resets to Arabic each visit) | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-006](../prds/PRD-006-login-identifier-and-authentication.md) — Login identifier and authentication

**Status:** Approved · **Date:** 2026-12-11

**Question:** What identifier does the user use to sign in? (Admin provisions accounts.)

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Username (set by admin) + password | ✅ | — |
| B | Email + password | — | ✅ |
| C | National/employee ID + password | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: option B chosen.

### [PRD-007](../prds/PRD-007-unauthorized-access-handling.md) — Unauthorized access handling

**Status:** Approved · **Date:** 2026-12-11

**Question:** What happens when a user without permission tries to access an admin page/action (e.g., edit asset or dashboard)?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Block the action and show a clear "Not authorized" message while keeping the user inside the system | ✅ | ✅ |
| B | Redirect the user to the sign-in page | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-008](../prds/PRD-008-dashboard-visibility-admin-only.md) — Dashboard visibility is admin-only

**Status:** Approved · **Date:** 2026-12-11

**Question:** Who can see the dashboard?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | System Admin only | ✅ | ✅ |
| B | System Admin and Viewer | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-009](../prds/PRD-009-minimum-one-active-admin.md) — Minimum one active admin

**Status:** Approved · **Date:** 2026-12-11

**Question:** Can the System Admin delete the last remaining admin account?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | No, the system must keep at least one active System Admin at all times | ✅ | ✅ |
| B | Yes, deletion is allowed even if no admin remains | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-010](../prds/PRD-010-session-persistence-until-logout.md) — Session persistence until logout

**Status:** Approved · **Date:** 2026-12-11

**Question:** How long does a login session last?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Session expires after 30 minutes of inactivity, with manual sign-out available | ✅ | — |
| B | Session expires after 8 hours or on sign-out (work-day session) | — | — |
| C | Session remains until the user signs out manually (no automatic expiry) | — | ✅ |
| D | Not decided yet | — | — |

**Outcome:** Approved: option C chosen.

### [PRD-032](../prds/PRD-032-account-deletion-creator-protection.md) — Account deletion and asset-creator protection

**Status:** Approved · **Date:** 2026-12-11 · Supersedes [PRD-003](../prds/PRD-003-admin-account-management.md)

**Question:** Can a System Admin hard-delete a user who has created one or more assets?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | No — block deletion while the user is the creator of any asset | ✅ | ✅ |
| B | Yes — allow deletion, keep attribution via a creator-name snapshot | — | — |
| C | Block deletion only for the last remaining System Admin (current [PRD-009](../prds/PRD-009-minimum-one-active-admin.md)) | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-035](../prds/PRD-035-forced-initial-password-change.md) — Forced initial password change for the seeded admin

**Status:** Approved · **Date:** 2026-12-12

**Question:** How should the seeded System Admin's deployment password be handled at first sign-in?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Require a new password before any other function can be used | ✅ | ✅ |
| B | Show a dismissible prompt but allow continued use | — | — |
| C | No forced change; the deployment password stays valid | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

---

## FEAT-002 — Asset registry

### [PRD-016](../prds/PRD-016-asset-category-fields-and-uniqueness.md) — Asset category fields and uniqueness

**Status:** Approved · **Date:** 2026-12-11

**Question:** What fields does an asset category have, and must names be unique?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Unique name + optional description | ✅ | ✅ |
| B | Unique name only | — | — |
| C | Non-unique name only | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-017](../prds/PRD-017-asset-number-generation.md) — Asset number generation and uniqueness

**Status:** Approved · **Date:** 2026-12-11

**Question:** How is the asset number assigned, and must it be unique?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Auto-generated by the system, unique, not editable | ✅ | ✅ |
| B | Admin-entered, must be unique | — | — |
| C | Admin-entered, may repeat | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-018](../prds/PRD-018-asset-deletion.md) — Asset deletion

**Status:** Approved · **Date:** 2026-12-11

**Question:** What happens when a System Admin deletes an asset?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Archive / soft delete (hidden but kept, restorable) | ✅ | — |
| B | Permanent hard delete (removed completely) | — | ✅ |
| C | Not decided yet | — | — |

**Outcome:** Approved: option B chosen.

### [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) — Category deletion when in use

**Status:** Approved · **Date:** 2026-12-11

**Question:** What happens when a System Admin deletes a category that still has assets?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Block deletion until no asset uses it | ✅ | ✅ |
| B | Allow deletion and move affected assets to "Uncategorized" | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-020](../prds/PRD-020-asset-photo.md) — Asset photo

**Status:** Approved · **Date:** 2026-12-11

**Question:** Is the asset photo required, and how many photos per asset?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Optional, single photo | ✅ | — |
| B | Required, single photo | — | ✅ |
| C | Optional, multiple photos | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: option B chosen.

### [PRD-021](../prds/PRD-021-asset-location-requirement.md) — Asset location requirement

**Status:** Approved · **Date:** 2026-12-11

**Question:** Must an asset have a geographic location when it is registered?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Required at creation | ✅ | ✅ |
| B | Optional at creation, can be added later on the map | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-033](../prds/PRD-033-map-location-capture.md) — Map location capture via pin

**Status:** Approved · **Date:** 2026-12-12 · Supersedes [PRD-027](../prds/PRD-027-map-location-capture.md)

**Question:** How does the System Admin set an asset's location on the map?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Pin on the map | ✅ | ✅ |
| B | Device GPS current location | — | — |
| C | Both GPS and pin | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md) — Nearby-asset duplicate warning

**Status:** Approved · **Date:** 2026-12-12 · Supersedes [PRD-028](../prds/PRD-028-nearby-asset-duplicate-warning.md)

#### Q1. Warning distance
**Question:** At what distance should the map warn that a new asset may duplicate an existing one?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Within 10 metres | ✅ | — |
| B | Within 25 metres | — | — |
| C | Within 50 metres | — | ✅ |
| D | Not decided yet | — | — |

#### Q2. Block or warn
**Question:** When a nearby asset is detected, should the system block registration or only warn?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Warn but allow saving | ✅ | ✅ |
| B | Block saving | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: Q1 option C (50 metres); Q2 option A (warn but allow saving).

---

## FEAT-003 — Interactive map

### [PRD-027](../prds/PRD-027-map-location-capture.md) — Map location capture via pin

**Status:** Superseded by [PRD-033](../prds/PRD-033-map-location-capture.md) · **Date:** 2026-12-11
> This decision was replaced by [PRD-033](../prds/PRD-033-map-location-capture.md). Kept here for history.

**Question:** How does the System Admin set an asset's location on the map?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Pin on the map | ✅ | ✅ |
| B | Device GPS current location | — | — |
| C | Both GPS and pin | — | — |
| D | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-028](../prds/PRD-028-nearby-asset-duplicate-warning.md) — Nearby-asset duplicate warning

**Status:** Superseded by [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md) · **Date:** 2026-12-11
> This decision was replaced by [PRD-034](../prds/PRD-034-nearby-asset-duplicate-warning.md). Kept here for history.

#### Q1. Warning distance
**Question:** At what distance should the map warn that a new asset may duplicate an existing one?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Within 10 metres | ✅ | — |
| B | Within 25 metres | — | — |
| C | Within 50 metres | — | ✅ |
| D | Not decided yet | — | — |

#### Q2. Block or warn
**Question:** When a nearby asset is detected, should the system block registration or only warn?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Warn but allow saving | ✅ | ✅ |
| B | Block saving | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: Q1 option C (50 metres); Q2 option A (warn but allow saving).

---

## FEAT-004 — Dashboard

### [PRD-030](../prds/PRD-030-dashboard-zero-count-display.md) — Dashboard zero-count display

**Status:** Approved · **Date:** 2026-12-11

**Question:** Should categories/statuses with no assets appear with a count of 0?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Show them with a count of 0 | ✅ | ✅ |
| B | Hide zero-count entries | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

### [PRD-031](../prds/PRD-031-dashboard-total-scope.md) — Dashboard total includes out-of-service assets

**Status:** Approved · **Date:** 2026-12-11

**Question:** Does the dashboard's total asset count include 'Out of service' assets?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Include all assets (including Out of service) | ✅ | ✅ |
| B | Exclude Out of service from the total | — | — |
| C | Not decided yet | — | — |

**Outcome:** Approved: option A chosen.

---

## PRDs with no options offered

These PRDs did not present an option table; the decision came from the business
description or was an assumed default confirmed by you.

| PRD | Title | Notes |
|---|---|---|
| [PRD-001](../prds/PRD-001-user-roles-and-permissions.md) | User roles and permissions | Provided by the user in the business description; no options were offered. |
| [PRD-005](../prds/PRD-005-responsive-web-access.md) | Responsive web access | Provided by the user in the business description; no options were offered. |
| [PRD-011](../prds/PRD-011-admin-created-initial-password.md) | Admin-created initial password | Assumed default, confirmed by the user in the summary. |
| [PRD-012](../prds/PRD-012-account-core-fields.md) | Account core fields | Assumed default, confirmed by the user in the summary. |
| [PRD-013](../prds/PRD-013-asset-core-data-fields.md) | Asset core data fields | Provided by the user in the business description; no options were offered. |
| [PRD-014](../prds/PRD-014-asset-statuses.md) | Asset statuses | Provided by the user in the business description; no options were offered. |
| [PRD-015](../prds/PRD-015-asset-category-management.md) | Asset category management | Provided by the user in the business description; no options were offered. |
| [PRD-022](../prds/PRD-022-asset-search-and-filtering.md) | Asset search and filtering | Provided by the user in the business description; no options were offered. |
| [PRD-023](../prds/PRD-023-asset-registration-date.md) | Asset registration date | Question asked ("How is the asset registration date set?"); no option table — answered by an assumed default confirmed by the user: set automatically at creation and not editable. |
| [PRD-024](../prds/PRD-024-map-assets-by-status.md) | Assets displayed on the map by status | Provided by the user in the business description; no options were offered. |
| [PRD-025](../prds/PRD-025-map-asset-details.md) | Asset details on map selection | Provided by the user in the business description; no options were offered. |
| [PRD-026](../prds/PRD-026-map-search-and-filtering.md) | Map search and filtering | Provided by the user in the business description; no options were offered. |
| [PRD-029](../prds/PRD-029-dashboard-indicators.md) | Dashboard indicators | Provided by the user in the business description; no options were offered. |
