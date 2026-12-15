# PRD-035: Forced initial password change

- **Status:** Superseded by [PRD-011](PRD-011-initial-password-and-reset.md)
- **Date:** 2026-12-15
- **Baseline:** v2 (the v1 decision is retained only for traceability)
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Related:** [PRD-011](PRD-011-initial-password-and-reset.md)

## Context
The v1 baseline required the seeded System Admin to change the deployment-provided password at first sign-in before using any other function. The v2 business owner chose no mandatory forced password change, including for the first account, so the v1 rule is replaced.

## Options offered and your choice
**Question:** How should the seeded System Admin's deployment password be handled at first sign-in?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Require a new password before any other function can be used | ✅ | ✅ |
| B | Show a dismissible prompt but allow continued use | | |
| C | No forced change; the deployment password stays valid | | |
| D | Not decided yet | | |

**Outcome:** Superseded: the v1 forced-change decision was replaced by [PRD-011](PRD-011-initial-password-and-reset.md) on 2026-12-15.

## Decision
Superseded. The current decision is [PRD-011](PRD-011-initial-password-and-reset.md): the System Admin sets the initial password and there is no mandatory forced password change at first sign-in. The creation and protection of the first administrator's credentials are Engineering Planning decisions.

## Consequences
- This record has no current behavior of its own; it preserves the v1 decision for traceability.
- The current password-setting, reset, and recovery rules are in [PRD-011](PRD-011-initial-password-and-reset.md) and [PRD-003](PRD-003-account-management.md).

## Acceptance criteria
None in this record. The current acceptance criteria are in [PRD-011](PRD-011-initial-password-and-reset.md).
