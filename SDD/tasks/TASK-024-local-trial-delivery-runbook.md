# TASK-024: Create the clean-machine local trial runbook, placeholder environment templates, and verification checklist

- **Status:** Not approved
- **Date:** 2026-12-16
- **Feature:** None (project-wide)
- **Kind:** Build
- **Depends on:** [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-022](TASK-022-backup-restore-and-log-operations.md), [TASK-023](TASK-023-test-harness-and-measurement.md)
- **Blocked by:** Q1 task-planning approval not recorded; dependencies not Done: [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-022](TASK-022-backup-restore-and-log-operations.md), [TASK-023](TASK-023-test-harness-and-measurement.md) (see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md))
- **Sources:** [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-040](../prds/PRD-040-performance-and-capacity-targets.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-043](../prds/PRD-043-initial-category-data.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-027](../ARCHITECTURE.md#arch-027), [ARCH-038](../ARCHITECTURE.md#arch-038), [DB-012](../DATABASE.md#db-012), [DB-014](../DATABASE.md#db-014), DELIVERY-AND-OPERATIONS, TEST-CONDITIONS
- **Touches:** docs/operations/local-trial-runbook.md, docs/operations/trial-verification.md, backend/.env.example, frontend/.env.example
- **Thread:** None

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

- Q1 task-planning approval not recorded: the 2026-12-16 [Engineering Planning & Technical Specifications approval](../open-questions/APPROVALS-2026-12-16.md) covers the technical design package; it does not approve this task's execution decision, so the task remains `Not approved`.
- Dependencies not Done: [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-022](TASK-022-backup-restore-and-log-operations.md), [TASK-023](TASK-023-test-harness-and-measurement.md) (currently `Not approved`); a task starts only after its dependencies are `Done`.

## Open questions

- Should TASK-024 be executed as planned in the approved Engineering Planning package? : recommended: proceed as planned with option A (see Planning decisions)

## Planning decisions

**Q1:** Should TASK-024 be executed as planned in the approved Engineering Planning package?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Proceed as planned using the approved Engineering Planning package, stack, and scope | ✅ | |
| B | Request changes to the plan before approval | | |
| C | Not decided yet | | ✅ |

**Outcome:** Not approved: Not decided yet; recommended option A.

## Spec changes

None
