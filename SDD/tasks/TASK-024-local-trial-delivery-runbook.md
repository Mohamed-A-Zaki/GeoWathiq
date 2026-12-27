# TASK-024: Create the clean-machine local trial runbook, placeholder environment templates, and verification checklist

- **Status:** Done
- **Date:** 2026-12-17
- **Feature:** None (project-wide)
- **Kind:** Build
- **Depends on:** [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-022](TASK-022-backup-restore-and-log-operations.md), [TASK-023](TASK-023-test-harness-and-measurement.md)
- **Blocked by:** None; all listed dependencies are `Done` and the execution gate is met.
- **Sources:** [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-043](../prds/PRD-043-initial-category-data.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-038](../ARCHITECTURE.md#arch-038), [DB-012](../DATABASE.md#db-012), [DB-014](../DATABASE.md#db-014), DELIVERY-AND-OPERATIONS, TEST-CONDITIONS
- **Touches:** docs/operations/local-trial-runbook.md, docs/operations/trial-verification.md, backend/.env.example, frontend/.env.example
- **Thread:** None
- **Issue:** [#130](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/130)

## What

Produce a verified clean-machine runbook with placeholder environment templates and an end-to-end verification checklist for running, seeding, demonstrating, testing, backing up, and stopping the local trial without any paid or production service.

**Out of scope:** Implementing application configuration, migrations, seeds, scripts, or tests (earlier tasks), cloud/domain/paid hosting, and production deployment or hardening.

## Why

[PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md) and [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md) deliver the first release as a runnable local trial with no paid or production commitment; [PRD-043](../prds/PRD-043-initial-category-data.md) and [DB-012](../DATABASE.md#db-012)/[DB-014](../DATABASE.md#db-014) define setup and opt-in demo seeding; [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), and [PRD-046](../prds/PRD-046-security-requirements-baseline.md) require documented verification of performance, browsers, logging, and security behavior.

## How

1. Create `backend/.env.example` and `frontend/.env.example` with placeholder-only values for every required and optional variable in PROJECT-TECHNICAL-SPEC and DELIVERY-AND-OPERATIONS (`DATABASE_URL`, `JWT_SECRET` with generation instructions, session settings, `COOKIE_SECURE`, `ALLOWED_ORIGINS`, `UPLOADS_DIR`, `LOG_DIR`, `LOG_LEVEL`, `LOG_RETENTION_DAYS`, bootstrap setup variables, `VITE_API_BASE_URL`, `VITE_TILE_URL`, `VITE_TILE_ATTRIBUTION`), clearly marking secrets and noting real env files are git-ignored.
2. Write `docs/operations/local-trial-runbook.md` as ordered clean-machine steps: prerequisites (Node/package manager versions from lockfiles, local PostgreSQL with PostGIS and pg_trgm, PostgreSQL client tools, browser, optional Playwright browsers), install dependencies, create local database and directories, copy env templates, generate secrets locally, run migrations, run `seed:setup`, optionally run local-only `seed:demo`, build/start API and frontend, verify `/api/v1/health` and sign in, and stop/reset steps.
3. Document the setup account and three initial bilingual categories without committing a real password; explain the one-time bootstrap variables, how to re-run setup seed idempotently, how the demo seed refuses production, and how to run the [TASK-023](TASK-023-test-harness-and-measurement.md) test/performance harness and [TASK-022](TASK-022-backup-restore-and-log-operations.md) backup/restore/log operations with links to their docs.
4. Write `docs/operations/trial-verification.md` as a checklist mapping each major requirement to an observable check: both roles sign-in and navigation, Viewer read-only and admin-route not-authorized, account create/edit/reset/enable-disable, category bilingual create/edit/delete-blocked-in-use, asset create/edit/photo/soft-delete/nearby warning, list search/filter/sort/pagination, map filters/markers/details, dashboard total/category/status zero counts, language switch RTL/LTR, 401/403/CSRF checks, logs without secrets, backup/restore drill, and measured performance/accessibility/browser evidence references.
5. Include a verification record section with fields for date, operator, machine/OS, Node/PostgreSQL/browser versions, commit, dataset, evidence paths, and result (pass/fail/blocked); fill it from an actual local dry run of the runbook and reference [TASK-023](TASK-023-test-harness-and-measurement.md) evidence; record any environment-specific deviation or unresolved issue rather than claiming success without a run.
6. State explicitly that this is a local trial: no paid service, domain, cloud hosting, email, SSO, or production environment is created; list known limitations and future production gaps (HTTPS/secure cookies, managed database/backups, private KSA-hosted tile endpoint, centralized logging/monitoring, secret manager, security/privacy review, and excluded product features: no self-registration, no recovery, no business audit, no import/export, no soft-delete restore or purge).

## Acceptance criteria

- **Given** a clean machine meeting the prerequisites, **When** an operator follows the runbook from the top, **Then** dependencies install, the database migrates, `seed:setup` creates one active System Admin and the three bilingual categories, both apps start, health returns 200, and the operator can sign in using the bootstrap credentials supplied only through environment variables.
- **Given** `backend/.env.example` and `frontend/.env.example`, **When** inspected, **Then** they contain placeholders only, use the exact documented variable names, mark which are secrets, and include no working password, JWT secret, or database credential.
- **Given** the verification checklist, **When** executed with a System Admin and a Viewer, **Then** every listed role flow, bilingual/RTL check, error/security check, backup/restore reference, and performance/accessibility/browser evidence link has an expected result and a recorded observed result or explicit blocked status.
- **Given** the opt-in demo seed and test harness instructions, **When** read, **Then** they clearly label the data and credentials as local/test-only, state that demo seeding refuses `NODE_ENV=production`, and link to the [TASK-022](TASK-022-backup-restore-and-log-operations.md) operations guide and [TASK-023](TASK-023-test-harness-and-measurement.md) evidence commands.
- **Given** the runbook documentation, **When** reviewed for scope, **Then** it explicitly states the local-trial-only boundary, lists production gaps, and lists excluded features without claiming any production or paid service commitment.
- **Given** the verification record, **When** completed from the actual dry run, **Then** it records date, operator, environment, commit, and evidence references with no secrets, cookies, tokens, or passwords anywhere in the docs or examples.

## Blockers

None. All listed dependencies are `Done` and the execution gate is met (see [tasks/README.md section 6](README.md#6-execution-gate)).

## Open questions

None

## Planning decisions

**Q1:** Should TASK-024 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | ✅ |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A chosen ([owner answer](../open-questions/ANSWERS-2026-12-17-tasks.md), 2026-12-17).

## Spec changes

None

## Implementation record

- **Started:** 2026-12-19
- **Finished:** 2026-12-19
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| [backend/.env.example](../../backend/.env.example) | Modified | Placeholder-only template for every validated backend variable, secrets marked with generation commands, commented seed/operations variables, git-ignore note (How step 1) |
| [frontend/.env.example](../../frontend/.env.example) | Created | Placeholder-only template for `VITE_API_BASE_URL`, `VITE_TILE_URL`, `VITE_TILE_ATTRIBUTION` with public build-time warning (How step 1) |
| [docs/operations/local-trial-runbook.md](../../docs/operations/local-trial-runbook.md) | Created | Ordered clean-machine runbook: prerequisites, install, env, database/directories, migrations, setup seed, opt-in demo seed, build/start, verification, stop/reset, tests/backup links, troubleshooting, local-trial boundary, production gaps, excluded features (How steps 2, 3, 6) |
| [docs/operations/trial-verification.md](../../docs/operations/trial-verification.md) | Created | Verification checklist (A-P) with expected and observed results, verification record, recorded deviations, open issues, evidence links, and appendices A/B (How steps 4, 5) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given a clean machine meeting the prerequisites, When an operator follows the runbook from the top, Then dependencies install, the database migrates, `seed:setup` creates one active System Admin and the three bilingual categories, both apps start, health returns 200, and the operator can sign in using the bootstrap credentials supplied only through environment variables | Dry run on Windows 11 / Node v26.15.0 / PostgreSQL 19.0: migrations applied in 20.36 s and re-run reported none pending; `seed:setup` first run `adminCreated:true` + 3 categories, second run idempotent; production builds exit 0; API `:3000` and static trial server `:5173` started; `/api/v1/health` returned 200 `{"status":"ok","database":"up"}` directly and through the proxy; admin sign-in 200 with bootstrap-only credentials; dependencies were already installed with committed lockfiles (from-scratch install not re-executed); `CREATE ROLE`/`CREATE DATABASE` was Blocked on this machine (no `CREATEDB`, superuser password unavailable) and a disposable `geowathiq_test` database was used instead - recorded as deviation 1 in the verification record | Pass (with recorded deviation) |
| 2 | Given `backend/.env.example` and `frontend/.env.example`, When inspected, Then they contain placeholders only, use the exact documented variable names, mark which are secrets, and include no working password, JWT secret, or database credential | Templates reviewed against the validated backend env schema, seed/ops scripts, and frontend `VITE_*` usage; secrets marked `SECRET` with local generation commands; grep/secret scan of the templates and docs found no real credential, password, cookie, or token | Pass |
| 3 | Given the verification checklist, When executed with a System Admin and a Viewer, Then every listed role flow, bilingual/RTL check, error/security check, backup/restore reference, and performance/accessibility/browser evidence link has an expected result and a recorded observed result or explicit blocked status | Checklist sections A-P each carry Expected, Observed, and Result; role/security/logging checks executed via API/browser script (36/36 checks passed), full Playwright Chromium suite on the production trial stack 17/17 passed (1.7 m), backup created and restore drill completed with matching counts and 500 files, restore refusals verified, security/log scans clean; blocked DB creation row and the demo-photo defect rows recorded honestly as `Blocked`/`Fail` | Pass |
| 4 | Given the opt-in demo seed and test harness instructions, When read, Then they clearly label the data and credentials as local/test-only, state that demo seeding refuses `NODE_ENV=production`, and link to the [TASK-022](TASK-022-backup-restore-and-log-operations.md) operations guide and [TASK-023](TASK-023-test-harness-and-measurement.md) evidence commands | Runbook section 8 labels demo data/test-only, documents the `NODE_ENV=production` refusal and fresh-empty-database requirement (both verified: exit 1), and links to [backup-restore-and-logs.md](../../docs/operations/backup-restore-and-logs.md) and `e2e/README.md` / `docs/testing/evidence/2026-12-19/README.md` (removed 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)) | Pass |
| 5 | Given the runbook documentation, When reviewed for scope, Then it explicitly states the local-trial-only boundary, lists production gaps, and lists excluded features without claiming any production or paid service commitment | Runbook section 14 states the boundary, production gaps (HTTPS/secure cookies, secret manager, managed/scheduled backups, KSA tile endpoint, centralized logging, hardening, security/privacy review), and excluded features (self-registration, recovery, business audit, import/export, soft-delete restore/purge) | Pass |
| 6 | Given the verification record, When completed from the actual dry run, Then it records date, operator, environment, commit, and evidence references with no secrets, cookies, tokens, or passwords anywhere in the docs or examples | Verification record has date 2026-12-19, operator, OS, Node/Yarn, PostgreSQL/PostGIS/pg_trgm, browser versions, commit `3da227cf3750fbe83e665197d248264b55001f75`, dataset appendices, evidence links, and result; secret scan of the four deliverables and the [TASK-022](TASK-022-backup-restore-and-log-operations.md) guide found 0 leaks; temporary env file and credentials deleted | Pass |

Commands run: production builds (`yarn --cwd backend build`, `yarn --cwd frontend build` with trial `VITE_*` values) exit 0; migrations + `seed:setup` (twice) + `seed:demo` refusal checks; production stack (`start:prod`, `node e2e/serve-dist.mjs`) with health checks; browser/API phase-A script 36/36 PASS; demo seed on reset `geowathiq_test`; Chromium Playwright suite 17/17 passed; backup + restore drill + restore refusals; secret scan 0 leaks; `sdd_check.py linkify` / `check` 0 errors.

### Deviations
- `CREATE ROLE`/`CREATE DATABASE` as administrator could not be executed (the local role lacks `CREATEDB` and the superuser password was unavailable); the dry run used the existing disposable `geowathiq_test` database and reset it between phases. Recorded as deviation 1-3 in [trial-verification.md](../../docs/operations/trial-verification.md).
- A separate throwaway env file outside the repository was used instead of the stale local `backend/.env`, then deleted (deviation 2).
- One first demo-seed attempt failed with `DEMO_PASSWORD: PASSWORD_REQUIRED` due to an operator command error; the re-run succeeded (deviation 4).
- The first automated suite attempt ran against the setup-only database and failed for missing demo accounts; after demo seeding the recorded Chromium run passed 17/17 (deviation 5).
- The backup was taken after the automated suite, so its manifest reflects the suite's added rows (52 users / 15 categories / 10,109 assets) rather than the clean demo baseline; the restore matched the manifest exactly (deviation 6).
- **Open defect found, not fixed here:** demo-seeded photos are stored under nested `assets/<asset-id>/<uuid>.<ext>` keys that the flat `/api/v1/photos/:key` route and storage adapter do not serve, so demo photo URLs return 404; uploaded photos work (200 with session, 401 anonymous). Recorded as open issue 1 with rows G7 and N7 marked `Fail`.

### Follow-ups
- Route the demo-seed photo-path defect to a Fix task through `task-planner` (align the demo seed photo layout with the storage contract, or extend storage to serve the documented nested layout), then re-verify rows G7 and N7.
