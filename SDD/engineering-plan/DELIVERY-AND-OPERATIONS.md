# Delivery and Operations — Local Trial and Future Hosting Considerations

- **Status:** Approved — technical owner written approval recorded 2026-12-16
- **Date:** 2026-12-16
- **Baseline:** v2; v1 archived at tag `v1-baseline`
- **Inputs:** [PROJECT-TECHNICAL-SPEC.md](PROJECT-TECHNICAL-SPEC.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [TDR-013](../tdrs/TDR-013-typeorm-migrations.md), [PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md), [DATABASE.md](../DATABASE.md)
- **Implementing tasks:** [TASK-022-backup-restore-and-log-operations.md](../tasks/TASK-022-backup-restore-and-log-operations.md) (`Done`; Q1 approved 2026-12-17, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)), [TASK-024-local-trial-delivery-runbook.md](../tasks/TASK-024-local-trial-delivery-runbook.md) (`Blocked` until [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) is `Done`; Q1 approved 2026-12-17, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md))
- **Stage gate:** Approved with the Engineering Planning stage (technical owner, 2026-12-16; [approval record](../open-questions/APPROVALS-2026-12-16.md)); the [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md) backup/restore/log operations are implemented and `Done` (see [TASK-022 implementation record](../tasks/TASK-022-backup-restore-and-log-operations.md#implementation-record)), while the [TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md) local trial runbook remains `Blocked`. No paid service, domain, cloud commitment, or production environment is created by this plan.

## 1. Delivery scope and constraints

The first release is delivered as a **runnable local trial** that can be started, seeded, demonstrated, tested, backed up, restored, and stopped on a local machine using documented commands ([PRD-039](../prds/PRD-039-first-release-scope-and-exclusions.md), [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md)). It requires:

- A local PostgreSQL server with PostGIS and `pg_trgm` extensions enabled by the migrations.
- Node.js and the project package manager at versions pinned in the lockfile.
- A local writable uploads directory outside any static web root, and a log directory.
- A stable modern browser (Chrome, Edge, Firefox, Safari) reaching the local frontend/API URL.
- No external account, paid hosting, domain, email provider, identity provider, SMS, or geocoding service. Leaflet tiles come from the configured OSM-compatible `VITE_TILE_URL` (default OpenStreetMap public tile server for the trial, documented as a trial-only external tile dependency and replaceable by config for future KSA-hosted tiles).

Container definitions are optional per [TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md) and only if they simplify the local trial; they are not a delivery requirement and no registry/hosting commitment is made.

## 2. Runtime components and local defaults

| Component | Local runtime | Default port/URL | Notes |
|---|---|---|---|
| Backend API (NestJS) | Node.js process built from `backend/` | `http://localhost:3000`, API under `/api/v1` | Serves JSON API and, when serving the built trial bundle or behind the Vite dev proxy, can share the origin with the frontend |
| Frontend (React/Vite) | Vite dev server for development; `vite build` served for trial/performance runs | `http://localhost:5173` in dev or same origin as API via proxy/trial static host | `VITE_API_BASE_URL` defaults to `/api/v1`; no secrets in `VITE_` vars |
| Database | Local PostgreSQL with PostGIS + `pg_trgm` | Connection from `DATABASE_URL` (no default) | Migrations run through TypeORM CLI using the same URL |
| Uploads | Local filesystem directory outside web root | `UPLOADS_DIR` (default `./uploads`) | Private; photos served only through authenticated `/api/v1/photos/:key` |
| Logs | Structured JSON lines to stdout and/or log directory | `LOG_DIR` (default `./logs`) | Restricted file permissions; approved rotation and retention defaults |
| Map tiles | Browser requests to `VITE_TILE_URL` | OSM default or configured URL | Configurable for future KSA tile endpoint; not proxied through API |
| OpenAPI docs | Served by backend in non-production, enabled for trial | `/api/docs` | Does not expose secrets; disabled or restricted in production |

All values above are approved local defaults recorded in [PROJECT-TECHNICAL-SPEC.md §2](PROJECT-TECHNICAL-SPEC.md#2-runtime-configuration) and the [engineering plan README](README.md#approved-defaults-and-remaining-task-level-choices).

## 3. Environment configuration

Configuration is read through one validated module per app ([ARCH-027](../ARCHITECTURE.md#arch-027)). Backend startup fails fast with a readable error if a required value is missing or malformed. Secrets live only in a git-ignored local environment file or process environment; example files contain placeholders only.

| Variable | Required | Local value/behavior | Secret? |
|---|---|---|---|
| `NODE_ENV` | Yes (default `development`) | `development` locally; `production` disables demo seeding and debug behavior | No |
| `PORT` | No (default `3000`) | Local API port | No |
| `DATABASE_URL` | Yes | Local PostgreSQL/PostGIS connection URL for app and migrations | Contains credentials — treat as secret |
| `JWT_SECRET` | Yes | At least 32 random bytes, generated locally; no committed default | Yes |
| `SESSION_IDLE_MINUTES` | No (default 30) | Idle expiry (approved default 30) | No |
| `SESSION_ABSOLUTE_HOURS` | No (default 8) | Absolute session lifetime (approved default 8 h) | No |
| `SESSION_TOUCH_INTERVAL_SECONDS` | No (default 300) | Minimum interval between sliding refreshes | No |
| `COOKIE_SECURE` | No (default `false` for local HTTP) | Set `true` when served over HTTPS | No |
| `ALLOWED_ORIGINS` | Yes | `http://localhost:5173` (and/or the local trial origin) | No |
| `UPLOADS_DIR` | Yes | Private local path outside any static root | No |
| `LOG_DIR` | No (default `./logs`) | Local log output directory | No |
| `LOG_LEVEL` | No (default `info`) | `error`/`warn`/`info`/`debug` | No |
| `LOG_RETENTION_DAYS` | No (default 90) | Technical/security log retention (approved default) | No |
| `BOOTSTRAP_ADMIN_USERNAME` | Yes for setup seed only | First System Admin username meeting the approved limits | No |
| `BOOTSTRAP_ADMIN_FULL_NAME` | Yes for setup seed only | First System Admin full name | No |
| `BOOTSTRAP_ADMIN_PASSWORD` | Yes for setup seed only | Initial password; never logged, echoed, or committed | Yes |
| `VITE_API_BASE_URL` | No (default `/api/v1`) | API base URL/path | No |
| `VITE_TILE_URL` | Yes | OSM-compatible tile template, e.g. `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | No |
| `VITE_TILE_ATTRIBUTION` | No | Tile attribution text required by the tile provider | No |

## 4. Setup procedure (planned runbook)

These are the steps the delivery runbook task ([TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md)) will verify on a clean local machine after approval; they are not executed now.

1. **Prerequisites:** install pinned Node.js, package manager, and PostgreSQL with PostGIS extension availability; confirm `psql`/database access and write access to the chosen uploads/log directories.
2. **Install dependencies:** install backend and frontend dependencies from the committed lockfiles.
3. **Configure environment:** copy example files, generate a random `JWT_SECRET`, set `DATABASE_URL`, `ALLOWED_ORIGINS`, `UPLOADS_DIR`, `LOG_DIR`, and bootstrap admin variables for the one-time setup seed. Create the uploads and log directories with operator-only permissions.
4. **Create database:** create an empty local database owned by the app user; the migration command enables `postgis` and `pg_trgm` (requires extension privileges) and creates the schema/constraints/indexes ([DATABASE.md](../DATABASE.md)).
5. **Run migrations:** execute the versioned TypeORM migrations; verify schema version and that migrations are idempotent on a second run.
6. **Run setup/bootstrap seed:** idempotently create the first active System Admin from environment credentials (hashed with Argon2id), seed the three initial manageable categories (`أعمدة الإنارة` / `Light poles`, `الأشجار` / `Trees`, `اللوحات الإرشادية` / `Guide signs`), and insert nothing when re-run if those records exist ([DB-004](../DATABASE.md#db-004), [DB-012](../DATABASE.md#db-012), [PRD-043](../prds/PRD-043-initial-category-data.md)). Remove bootstrap credential environment variables from the running app environment after setup; keep only what the app runtime needs.
7. **Optional demo/performance seed:** run the opt-in seed only when needed to produce the documented 50 accounts / 10 categories / 10,000 non-deleted assets (+ reference soft-deleted/photo subset) for demos, performance tests, and trial checks ([DB-014](../DATABASE.md#db-014)). Refuse to run automatically when `NODE_ENV=production`; use a dedicated local database.
8. **Build and start:** build the frontend for the trial and start the backend (and serve the built frontend or run the Vite dev server). Confirm `GET /api/v1/health` reports liveness/database connectivity without secrets.
9. **Smoke verification:** open the trial URL, sign in as the seeded admin, switch language, confirm dashboard (categories with zero counts, all three statuses), create a Viewer account, sign in as Viewer to verify read-only behavior and not-authorized admin route, create/edit/soft-delete an asset with a photo and location, view the map, reset the Viewer password separately, and inspect logs for no secrets.
10. **Stop/restart:** stop processes cleanly and verify restart works using the existing database and uploads directory without re-running bootstrap credentials.

## 5. Backup and restore

The local trial requires a documented, tested backup/restore procedure covering **both** PostgreSQL/PostGIS data and the uploads directory, because database rows and photo files must stay consistent ([DB-013](../DATABASE.md#db-013), [DB-015](../DATABASE.md#db-015), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md)). Backups are local operator actions; no automated scheduling or cloud storage is part of the trial. Script placement is recorded in the [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md) plan (`backend/scripts/ops/` with runbook `docs/operations/backup-restore-and-logs.md`).

- **Backup:**
  1. Quiesce or pause API writes (stop API process or put trial in maintenance) so the database dump and uploads snapshot are consistent; state the chosen method in the runbook.
  2. Dump the database with `pg_dump` in a restorable format (custom or plain SQL with clear restore command), recording database name, time, and tool versions.
  3. Copy the entire uploads directory preserving filenames/structure (or archive it), recording which dump it pairs with. Note that soft-deleted assets remain in the database and their photos remain in uploads; both are backed up.
  4. Store backup files outside the running uploads directory with restricted access and a date/version label; record backup location, size, and checksum where practical.
- **Restore drill:**
  1. Create/clear a target local database, restore the dump, and verify migration/schema state, row counts, and PostGIS/trigram functions.
  2. Restore the paired uploads archive to a private uploads directory; confirm permissions are not publicly served.
  3. Start the app configured for the restored database/uploads and verify: seeded admin sign-in, categories/assets list, a photo loads through authenticated `/api/v1/photos/:key` and fails anonymously, dashboard counts match pre-backup state, soft-deleted assets remain excluded but still block category deletion.
  4. Record the drill date, operator, backup artifacts used, results, and any data discrepancy. A restore drill is required for the delivery runbook task completion.
- **Retention note:** soft-deleted asset rows and photos are retained indefinitely with no auto-purge or restore-from-soft-delete feature ([PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md)); backups inherit that retention until the operator replaces/removes old backup artifacts per local policy. The app never restores soft-deleted assets automatically.

## 6. Technical and security logging operations

Logging follows [PRD-044](../prds/PRD-044-business-audit-and-technical-logging.md) and PROJECT-TECHNICAL-SPEC §5; it is technical/security logging, **not** a user-facing business audit trail.

- **Output:** structured JSON lines including timestamp (UTC), level, request id, method, route template, status code, duration ms, actor id/role when authenticated, and error code; no request body dumps for sensitive routes.
- **Never logged:** passwords, password hashes, cookies, JWT/session tokens, `JWT_SECRET`, CSRF secrets, full multipart payloads, or uploaded file contents.
- **Rotation/retention (approved defaults):** daily rotation with size cap (10 MB per file, keep 30 files) and retention window `LOG_RETENTION_DAYS=90`; document actual configuration and cleanup procedure in the operations runbook.
- **Access:** log directory readable only by the operator/service account; not under a web-served directory; backups of logs follow the same access rules if retained.
- **Incident review:** operator can search structured logs by request id, actor id, status, or error code; log failures (disk full/unwritable directory) surface as an operational alert in backend error output without crashing requests if avoidable, or fail startup if logging is configured as required.

## 7. Future hosting considerations (not part of trial)

The architecture keeps a path open for future deployment on KSA government servers or other approved hosting inside Saudi Arabia without rework of domain logic ([TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md)):

- Environment-driven configuration already separates database URL, JWT secret, cookie flags, uploads directory, tile URL, and log settings.
- `StorageService` abstraction allows replacing local disk with KSA-hosted object storage without schema changes.
- Leaflet tile URL is configurable, so a KSA-hosted tile endpoint can replace public OSM tiles.
- Stateless JWT cookie auth keeps the API horizontally scalable without a session table (with the caveat that per-instance sign-in throttling would need a shared store if multi-instance).
- **Documented production gaps to address before real hosting:** HTTPS/TLS termination and certificate management, `COOKIE_SECURE=true`, secret manager/custody instead of local `.env`, scheduled and off-site backups with tested restores, production logging/monitoring and retention, malware scanning/photo content security if required, database hardening/least-privilege roles, rate-limiting at edge/shared store, dependency/image vulnerability scanning, privacy/data-residency review, and operational ownership/runbooks. None of these are claimed as delivered by the local trial.

## 8. Verification and completion criteria for delivery tasks

- Fresh local machine following the runbook can install, migrate, seed, start, use, stop, and restart the trial without paid services or manual database edits.
- Setup seed is idempotent and creates one active System Admin + the three manageable categories; optional demo seed produces the documented counts and never runs automatically in production mode.
- Backup/restore drill reproduces database rows and photo files; photo authentication and soft-delete retention behavior are verified after restore.
- Log samples contain required structured fields and no secret values; rotation/retention procedure is documented.
- Runbook lists approved defaults and production gaps honestly; no claim of production readiness or hosting commitment.

## 9. Open items

- This delivery and operations plan is Approved with the Engineering Planning stage (technical owner, 2026-12-16; [approval record](../open-questions/APPROVALS-2026-12-16.md)); [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md) is implemented and `Done`, while [TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md) remains `Blocked` until [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) is `Done`.
- Approved defaults: ports/paths, 30-min idle / 8-hour absolute session durations, log retention/rotation values, and demo seed photo/soft-delete reference subset counts. Task-level details: backup script/runbook placement is recorded in the [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md) plan (`backend/scripts/ops/`, `docs/operations/backup-restore-and-logs.md`), and container definitions remain optional and are not required by the local non-container baseline. All 27 original tasks' Q1 planning decisions were answered in writing on 2026-12-17 (option A, [answers](../open-questions/ANSWERS-2026-12-17-tasks.md)); [TASK-028](../tasks/TASK-028-vite-dev-api-proxy.md) was answered on 2026-12-18; [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md) is `Done`, [TASK-029](../tasks/TASK-029-design-tokens-and-shared-primitives-visual-parity.md) and [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md) are `Ready` after their Q1 answers (the 2026-12-18 parity answer in [owner answer](../open-questions/ANSWERS-2026-12-18-parity-tasks-and-stage.md)), [TASK-024](../tasks/TASK-024-local-trial-delivery-runbook.md) is `Blocked` pending [TASK-023](../tasks/TASK-023-test-harness-and-measurement.md), 26 of 35 tasks are `Done` with 7 `Blocked`, and all four features are `Building`.
- Local non-container execution remains the baseline.
