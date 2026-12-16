# TASK-010: Provide idempotent setup seeds for the first administrator and initial categories plus an opt-in demo dataset

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md)
- **Blocked by:** Q1 task-planning approval not recorded; dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-043](../prds/PRD-043-initial-category-data.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-015](../ARCHITECTURE.md#arch-015), [ARCH-027](../ARCHITECTURE.md#arch-027), [DB-004](../DATABASE.md#db-004), [DB-012](../DATABASE.md#db-012), [DB-014](../DATABASE.md#db-014), DELIVERY-AND-OPERATIONS
- **Touches:** backend/src/database/seeds, backend/package.json, backend/test/seeds
- **Thread:** None

## What

Create idempotent seed commands that create the first active System Admin and the three initial bilingual categories, plus an opt-in local demo dataset for trial and performance testing.

**Out of scope:** Installing or running seeds in a fresh-machine runbook ([TASK-024](TASK-024-local-trial-delivery-runbook.md)) and backup or restore of seeded data ([TASK-022](TASK-022-backup-restore-and-log-operations.md)).

## Why

[DB-004](../DATABASE.md#db-004) and [DB-012](../DATABASE.md#db-012) require an idempotent first administrator from deployment-provided credentials and three initial manageable bilingual categories, matching [PRD-043](../prds/PRD-043-initial-category-data.md). [DB-014](../DATABASE.md#db-014) and [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md) define an opt-in demo dataset of 50 accounts, 10 categories, and 10,000 non-deleted assets used for performance evidence, and [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md) keeps trial seeding local with no automatic production execution.

## How

1. Add `seed:setup` and `seed:demo` scripts under `backend/src/database/seeds/` using the TypeORM data source and validated environment; require setup variables `BOOTSTRAP_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_FULL_NAME`, and `BOOTSTRAP_ADMIN_PASSWORD`, and make `seed:demo` refuse to run when `NODE_ENV=production`.
2. Implement `seed:setup`: validate bootstrap credentials with [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) rules, hash the password with Argon2id, create the active System Admin only when no account matches `lower(username)`, and create categories `أعمدة الإنارة`/`Light poles`, `الأشجار`/`Trees`, and `اللوحات الإرشادية`/`Guide signs` only when their unique Arabic or English names are absent; repeat runs insert nothing and exit 0 without printing secrets.
3. Implement `seed:demo` for a dedicated local database: create 50 accounts across both roles and active/inactive statuses with hashed test-only passwords, 10 bilingual categories, and 10,000 non-deleted assets spread across all categories and the three statuses with valid KSA coordinates and registration dates spanning multiple months; generate the approved reference subset (500) of optional small JPG/PNG photos into the uploads directory and 100 soft-deleted asset rows per [TEST-CONDITIONS](../engineering-plan/TEST-CONDITIONS.md).
4. Record deterministic seeded counts and parameter choices in command output without secret values; ensure rerunning `seed:demo` on an already seeded demo database either exits cleanly or requires the documented reset procedure rather than silently duplicating data.
5. Add database integration tests for fresh setup creation, setup idempotence on second run, bootstrap credential validation, production refusal of demo seed, exact demo count checks (50 accounts, 10 categories, 10,000 non-deleted assets plus documented subsets), Argon2id verification, and absence of passwords or hashes in logs.

## Acceptance criteria

- **Given** a freshly migrated database and valid bootstrap variables, **When** `seed:setup` runs, **Then** exactly one active System Admin and the three named bilingual categories exist.
- **Given** the setup seed already ran, **When** it runs again, **Then** no account or category is duplicated, the command exits 0, and no password or hash is printed.
- **Given** invalid bootstrap username or password variables, **When** `seed:setup` runs, **Then** it exits non-zero with a validation error and creates nothing.
- **Given** `NODE_ENV=production`, **When** `seed:demo` is invoked, **Then** it refuses with a non-zero exit code and inserts nothing.
- **Given** a local non-production database, **When** `seed:demo` runs, **Then** 50 accounts, 10 categories, and 10,000 non-deleted assets exist across all categories and statuses, with the documented photo and soft-deleted subsets and valid KSA coordinates.
- **Given** the seeded administrator, **When** verifying the stored hash with Argon2id, **Then** the bootstrap password matches and the database stores only the hash.
- **Given** the seed codebase, **When** type-check, lint, and integration tests run, **Then** all pass.

## Blockers

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Dependencies not Done: [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-010 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-010 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
