# PRD-032: Account deletion and asset-creator protection

- **Status:** Superseded by [PRD-003](PRD-003-account-management.md)
- **Date:** 2026-12-15
- **Baseline:** v2 (the v1 decision is retained only for traceability)
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-003](PRD-003-account-management.md), [PRD-009](PRD-009-minimum-one-active-admin.md)

## Context
The v1 baseline allowed a System Admin to hard-delete an account, guarded by the last-administrator rule and an asset-creator protection rule. The v2 business owner replaced hard delete with enable/disable, so the v1 deletion rules and the asset-creator guard no longer describe the current account lifecycle.

## Options offered and your choice
**Question:** Can a System Admin hard-delete a user who has created one or more assets?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | No — block deletion while the user is the creator of any asset | ✅ | ✅ |
| B | Yes — allow deletion and keep attribution through a creator-name snapshot | | |
| C | Block deletion only for the last remaining System Admin | | |
| D | Not decided yet | | |

**Outcome:** Superseded: the v1 hard-delete decision was replaced by [PRD-003](PRD-003-account-management.md) on 2026-12-15.

## Decision
Superseded. Accounts are not hard-deleted in v2. The current decision is [PRD-003](PRD-003-account-management.md): a System Admin can edit an account, assign or change its role, enable or disable it, and reset its password; the account record is retained.

## Consequences
- This record has no current behavior of its own; it preserves the v1 decision for traceability.
- The asset-creator protection is no longer needed as a deletion guard because account deletion does not exist in the current scope.
- The last-administrator rule remains in [PRD-009](PRD-009-minimum-one-active-admin.md), now applied to disabling an account and changing a role.

## Acceptance criteria
None in this record. The current acceptance criteria are in [PRD-003](PRD-003-account-management.md) and [PRD-009](PRD-009-minimum-one-active-admin.md).
