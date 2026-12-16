# Client confirmation register (v2 baseline)

- **Status:** Answered; all 38 business questions have recorded owner answers. The Business Analysis stage itself awaits the owner's approval.
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (second answer batch recorded)
- **Business owner:** To be confirmed (client/business owner)
- **Technical owner:** To be confirmed (delivery team)
- **Source:** [BUSINESS-BRIEF.md](../BUSINESS-BRIEF.md)
- **Archived baseline:** tag [`v1-baseline`](https://github.com/Mohamed-A-Zaki/GeoWathiq/tree/v1-baseline)
- **Process:** [PROCESS.md](../PROCESS.md)
- **Client-facing Arabic version:** [CLIENT-CONFIRMATION.ar.md](CLIENT-CONFIRMATION.ar.md)

> A recommendation is not a decision. A question is `Approved` only when the owner's written answer is recorded: who answered, the date, the channel, and the answer itself.

## Answer record

**Send-ready sheet (Arabic):** [CLIENT-QUESTIONS-2026-12-15.ar.md](CLIENT-QUESTIONS-2026-12-15.ar.md) — the 22 questions that were sent for the second batch; the sheet is kept as the record of what was sent. All were answered.

**First batch — 2026-12-15:** recorded in [ANSWERS-2026-12-15.md](ANSWERS-2026-12-15.md). Answered: BQ-003, BQ-004, BQ-005, BQ-007, BQ-008, BQ-009, BQ-011, BQ-012, BQ-014, BQ-015, BQ-016, BQ-017, BQ-022, BQ-026, BQ-027, BQ-030, and the [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) pagination questions.

**Second batch — 2026-12-16:** recorded in [ANSWERS-2026-12-16.md](ANSWERS-2026-12-16.md). Answered the remaining 22 questions: BQ-001, BQ-002, BQ-006, BQ-010, BQ-013, BQ-018, BQ-019, BQ-020, BQ-021, BQ-023, BQ-024, BQ-025, BQ-028, BQ-029, BQ-031, BQ-032, BQ-033, BQ-034, BQ-035, BQ-036, BQ-037, and BQ-038.

The question blocks below remain the original offer; the answer logs record the owner's decisions and the v2 PRDs that carry each one. **No business question remains open.** The second answer batch also recorded owner directions D-01 to D-05 (performance, capacity, browsers, non-functional coverage, and process), which are carried by [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md) to [PRD-046](../prds/PRD-046-security-requirements-baseline.md) and [PROCESS.md](../PROCESS.md).

## 0. How to answer

1. Read each question and choose one option by its letter. If none fits, write your own answer.
2. Write the answer in the **Answer** line, with the name/role of the person answering, the date, and the channel (meeting, email, letter).
3. Round 1 (BQ-001 to BQ-020) blocked the PRDs; Round 2 (BQ-021 to BQ-034) and the review questions BQ-035 to BQ-038 blocked design and planning. All of them are now answered. TQ questions remain for the technical owner and are deferred to Engineering Planning.
4. If a question is not decided yet, say so; it stays `Not approved` and nothing is built on it.
5. Sign the sign-off at the end. The signed register is the source of truth for the new PRDs.

The register was built from the client brief and the archived v1 baseline. The v1 decisions are **candidates**, not confirmations.

**At a glance:** 38 business questions (20 Round 1, 14 Round 2, 4 added in the v2 review) — **all answered**; 12 technical questions (deferred to Engineering Planning); 15 assumptions (status noted below).

## 1. Gap analysis

### 1.1 What the brief states, and what was open before the answers

| Brief area | What the brief states | Archived v1 records | What was open before the answers |
|---|---|---|---|
| Roles | Two roles: System Admin and Viewer; the admin manages assets/categories and views all data and indicators; the viewer views, searches, and explores the map without modifying | v1 PRD 001, v1 PRD 007 | Exact permissions, dashboard visibility, account management |
| Accounts | Only "data protection and user permissions" | v1 PRD 002, v1 PRD 006, v1 PRD 010, v1 PRD 011, v1 PRD 012, v1 PRD 032, v1 PRD 035 | Who creates accounts, sign-in identifier, SSO, session, password, lifecycle |
| Assets | Eight data items, three statuses, admin add/edit/delete | v1 PRD 013 to v1 PRD 023 | Asset number source, required fields, photo, delete semantics, status workflow, registration date, search |
| Categories | Manage categories; examples: light poles, trees, guide signs | v1 PRD 015, v1 PRD 016, v1 PRD 019 | Fields, uniqueness, deletion, initial list |
| Map | Set location at registration, show all assets, distinguish by status, details on selection, search/filter, identify nearby assets | v1 PRD 024 to v1 PRD 028, v1 PRD 033, v1 PRD 034 | Capture method, distance, behavior, provider, address, default view |
| Dashboard | Total assets, by category, by status | v1 PRD 029, v1 PRD 030, v1 PRD 031, v1 PRD 037 | Visibility, total scope, zero counts, format, filters |
| General | Web, Arabic/English, desktop/mobile, Saudi Arabia, 50 users and 10,000 assets, simple UX, data protection and permissions | v1 PRD 004, v1 PRD 005, v1 PRD 008, v1 PRD 036 | Default language, dates, branding, hosting, retention, accessibility, acceptance |

### 1.2 What the brief leaves open (business)

| Area | Gap | Question |
|---|---|---|
| Scope | Export, import, audit, maintenance workflow, notifications are not mentioned | BQ-001, BQ-002, BQ-019, BQ-021, BQ-023 |
| Accounts | The brief does not describe registration, sign-in, session, or account lifecycle | BQ-004 to BQ-008, BQ-022 |
| Assets | The brief lists the fields but not which are required, how the number is assigned, or what deletion means | BQ-009 to BQ-012, BQ-024 |
| Categories | Fields, uniqueness, deletion rules, and the initial list are not specified | BQ-013, BQ-026, BQ-027 |
| Map | The capture method, duplicate distance, duplicate behavior, address, and default view are not specified | BQ-014 to BQ-016, BQ-028 |
| Dashboard | Who sees it, whether the total includes out-of-service assets, zero counts, format, and filters are not specified | BQ-003, BQ-029, BQ-030 |
| Language | The brief requires both languages but not the default, the date calendar, or the terminology | BQ-017, BQ-031 |
| Operations | Hosting, data residency, retention, backup, UAT, and training are not specified | BQ-018, BQ-033, BQ-020, BQ-034 |

### 1.3 What v1 added beyond the brief (confirm or remove)

| Archived v1 record | What it added beyond the brief | Question |
|---|---|---|
| v1 PRD 002, v1 PRD 006, v1 PRD 010, v1 PRD 011, v1 PRD 012, v1 PRD 032, v1 PRD 035 | Full account management, email sign-in, session until logout, forced initial password change, creator protection | BQ-004 to BQ-008, BQ-022 |
| v1 PRD 017 | Auto-generated asset number | BQ-009 |
| v1 PRD 018 | Permanent hard delete of assets | BQ-012 |
| v1 PRD 020 | Required, single asset photo | BQ-011 |
| v1 PRD 034 | 50 m nearby-asset warning | BQ-015, BQ-016 |
| v1 PRD 036 | Fixed 10-row pagination and column sorting | Assumption (UX) |
| v1 PRD 037 | Role-based landing page and dashboard home | Assumption (UX) |
| v1 PRD 008 | Dashboard visible to System Admin only | BQ-003 |
| v1 PRD 030, v1 PRD 031 | Zero-count entries and total scope | BQ-030 |
| v1 PRD 016, v1 PRD 019 | Category description/uniqueness and in-use delete block | BQ-026, BQ-027 |
| v1 PRD 021, v1 PRD 023 | Required location and automatic registration date | BQ-010, BQ-024 |
| v1 PRD 022 | Exact search fields | BQ-025 |
| v1 PRD 009, v1 PRD 032 | Last-admin and asset-creator protection | BQ-008 |

### 1.4 What may be missing from both

| Area | Gap | Question |
|---|---|---|
| Existing data | Import of the current asset register (Excel/CSV) | BQ-002 |
| Reporting | Export to Excel/PDF | BQ-021 |
| Accountability | Audit trail of asset/account changes | BQ-019 |
| Identity | Entity SSO or Nafath | BQ-006 |
| Hosting | On-premises/cloud and Saudi data residency | BQ-018 |
| Retention | Deleted records and photo retention; backups | BQ-033 |
| Branding | Logo, colors, fonts, and government identity | BQ-032 |
| Acceptance | UAT and sign-off; training and documentation | BQ-020, BQ-034 |
| Maintenance | Status workflow, notes, and any work-order behavior | BQ-023 |

### 1.5 Technical gaps

| Area | Gap | Question |
|---|---|---|
| Stack | Keep or change the v1 stack | TQ-001 |
| Hosting | Deployment target and operations | TQ-002 |
| Map | Leaflet/OSM, Google Maps, or Mapbox; tiles and geocoding | TQ-003 |
| Auth | JWT cookie, server-side session, or SSO | TQ-004 |
| Photos | Local disk or object storage | TQ-005 |
| Backup | Database and photo backup and retention | TQ-006 |
| API | REST/OpenAPI or GraphQL | TQ-007 |
| Testing | Unit, API, browser, and CI | TQ-008 |
| Operations | Monitoring, logging, and alerts | TQ-009 |
| Performance | Map clustering and database indexes at 10,000 assets | TQ-010 |
| Import | Import approach, if required | TQ-011 |
| Accessibility | WCAG target and browser support | TQ-012 |

## 2. Round 1: blocking business questions

These questions block the new PRDs. Each answer changes the product behavior or scope.

### BQ-001: First-release scope

**Question:** Is the first release limited to the four areas in the business brief, or does it include additional areas?

**Why it matters:** The brief describes assets, categories, the map, and the dashboard. v1 also built account management and other areas. Confirming the scope prevents unrequested work.

| # | Option | Recommended |
|---|---|---|
| A | Limited to the brief: assets, categories, map, dashboard, plus sign-in and roles | ✅ |
| B | Brief plus Excel export of assets and the dashboard | |
| C | Brief plus Excel export and import of existing assets | |
| D | Other (write it) | |
| E | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-002: Import of existing assets

**Question:** Does the client need to import existing asset data (Excel/CSV) in the first release?

**Why it matters:** With 10,000 assets, manual entry is impractical. If an existing register exists, import is a first-release requirement.

| # | Option | Recommended |
|---|---|---|
| A | No, assets are entered manually | ✅ |
| B | Yes, a one-time import of the existing register | |
| C | Yes, recurring imports | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-003: Dashboard visibility

**Question:** Who can see the dashboard?

**Why it matters:** The brief says the System Admin views the indicators; it does not say the Viewer can. This affects permissions and navigation.

| # | Option | Recommended |
|---|---|---|
| A | System Admin only (v1) | ✅ |
| B | Both roles | |
| C | Viewer sees a limited read-only dashboard | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-004: Who creates user accounts

**Question:** Who creates user accounts?

**Why it matters:** The brief mentions permissions but not account provisioning. This decides the account lifecycle and the sign-in flow.

| # | Option | Recommended |
|---|---|---|
| A | System Admin creates and manages accounts; no self-registration (v1) | ✅ |
| B | Users self-register and an admin approves | |
| C | Accounts come from an external identity provider/SSO | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-005: Sign-in identifier

**Question:** What identifier does a user sign in with?

**Why it matters:** The identifier is a required unique field and drives validation, invitations, and support.

| # | Option | Recommended |
|---|---|---|
| A | Email address (v1) | ✅ |
| B | Username chosen by the admin | |
| C | Employee/national ID | |
| D | Mobile number | |
| E | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-006: SSO or Nafath

**Question:** Must sign-in go through the entity's SSO or Nafath, or are local accounts enough?

**Why it matters:** SSO/Nafath changes the architecture, the account model, and the security requirements.

| # | Option | Recommended |
|---|---|---|
| A | Local accounts only | ✅ |
| B | Entity SSO | |
| C | Nafath | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-007: Session duration

**Question:** How long does a signed-in session last?

**Why it matters:** A session that never expires is a security risk on shared field devices; the choice affects security and daily use.

| # | Option | Recommended |
|---|---|---|
| A | 30 minutes of inactivity, with manual sign-out | ✅ |
| B | 8 hours or manual sign-out (work-day session) | |
| C | Until the user signs out manually (v1) | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-008: Account lifecycle

**Question:** What can an admin do with an account after creation?

**Why it matters:** Government records need traceability. Disabling an account preserves history; deleting it does not.

| # | Option | Recommended |
|---|---|---|
| A | Edit and disable/enable; no hard delete | ✅ |
| B | Edit and hard delete, with last-admin and asset-creator guards (v1) | |
| C | Create only; no later management | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-009: Asset number source

**Question:** How is the asset number assigned?

**Why it matters:** If the entity already labels assets in the field, the system must use that number; auto-generation would create a second identity.

| # | Option | Recommended |
|---|---|---|
| A | Auto-generated by the system, unique, not editable (v1) | |
| B | Entered by the admin, unique | ✅ |
| C | Entered by the admin, may repeat | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-010: Required asset fields

**Question:** Which asset fields are required when an asset is registered?

**Why it matters:** Required fields determine data quality and how fast field staff can register an asset.

| # | Option | Recommended |
|---|---|---|
| A | All eight fields (v1 required the photo; notes optional) | |
| B | Number, name, category, status, and location required; photo and notes optional | ✅ |
| C | Only number and name required | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-011: Asset photo policy

**Question:** Is the asset photo required or optional, and how many photos per asset?

**Why it matters:** The brief lists a photo but does not say it is mandatory; requiring it can block registration when a photo cannot be taken.

| # | Option | Recommended |
|---|---|---|
| A | Optional, one photo | ✅ |
| B | Required, one photo (v1) | |
| C | Optional, multiple photos | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-012: Asset deletion

**Question:** What happens when an admin deletes an asset?

**Why it matters:** The brief says delete but not how. Permanent deletion of a government asset record may be unacceptable.

| # | Option | Recommended |
|---|---|---|
| A | Soft delete/archive; hidden but restorable | ✅ |
| B | Permanent hard delete, with confirmation (v1) | |
| C | Only the admin can hard delete, with an audit entry | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-013: Initial asset categories

**Question:** Where do the initial asset categories come from?

**Why it matters:** Every asset needs a category; the launch data must be ready.

| # | Option | Recommended |
|---|---|---|
| A | Seed the three examples in the brief; the admin adds more (v1) | ✅ |
| B | The client provides the full category list before launch | |
| C | Start empty; the admin creates all categories | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-014: Location capture

**Question:** How does the admin set an asset's location?

**Why it matters:** Field staff may need GPS; office staff may need a pin. The choice affects the map UI and permissions.

| # | Option | Recommended |
|---|---|---|
| A | Pin on the map (v1) | |
| B | Device GPS, when available | |
| C | Both pin and GPS | ✅ |
| D | Address search | |
| E | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-015: Nearby-asset distance

**Question:** At what distance should the system warn about a nearby existing asset?

**Why it matters:** The brief asks to avoid duplicate registration but gives no distance. Too small misses duplicates; too large creates false alarms.

| # | Option | Recommended |
|---|---|---|
| A | 10 metres | |
| B | 25 metres | |
| C | 50 metres (v1) | ✅ |
| D | Other (write it) | |
| E | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-016: Nearby-asset behavior

**Question:** When a nearby asset is found, should the system warn or block?

**Why it matters:** Blocking can prevent legitimate nearby assets (for example, a row of light poles); a warning preserves data quality without stopping work.

| # | Option | Recommended |
|---|---|---|
| A | Warn but allow saving (v1) | ✅ |
| B | Block saving until the admin confirms | |
| C | Warn only when the category is the same | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-017: Default language

**Question:** What is the default interface language?

**Why it matters:** The brief requires both languages but not the default; this affects first-use experience and training.

| # | Option | Recommended |
|---|---|---|
| A | Arabic (v1) | ✅ |
| B | English | |
| C | The browser's language | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-018: Hosting and data residency

**Question:** Where will the system run, and must the data stay inside Saudi Arabia?

**Why it matters:** Government data may be subject to data-residency and PDPL requirements; hosting changes security, backup, and operations.

| # | Option | Recommended |
|---|---|---|
| A | On-premises at the entity, inside Saudi Arabia | ✅ |
| B | A Saudi cloud region | |
| C | Local development only for now (v1) | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-019: Audit trail

**Question:** Does the client need an audit trail of who created, changed, or deleted assets and accounts?

**Why it matters:** Accountability for public assets; also needed to investigate mistakes and disputes.

| # | Option | Recommended |
|---|---|---|
| A | Yes, for assets and accounts | ✅ |
| B | Yes, for assets only | |
| C | No audit trail | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-020: Acceptance and sign-off

**Question:** How will the client accept the first release?

**Why it matters:** The confirmation gate applies to delivery too; acceptance criteria must be agreed before building.

| # | Option | Recommended |
|---|---|---|
| A | User acceptance testing on a staging environment, with a written sign-off | ✅ |
| B | A demo and written sign-off | |
| C | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

## 3. Round 2: business questions before design

These questions can wait until Round 1 is answered; they block the design and planning.

### BQ-021: Export and reporting

**Question:** Does the client need to export assets or dashboard figures?

**Why it matters:** Government reporting often needs Excel or PDF; it is not in the brief.

| # | Option | Recommended |
|---|---|---|
| A | No export in the first release | |
| B | Excel export of the asset list and dashboard | ✅ |
| C | Excel and PDF export | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-022: Initial password and forced change

**Question:** How is a new account's first password handled?

**Why it matters:** The v1 forced a password change at first sign-in; the brief does not mention it.

| # | Option | Recommended |
|---|---|---|
| A | Admin sets a temporary password; the user must change it at first sign-in (v1) | ✅ |
| B | Admin sets a permanent password; no forced change | |
| C | The user receives a one-time invitation link | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-023: Status workflow

**Question:** Can an admin change an asset's status freely, or is there a workflow?

**Why it matters:** The brief lists three statuses but not the transitions; a maintenance workflow may be needed.

| # | Option | Recommended |
|---|---|---|
| A | Any status to any status, by the admin (v1) | ✅ |
| B | A workflow (Good to Needs maintenance to Out of service) with notes | |
| C | Status is read-only after creation | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-024: Registration date

**Question:** Is the registration date set automatically or entered by the admin?

**Why it matters:** Backdated records may be needed when migrating existing assets.

| # | Option | Recommended |
|---|---|---|
| A | Automatic, not editable (v1) | ✅ |
| B | Automatic but editable by the admin | |
| C | Entered by the admin | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-025: Search fields

**Question:** Which asset fields should search cover?

**Why it matters:** The brief requires search but not its fields; this affects the search index and the UI.

| # | Option | Recommended |
|---|---|---|
| A | Asset number, name, category, and status (v1) | ✅ |
| B | Add registration date range and notes | |
| C | Full-text search across all fields | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-026: Category fields

**Question:** What fields does an asset category have?

**Why it matters:** Category fields drive the management screen and the data model.

| # | Option | Recommended |
|---|---|---|
| A | Unique name and optional description (v1) | ✅ |
| B | Name only | |
| C | Name, code, and description | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-027: Deleting a category in use

**Question:** What happens when an admin deletes a category that still has assets?

**Why it matters:** Deleting it can orphan assets; blocking it can frustrate the admin.

| # | Option | Recommended |
|---|---|---|
| A | Block deletion until no asset uses it (v1) | ✅ |
| B | Delete it and move affected assets to "Uncategorized" | |
| C | Never allow category deletion | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-028: Address and geocoding

**Question:** Does an asset need a written address, or are coordinates enough?

**Why it matters:** The brief lists a geographic location but not an address; geocoding adds a map provider and data cost.

| # | Option | Recommended |
|---|---|---|
| A | Coordinates only (v1) | ✅ |
| B | Coordinates and a written address | |
| C | Address search, then coordinates | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-029: Dashboard content and format

**Question:** What should the dashboard show?

**Why it matters:** The brief asks for a simple indicators dashboard; v1 added cards, charts, and tables.

| # | Option | Recommended |
|---|---|---|
| A | Total, by category, and by status as KPI cards and tables (v1) | ✅ |
| B | Add charts | |
| C | Numbers only | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-030: Dashboard total and zero counts

**Question:** Does the total include out-of-service assets, and should empty categories/statuses appear with zero?

**Why it matters:** The numbers must match the client's reporting definition.

| # | Option | Recommended |
|---|---|---|
| A | Include out-of-service; show zero-count entries (v1) | ✅ |
| B | Exclude out-of-service from the total | |
| C | Show both totals | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-031: Date calendar

**Question:** Should dates be shown in the Gregorian or Hijri calendar?

**Why it matters:** Government users may work with Hijri dates; the choice affects every date field and report.

| # | Option | Recommended |
|---|---|---|
| A | Gregorian | ✅ |
| B | Hijri | |
| C | Both | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-032: Branding and identity

**Question:** Does the client have a logo, color palette, font, or design guide?

**Why it matters:** The design system depends on the brand; v1 invented a "Saudi Government Minimalism" identity.

| # | Option | Recommended |
|---|---|---|
| A | The client provides brand assets | ✅ |
| B | Use the v1 identity | |
| C | A neutral government style | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-033: Deleted-record retention and backups

**Question:** How long should deleted assets and photos be kept, and how often is data backed up?

**Why it matters:** Retention and backups are operational requirements for government records.

| # | Option | Recommended |
|---|---|---|
| A | Soft-deleted records kept 30 days; daily backups | ✅ |
| B | No retention; permanent deletion | |
| C | The client's records policy (write it) | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-034: Training and documentation

**Question:** Does the client need a user guide or training for the first release?

**Why it matters:** Adoption depends on training, especially for field staff.

| # | Option | Recommended |
|---|---|---|
| A | An Arabic user guide and admin training | ✅ |
| B | An Arabic user guide only | |
| C | No training or documentation | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-035: Landing page after sign-in

**Question:** Where does each role land after sign-in now that the dashboard is visible to both roles?

**Why it matters:** v1 sent the System Admin to the dashboard and the Viewer to the asset list; the shared dashboard makes the old routing inconsistent.

| # | Option | Recommended |
|---|---|---|
| A | Both roles land on the dashboard; the dashboard is the home page and no separate home page remains | ✅ |
| B | System Admin lands on the dashboard; Viewer lands on the asset list | |
| C | Both roles land on a separate home page with links to the sections | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-036: Permissions model

**Question:** Does "permissions" mean the two roles in the brief, or per-user granular permissions?

**Why it matters:** The brief names two user types. Granular permissions change the account screens, the data model, and the test scope.

| # | Option | Recommended |
|---|---|---|
| A | The two roles only, as in the brief | ✅ |
| B | The two roles plus per-user permissions | |
| C | Role templates with per-user overrides | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-037: Account contact email

**Question:** Is an email address needed as contact data even though sign-in is by username?

**Why it matters:** v1 used email as the sign-in identifier. In v2 the username is the identifier; an email field would be optional contact data and affects the account fields and privacy.

| # | Option | Recommended |
|---|---|---|
| A | No email in the current scope | ✅ |
| B | An optional email on each account | |
| C | A required email on each account, not used for sign-in | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P2 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### BQ-038: Status of a new asset

**Question:** Does a new asset start with a default status, or must the System Admin choose one before saving?

**Why it matters:** The status vocabulary is fixed, but the entry point into it is not. A default speeds registration; a required choice forces a deliberate classification.

| # | Option | Recommended |
|---|---|---|
| A | Defaults to Good; the System Admin may choose another status before saving | ✅ |
| B | The System Admin must choose one of the three statuses; there is no default | |
| C | Another default (write it) | |
| D | Not decided yet | |

**Owner:** Client/business owner · **Priority:** P1 · **Status:** Answered (see answer log)

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

## 4. Assumptions

These were safe defaults, not client decisions. An assumption confirmed by an owner answer is superseded by the recorded decision; the rest remain defaults for Engineering Planning or design and are not approved business rules.

| # | Assumption | Status / source |
|---|---|---|
| A-01 | The app is a responsive web application for desktop and mobile browsers | Confirmed by [PRD-005](../prds/PRD-005-responsive-web-access.md) |
| A-02 | Arabic and English are both supported, with RTL/LTR layout; the preference is saved per user | Confirmed by BQ-017 / [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md) |
| A-03 | The three statuses are fixed; default Good; status can change from any status to any other | Confirmed by BQ-010 / BQ-038 / BQ-023 / [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-038](../prds/PRD-038-asset-status-assignment-and-changes.md) |
| A-04 | An asset name is not unique; the asset number is the identity | Confirmed by BQ-010 / [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-017](../prds/PRD-017-asset-number-generation.md) |
| A-05 | Search is partial, case-insensitive, and Arabic-normalized (alef/hamza, taa marbuta, diacritics, tatweel); text search covers name and number; filters cover category, status, and registration-date range | Confirmed by BQ-025 / [PRD-022](../prds/PRD-022-asset-search-and-filtering.md) |
| A-06 | Lists paginate at 10 rows, newest first, with sortable columns | Confirmed by [PRD-036](../prds/PRD-036-registry-list-pagination-and-sorting.md) |
| A-07 | Both roles land on the dashboard, which is the home page | Confirmed by BQ-035 / [PRD-037](../prds/PRD-037-role-based-landing-and-dashboard-home.md) |
| A-08 | Current stable Chrome, Edge, Firefox, and Safari; no legacy browser requirement | Confirmed by D-03 / [PRD-041](../prds/PRD-041-supported-browsers.md) |
| A-09 | WCAG 2.2 AA is the accessibility target | Default for design/Engineering Planning; not an owner decision |
| A-10 | Dates are Gregorian DD/MM/YYYY and handled in the Riyadh timezone | Confirmed by BQ-031 / [PRD-042](../prds/PRD-042-date-display-and-timezone.md) |
| A-11 | Security outcomes: HTTPS, secure password storage, backend role checks, expiring sessions, validation; no business audit trail; technical/security logs per engineering design | Confirmed/derived in [PRD-046](../prds/PRD-046-security-requirements-baseline.md), BQ-019 / [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md); mechanisms in Engineering Planning |
| A-12 | The initial usage volume is 50 accounts and 10,000 assets; it is not a maximum capacity and not a 50-concurrent-user requirement | Clarified by D-02 / [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md) |
| A-13 | The map clusters markers at scale so 10,000 assets remain usable | Default for Engineering Planning; not an owner decision |
| A-14 | Photos are compressed and stored per asset; JPG/PNG up to 5 MB; compression/storage are technical | Limit confirmed by [PRD-020](../prds/PRD-020-asset-photo.md); compression/storage in Engineering Planning |
| A-15 | No email/SMS notifications and no maintenance work orders in the first release | Out of scope under BQ-001 / [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md) |

## 5. Technical questions (technical owner)

These are for the delivery team, not the client. They can be answered in parallel with Round 1.

### TQ-001: Stack

**Question:** Do we keep the v1 stack or change it?

| # | Option | Recommended |
|---|---|---|
| A | Keep it: React/Vite/TypeScript/Tailwind/shadcn, NestJS/TypeORM, PostgreSQL/PostGIS | ✅ |
| B | Change the frontend stack | |
| C | Change the backend stack | |
| D | Not decided yet | |

**Owner:** Technical owner · **Priority:** P1 · **Status:** Waiting for technical owner

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### TQ-002: Hosting and deployment

**Question:** Where will the system be deployed and operated?

| # | Option | Recommended |
|---|---|---|
| A | On-premises with Docker Compose | ✅ |
| B | A Saudi cloud environment | |
| C | Local development only for now | |
| D | Not decided yet | |

**Owner:** Technical owner · **Priority:** P1 · **Status:** Waiting for technical owner

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### TQ-003: Map provider

**Question:** Which map provider and tiles do we use?

| # | Option | Recommended |
|---|---|---|
| A | Leaflet + OpenStreetMap (v1) | ✅ |
| B | Google Maps | |
| C | Mapbox | |
| D | Not decided yet | |

**Owner:** Technical owner · **Priority:** P1 · **Status:** Waiting for technical owner

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### TQ-004: Authentication mechanism

**Question:** How is the session carried and revoked?

| # | Option | Recommended |
|---|---|---|
| A | JWT in an HTTP-only cookie with a user-existence check (v1) | |
| B | Server-side sessions in PostgreSQL | ✅ |
| C | SSO/OIDC | |
| D | Not decided yet | |

**Owner:** Technical owner · **Priority:** P1 · **Status:** Waiting for technical owner

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### TQ-005: Photo storage

**Question:** Where are asset photos stored?

| # | Option | Recommended |
|---|---|---|
| A | Local disk (v1) | |
| B | S3-compatible object storage | ✅ |
| C | Not decided yet | |

**Owner:** Technical owner · **Priority:** P2 · **Status:** Waiting for technical owner

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### TQ-006: Backup and retention

**Question:** What is the backup and retention policy for the database and photos?

| # | Option | Recommended |
|---|---|---|
| A | Daily backups, 30-day retention | ✅ |
| B | Weekly backups | |
| C | The client's records policy (write it) | |
| D | Not decided yet | |

**Owner:** Technical owner · **Priority:** P2 · **Status:** Waiting for technical owner

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### TQ-007: API style

**Question:** What API style connects the frontend and backend?

| # | Option | Recommended |
|---|---|---|
| A | REST + OpenAPI (v1) | ✅ |
| B | GraphQL | |
| C | Not decided yet | |

**Owner:** Technical owner · **Priority:** P2 · **Status:** Waiting for technical owner

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### TQ-008: Testing and CI

**Question:** What level of automated testing and CI do we commit to?

| # | Option | Recommended |
|---|---|---|
| A | Unit, API, and browser tests with CI (v1) | ✅ |
| B | Unit tests only | |
| C | Not decided yet | |

**Owner:** Technical owner · **Priority:** P2 · **Status:** Waiting for technical owner

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### TQ-009: Monitoring and logging

**Question:** What monitoring, logging, and alerting is required?

| # | Option | Recommended |
|---|---|---|
| A | Structured logs, health checks, and alerts | ✅ |
| B | Basic logs only | |
| C | Not decided yet | |

**Owner:** Technical owner · **Priority:** P2 · **Status:** Waiting for technical owner

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### TQ-010: Performance at scale

**Question:** How do we keep the map and lists usable at 10,000 assets?

| # | Option | Recommended |
|---|---|---|
| A | Map clustering, database indexes, and pagination | ✅ |
| B | No clustering; simple markers | |
| C | Not decided yet | |

**Owner:** Technical owner · **Priority:** P2 · **Status:** Waiting for technical owner

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### TQ-011: Import approach

**Question:** If import is required (BQ-002), how is it done?

| # | Option | Recommended |
|---|---|---|
| A | A one-time script with validation | ✅ |
| B | An admin import screen | |
| C | An API for an external system | |
| D | Not decided yet | |

**Owner:** Technical owner · **Priority:** P2 · **Status:** Waiting for technical owner

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

### TQ-012: Accessibility and browser support

**Question:** What accessibility and browser support do we commit to?

| # | Option | Recommended |
|---|---|---|
| A | WCAG 2.2 AA and modern evergreen browsers | ✅ |
| B | Basic accessibility and modern browsers | |
| C | Not decided yet | |

**Owner:** Technical owner · **Priority:** P2 · **Status:** Waiting for technical owner

**Answer:** ______ · **Answered by:** ______ · **Date:** ______ · **Channel:** ______

## 6. Sign-off

This register is approved when each question has a written answer and the owner signs below.

| Role | Name | Signature | Date |
|---|---|---|---|
| Client/business owner | | | |
| Technical owner | | | |
| Project owner | | | |

## 7. Next step

1. The project owner reviews this draft and removes or adds questions.
2. The register is sent to the client/business owner (Arabic version) and the technical owner (TQ section).
3. Answers are recorded question by question, with who/date/channel.
4. The new feature map and PRDs are written from the answers, one feature at a time.
5. The v1 prototype is reconciled against the new PRDs only after they are approved.
