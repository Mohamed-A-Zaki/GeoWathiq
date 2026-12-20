# PRD-045: Soft-deleted asset retention

- **Status:** Approved
- **Date:** 2026-12-15
- **Updated:** 2026-12-16 (BQ-033 answer recorded)
- **Baseline:** v2 (current decision; the archived v1 record is historical)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-018](PRD-018-asset-soft-deletion.md), [PRD-019](PRD-019-asset-category-deletion-when-in-use.md), [PRD-039](PRD-039-first-release-scope-and-exclusions.md), [PRD-044](PRD-044-business-audit-and-technical-logging.md)

## Context
Assets are soft-deleted (see [PRD-018](PRD-018-asset-soft-deletion.md)). The question asked how long deleted assets and photos are kept and how often data is backed up. On 2026-12-16 the owner answered that soft-deleted assets are retained without automatic deletion after 30 days, there is no restore function in the current scope, and backup, restore, and data-protection mechanisms are studied in Engineering Planning without imposing a production backup policy at this stage (BQ-033).

## Options offered and your choice
**Question (BQ-033):** How long should deleted assets and photos be kept, and how often is data backed up?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Soft-deleted records kept 30 days; daily backups | ✅ | |
| B | No retention; permanent deletion | | |
| C | The client's records policy (write it) | | |
| D | Not decided yet | | |
| E | Other: retain soft-deleted assets; no automatic deletion; no restore; backups studied in Engineering Planning | | ✅ |

**Outcome:** Approved: option E (custom answer) chosen on 2026-12-16 (see [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md)).

## Decision
- A soft-deleted asset is **retained**; it is not automatically deleted after 30 days or on any other fixed schedule.
- No automatic purge of soft-deleted assets is implemented in the current scope.
- No restore function or deleted-records screen is in the current scope (see [PRD-018](PRD-018-asset-soft-deletion.md)).
- Soft-deleted assets remain excluded from the asset list, search, map, and dashboard counts (see [PRD-018](PRD-018-asset-soft-deletion.md)).
- A soft-deleted asset still counts as using its category, so its category cannot be deleted (see [PRD-019](PRD-019-asset-category-deletion-when-in-use.md)).
- Backup, restore, and data-protection mechanisms are studied in Engineering Planning; no production backup frequency or retention policy is imposed by this decision.

## Consequences
- A soft-deleted asset remains stored beyond 30 days.
- No scheduled task deletes soft-deleted assets automatically.
- There is no user-accessible restore path.
- The category of a soft-deleted asset remains protected from deletion.
- Backup and restore requirements are carried to Engineering Planning and recorded there as technical decisions.

## Acceptance criteria
- **Given** a soft-deleted asset, **When** more than 30 days pass, **Then** the asset record is still retained and not automatically deleted.
- **Given** a soft-deleted asset, **When** the asset list, search, map, or dashboard is viewed, **Then** the asset does not appear (see [PRD-018](PRD-018-asset-soft-deletion.md)).
- **Given** a soft-deleted asset, **When** the System Admin looks for a restore action or screen, **Then** none is available.
- **Given** a soft-deleted asset in a category, **When** the System Admin tries to delete that category, **Then** the deletion is blocked (see [PRD-019](PRD-019-asset-category-deletion-when-in-use.md)).
- **Given** the system in operation, **When** the retention behavior is inspected, **Then** no automatic purge schedule for soft-deleted assets is configured.
- **Given** the engineering design, **When** backup and restore are reviewed, **Then** they are addressed as Engineering Planning decisions rather than as a fixed production policy in this PRD.
