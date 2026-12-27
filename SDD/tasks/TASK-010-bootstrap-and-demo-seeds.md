# TASK-010: Provide idempotent setup seeds for the first administrator and initial categories plus an opt-in demo dataset

- **Status:** Done
- **Date:** 2026-12-17
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-002](TASK-002-auth-and-session-backend.md), [TASK-005](TASK-005-initial-schema-entities-and-constraints.md)
- **Blocked by:** None
- **Sources:** [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-043](../prds/PRD-043-initial-category-data.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [ARCH-015](../ARCHITECTURE.md#arch-015), [ARCH-027](../ARCHITECTURE.md#arch-027), [DB-004](../DATABASE.md#db-004), [DB-012](../DATABASE.md#db-012), [DB-014](../DATABASE.md#db-014), DELIVERY-AND-OPERATIONS
- **Touches:** backend/src/database/seeds, backend/package.json, backend/test/seeds
- **Thread:** None
- **Issue:** [#116](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/116)

## What

Create idempotent seed commands that create the first active System Admin and the three initial bilingual categories, plus an opt-in local demo dataset for trial and performance testing.

**Out of scope:** Installing or running seeds in a fresh-machine runbook ([TASK-024](TASK-024-local-trial-delivery-runbook.md)) and backup or restore of seeded data ([TASK-022](TASK-022-backup-restore-and-log-operations.md)).

## Why

[DB-004](../DATABASE.md#db-004) and [DB-012](../DATABASE.md#db-012) require an idempotent first administrator from deployment-provided credentials and three initial manageable bilingual categories, matching [PRD-043](../prds/PRD-043-initial-category-data.md). [DB-014](../DATABASE.md#db-014) and [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md) define an opt-in demo dataset of 50 accounts, 10 categories, and 10,000 non-deleted assets used for performance evidence, and [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md) keeps trial seeding local with no automatic production execution.

## How

1. Add `seed:setup` and `seed:demo` scripts under `backend/src/database/seeds/` using the TypeORM data source and validated environment; require setup variables `BOOTSTRAP_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_FULL_NAME`, and `BOOTSTRAP_ADMIN_PASSWORD`, and make `seed:demo` refuse to run when `NODE_ENV=production`.
2. Implement `seed:setup`: validate bootstrap credentials with [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) rules, hash the password with Argon2id, create the active System Admin only when no account matches `lower(username)`, and create categories `أعمدة الإنارة`/`Light poles`, `الأشجار`/`Trees`, and `اللوحات الإرشادية`/`Guide signs` only when their unique Arabic or English names are absent; repeat runs insert nothing and exit 0 without printing secrets.
3. Implement `seed:demo` for a dedicated local database: create 50 accounts across both roles and active/inactive statuses with hashed test-only passwords, 10 bilingual categories, and 10,000 non-deleted assets spread across all categories and the three statuses with valid KSA coordinates and registration dates spanning multiple months; generate the approved reference subset (500) of optional small JPG/PNG photos into the uploads directory and 100 soft-deleted asset rows per `TEST-CONDITIONS.md` (removed 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)).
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

None

## Open questions

None

## Planning decisions

**Q1:** Should TASK-010 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-17
- **Finished:** 2026-12-17
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/database/seeds/seed-shared.ts | Created | Shared seed-only Argon2id hashing from validated configuration ([TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md)), `SeedValidationError` with variable/code details only, and stderr sanitization for secrets/hashes/connection URLs (How 2, 3, 4). |
| backend/src/database/seeds/setup.ts | Created | `seed:setup` entry point: validates `BOOTSTRAP_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_FULL_NAME`, and `BOOTSTRAP_ADMIN_PASSWORD` with [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) rules before connecting, creates the active System Admin only when no `lower(username)` match exists, creates the three initial bilingual categories only when Arabic/English names are absent, and prints a deterministic non-secret summary (How 1, 2, 4). |
| backend/src/database/seeds/demo.ts | Created | `seed:demo` entry point: refuses `NODE_ENV=production` before connecting/inserting, validates the seed-only `DEMO_PASSWORD` with [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) password rules, requires a freshly migrated empty database with a documented reset procedure, inserts all demo data in one transaction, writes photos under `UPLOADS_DIR`, rolls back/cleans files on failure, and prints deterministic counts/parameters without secrets (How 1, 3, 4). |
| backend/src/database/seeds/demo-data.ts | Created | Deterministic demo definitions: 50 accounts (10 System Admins/40 Viewers, 40 active/10 inactive), 10 bilingual categories with descriptions (three initial plus seven test), 10,000 non-deleted assets across all categories/statuses with a 1,000-asset dense Riyadh cluster and dates across 2026-01-01..2026-11-30, 500-photo selector (250 PNG/250 JPG), 100 soft-deleted rows, and shared KSA boundary checks on every generated coordinate (How 3; [DB-014](../DATABASE.md#db-014), TEST-CONDITIONS). |
| backend/src/database/seeds/placeholder-photo.ts | Created | Generates small valid placeholder PNG and JPEG bytes (`solidColorPng`, `demoPlaceholderJpeg`) for the 500-photo demo subset (How 3). |
| backend/src/database/seeds/README.md | Created | Documents both seed commands, required variables, deterministic dataset counts/parameters, production refusal, test-only `DEMO_PASSWORD` handling, and the demo reset procedure (drop/recreate dedicated DB, `yarn migration:run`, `yarn seed:demo`) (How 1, 4). |
| backend/package.json | Modified | Added `seed:setup`, `seed:demo`, and `test:seeds` scripts; removed the stale v1 `seed` script that pointed to a missing `seed.ts` (How 1, 5). |
| backend/eslint.config.mjs | Modified | Out-of-Touches narrow database→common boundary policy so seeds reuse shared [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) validation, KSA boundary, and photo validation helpers while still forbidding services (user choice, option A) (How 2, 3). |
| backend/test/seeds/jest-e2e.json | Created | Jest configuration for the database integration seed suite (How 5). |
| backend/test/seeds/env.setup.ts | Created | Temp uploads/log paths and non-secret test defaults for the seed suite (How 5). |
| backend/test/seeds/helpers/seed-test-database.ts | Created | Drops the v2 schema objects on the disposable `TEST_DATABASE_URL` database and applies migrations via the real `yarn migration:run` CLI so every suite run starts fresh (How 5). |
| backend/test/seeds/bootstrap-and-demo-seeds.e2e-spec.ts | Created | 15 real PostgreSQL/PostGIS integration tests covering fresh setup, idempotent repeat setup, invalid/missing bootstrap validation, production refusal, demo password validation, non-empty DB refusal, exact demo counts/subsets/photos/soft-deleted rows/KSA coordinates/dates, Argon2id verification, and absence of passwords/hashes in command output (How 5; AC1-AC7). |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a freshly migrated database and valid bootstrap variables, When `seed:setup` runs, Then exactly one active System Admin and the three named bilingual categories exist. | `backend/test/seeds/bootstrap-and-demo-seeds.e2e-spec.ts > seed:setup > creates exactly one active System Admin with an Argon2id hash and the three initial bilingual categories` | Pass |
| 2 | Given the setup seed already ran, When it runs again, Then no account or category is duplicated, the command exits 0, and no password or hash is printed. | `bootstrap-and-demo-seeds.e2e-spec.ts > seed:setup > inserts nothing on a second run, matches usernames case-insensitively, exits 0, and prints no secrets` (run with an uppercase username variant and a different password; DB snapshots equal, summary `adminSkipped: true`, `categoriesCreated: 0`, neither password/hash in output) | Pass |
| 3 | Given invalid bootstrap username or password variables, When `seed:setup` runs, Then it exits non-zero with a validation error and creates nothing. | `bootstrap-and-demo-seeds.e2e-spec.ts > seed:setup > exits non-zero with a validation error for an invalid username and creates nothing`, `... for an invalid password and creates nothing`, `requires all bootstrap variables before connecting or inserting` (empty DB asserted after each; invalid values not echoed) | Pass |
| 4 | Given `NODE_ENV=production`, When `seed:demo` is invoked, Then it refuses with a non-zero exit code and inserts nothing. | `bootstrap-and-demo-seeds.e2e-spec.ts > seed:demo safety guards > refuses to run when NODE_ENV=production and inserts nothing`; also `validates DEMO_PASSWORD with the shared password rules and inserts nothing` | Pass |
| 5 | Given a local non-production database, When `seed:demo` runs, Then 50 accounts, 10 categories, and 10,000 non-deleted assets exist across all categories and statuses, with the documented photo and soft-deleted subsets and valid KSA coordinates. | `bootstrap-and-demo-seeds.e2e-spec.ts > seed:demo > prints deterministic counts and Argon2id parameters without secrets`, `creates 50 accounts across both roles and statuses with Argon2id-hashed test-only passwords`, `creates 10 bilingual categories including the three initial ones`, `creates 10,000 non-deleted assets across all categories and statuses plus 100 soft-deleted rows`, `stores valid KSA coordinates with a 1,000-asset dense Riyadh cluster and registration dates across 11 months`, `stores 500 deterministic small valid PNG/JPG photos under UPLOADS_DIR and none for other assets`, `refuses a second demo run with the documented reset procedure and duplicates nothing`; guards also cover refusal after setup data on a non-empty DB | Pass |
| 6 | Given the seeded administrator, When verifying the stored hash with Argon2id, Then the bootstrap password matches and the database stores only the hash. | `bootstrap-and-demo-seeds.e2e-spec.ts > seed:setup > creates exactly one active System Admin...` asserts the stored value starts `$argon2id$`, includes `m=19456,t=2,p=1`, `argon2.verify` returns true for the bootstrap password and false for a wrong password, and no stored column contains the plaintext password; demo test verifies all 50 Argon2id hashes too | Pass |
| 7 | Given the seed codebase, When type-check, lint, and integration tests run, Then all pass. | Backend `yarn typecheck` -> passed; `yarn lint` -> passed; `yarn format:check` -> passed; `yarn build` -> passed; `yarn test:seeds` (with explicit `TEST_DATABASE_URL` on local PostgreSQL/PostGIS `geowathiq_test`) -> 1 suite / 15 tests passed; targeted `eslint` and Prettier checks on `backend/src/database/seeds/**` and `backend/test/seeds/**` -> passed | Pass |

Commands run: backend `yarn typecheck` -> passed; `yarn lint` -> passed (exit 0); `yarn format:check` -> passed; `yarn build` -> passed; `yarn test:seeds` against local `geowathiq_test` -> 1 suite / 15 tests passed (~39s); targeted `eslint "src/database/seeds/**/*.ts" "test/seeds/**/*.ts"` and `prettier --check` on seed/test files -> passed. Quality matrix ([TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md)): changed scope is the database seed commands, seed package scripts, and seed integration tests; row is **Database integration** (Jest against local PostgreSQL + PostGIS + `pg_trgm`), executed the affected seed integration suite plus typecheck, lint, format, and build. Cross-browser E2E, accessibility, and performance suites remain at checkpoints (not required for this task).

### Deviations
- **Out-of-Touches lint boundary edit (Q1, option A).** `backend/eslint.config.mjs` was edited to allow `database` files to import `common` helpers; TASK-010 How 2/3 requires the shared [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) validation rules, KSA boundary check, and photo validator. The policy still forbids database→service imports. User choice recorded in this session on 2026-12-17 (option A: allow database→common).
- **Seed-only `DEMO_PASSWORD` environment variable.** Per the user's choice (option A: seed-only `DEMO_PASSWORD` env), the 50 test-only demo accounts share one password read from `DEMO_PASSWORD`, validated with [TASK-008](TASK-008-shared-validation-limits-and-error-contract.md) password rules, hashed per account with Argon2id, and never printed. The variable is documented in `backend/src/database/seeds/README.md`; the approved env table/templates (`.env.example`, DELIVERY-AND-OPERATIONS) are outside Touches and recorded as a follow-up.
- **Fresh-database-only demo seed with documented reset procedure.** Per the user's choice (option A: fresh DB only + reset), `seed:demo` refuses non-zero without inserting when any users/categories/assets already exist, including after `seed:setup`, and prints the reset procedure (drop/recreate dedicated database, `yarn migration:run`, `yarn seed:demo`). The procedure is documented in `backend/src/database/seeds/README.md`.
- **Argon2id hashing lives in the seed layer, not `PasswordHasher`.** `PasswordHasher` is an `auth` service and architecture boundaries forbid `database`→service imports; `seed-shared.ts` calls `argon2` directly with the same validated configuration parameters ([TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md)).
- **Stale v1 `seed` script removed.** `backend/package.json` had a v1 `"seed"` script pointing to a missing `backend/src/database/seeds/seed.ts`; it was replaced with the TASK-010 `seed:setup` and `seed:demo` scripts (plus `test:seeds`).

### Follow-ups
- Update `backend/.env.example`, DELIVERY-AND-OPERATIONS environment documentation, and the [TASK-024](TASK-024-local-trial-delivery-runbook.md) local trial runbook to replace stale v1 `SEED_ADMIN_*` variables with `BOOTSTRAP_ADMIN_*` and document the seed-only `DEMO_PASSWORD` variable, the fresh-database demo reset procedure, and the removed v1 `seed` script. Out of scope for TASK-010 and not edited to avoid changing approved specs without a new decision.
- Verify in [TASK-015](TASK-015-asset-search-filter-sort-pagination-backend.md) that demo asset `name_search` values (currently seeded as the display name) are normalized consistently with the search implementation when search normalization lands.
