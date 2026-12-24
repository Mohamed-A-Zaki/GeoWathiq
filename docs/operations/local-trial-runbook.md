# Local Trial Runbook (Clean Machine)

This runbook takes a clean machine to a running, seeded, and verified GeoWathiq
local trial with no paid service, domain, cloud hosting, email, identity
provider, or production environment. It implements
[TASK-024](../../SDD/tasks/TASK-024-local-trial-delivery-runbook.md) under
[PRD-039](../../SDD/prds/PRD-039-first-release-scope-and-exclusions.md),
[TDR-017](../../SDD/tdrs/TDR-017-local-only-deferred-hosting.md), and the
procedure in
[DELIVERY-AND-OPERATIONS](../../SDD/engineering-plan/DELIVERY-AND-OPERATIONS.md).
The matching verification checklist is
[trial-verification.md](trial-verification.md).

Everything here is **local trial only**. Section 14 lists the production gaps
and excluded features; nothing in this document claims production readiness.

## 1. What the local trial is

| Item | Local trial value |
|---|---|
| Frontend | `http://localhost:5173` (Vite dev server or the built bundle served by `e2e/serve-dist.mjs`) |
| API | `http://localhost:3000/api/v1` (OpenAPI docs at `/api/docs` in non-production) |
| Database | Local PostgreSQL with PostGIS and `pg_trgm`, reached only through `DATABASE_URL` |
| Uploads | Private local directory outside any static web root (`UPLOADS_DIR`, default `./uploads`) |
| Logs | Structured JSON lines in `LOG_DIR` (default `./logs`), 10 MB per file, 30 files retained, `LOG_RETENTION_DAYS=90` |
| Session | Stateless JWT cookie: 30 minutes idle, 8 hours absolute, 300 s touch interval |
| Map tiles | `VITE_TILE_URL` (default public OpenStreetMap tiles - a trial-only external dependency, replaceable by config) |
| Roles | System Admin (full management) and Viewer (read-only assets, map, dashboard) |

There is no self-registration, password recovery, import/export, business audit
trail, or soft-delete restore/purge. Deleted assets stay in the database
(soft-deleted) and keep blocking category deletion.

## 2. Prerequisites

- **Node.js 22 or newer** and **Yarn 1.x** (classic). The repository, `backend/`,
  and `frontend/` each commit a Yarn v1 `yarn.lock`; install with the committed
  lockfiles and do not upgrade packages for the trial.
- **PostgreSQL server** with the PostGIS and `pg_trgm` extensions available for
  the application database. The migrations create the extensions
  (`CREATE EXTENSION postgis`, `CREATE EXTENSION pg_trgm`), so the role used by
  `DATABASE_URL` must be allowed to enable them, or an administrator must enable
  them on the database beforehand.
- **PostgreSQL client tools** (`psql`, `pg_dump`, `pg_restore`) matching the
  server, needed by the migrations, seeds, and backup/restore operations. On
  Windows add `C:\Program Files\PostgreSQL\<major>\bin` to `PATH` or set
  `PG_BIN` for the operations scripts.
- A modern browser: current Chrome, Edge, Firefox, or Safari for the UI. The
  committed Playwright setup is the reference matrix (Chromium, Chrome, Edge,
  Firefox, WebKit, plus a 375 px mobile project).
- Write access to the uploads and log directories you choose, outside any
  directory served as static files.
- Optional: Playwright browser binaries for the automated suites
  (`yarn playwright install chromium firefox webkit`; Chrome and Edge projects
  use the branded channels installed on the machine).

Record your versions before starting; the verification record expects them:

```sh
node --version
yarn --version
psql --version
```

## 3. Install dependencies

From the repository root, install each workspace with its own lockfile:

```sh
yarn install
yarn --cwd backend install
yarn --cwd frontend install
```

The root `node_modules` only holds the Playwright test runner; the API and web
app have their own dependency trees.

## 4. Configure the environment

Both templates contain placeholders only. Copy each template to a local `.env`
(git-ignored) and replace every placeholder. Never commit a real `.env`, paste
its contents into docs, tickets, or chat, or record a real password.

```sh
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Backend variables (see [backend/.env.example](../../backend/.env.example)):

| Variable | Required | Notes |
|---|---|---|
| `NODE_ENV` | No (default `development`) | `production` refuses `seed:demo` |
| `PORT` | No (default `3000`) | Local API port |
| `DATABASE_URL` | Yes | SECRET. `postgres://user:password@localhost:5432/dbname` |
| `JWT_SECRET` | Yes | SECRET. At least 32 random bytes; generate locally, never reuse a committed value |
| `SESSION_IDLE_MINUTES` / `SESSION_ABSOLUTE_HOURS` / `SESSION_TOUCH_INTERVAL_SECONDS` | No | Approved defaults `30` / `8` / `300` |
| `COOKIE_SECURE` | No (default `false`) | `true` only behind HTTPS |
| `ALLOWED_ORIGINS` | Yes | `http://localhost:5173`; comma-separated, no trailing slash |
| `UPLOADS_DIR` | Yes | Private directory for asset photos (default `./uploads`, resolved from `backend/`) |
| `LOG_DIR` / `LOG_LEVEL` / `LOG_RETENTION_DAYS` | No | Defaults `./logs` / `info` / `90` |
| `ARGON2_*` | No | Commented tuning parameters; leave unset for the trial |
| `ASSISTANT_MODEL` | No (default `opencode/deepseek-v4.1-flash-free`) | OpenCode model id in `opencode/<model-id>` form; changing it requires no code change |
| `ASSISTANT_API_KEY` | No (no default) | SECRET. OpenCode Console personal or service-account key with Models-only permission; leaving it empty makes assistant endpoints return the unavailable error without stopping the backend |
| `ASSISTANT_PENDING_ACTION_TTL_MINUTES` | No (default `30`) | Positive integer; lifetime in minutes of a pending assistant write-action confirmation |
| `BOOTSTRAP_ADMIN_USERNAME` / `BOOTSTRAP_ADMIN_FULL_NAME` / `BOOTSTRAP_ADMIN_PASSWORD` | Seed only | Fill for the one-time `seed:setup`, then remove `BOOTSTRAP_ADMIN_PASSWORD` from the runtime environment |
| `DEMO_PASSWORD` | Demo seed only | SECRET. Local/test-only password for the 50 demo accounts |
| `BACKUP_ROOT` / `PG_BIN` | Operations only | See [backup-restore-and-logs.md](backup-restore-and-logs.md) |

Generate the signing key locally, for example:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
# or on a machine with OpenSSL
openssl rand -hex 32
```

### AI assistant environment and key

The assistant is configured only through the backend environment; the frontend
never receives an assistant key. Set:

- `ASSISTANT_MODEL=opencode/deepseek-v4.1-flash-free` (default; use
  `opencode/<model-id>` for another free or paid OpenCode model).
- `ASSISTANT_API_KEY=` (secret, no default). Create an OpenCode Console
  personal or service-account API key with Models-only permission at
  `https://opencode.ai/console` -> API keys, then put it only in the untracked
  local `backend/.env` (or the test environment). Never commit the key, paste it
  into docs, tickets, or chat, or put it in any `VITE_*` frontend variable.
- `ASSISTANT_PENDING_ACTION_TTL_MINUTES=30` (default; positive integer).

Leaving `ASSISTANT_API_KEY` empty is valid: the backend starts normally and
assistant endpoints return the unavailable error instead of silently using
another model. Invalid explicitly supplied values (for example a TTL of `0`)
fail startup validation like the other variables.

The assistant live-model tests read the same backend environment
(`ASSISTANT_MODEL`, `ASSISTANT_API_KEY`) and call the real configured free
model through the embedded host. They require network access, valid credentials,
and available free-model quota, and they **fail rather than skip** when the
credentials or quota are unavailable; no fake model is substituted
([TDR-033](../../SDD/tdrs/TDR-033-assistant-live-model-testing.md)).

Frontend variables (see [frontend/.env.example](../../frontend/.env.example)):
`VITE_API_BASE_URL` (default `/api/v1`), `VITE_TILE_URL`, and
`VITE_TILE_ATTRIBUTION`. All `VITE_*` values are public and embedded in the
browser bundle at build time - never put a secret in that file.

If you serve the built bundle with `e2e/serve-dist.mjs` (section 8), keep the
same `/api/v1` base so the script's `/api` proxy handles API calls.

## 5. Create the database and directories

As a PostgreSQL administrator (not through `DATABASE_URL`):

```sql
CREATE ROLE geowathiq LOGIN PASSWORD '<local password>';
CREATE DATABASE geowathiq OWNER geowathiq;
```

Grant the role the right to create extensions if it is not a superuser, or
enable them once as an administrator:

```sql
\c geowathiq
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

Create the private directories chosen in `UPLOADS_DIR` and `LOG_DIR`, outside
any static web root, and restrict access to the operator account. On Windows an
ACL such as `icacls uploads /inheritance:r /grant:r "%USERNAME%:(OI)(CI)F"` is
enough for the trial; on Linux `chmod 700 uploads logs` with the operator as
owner.

The operator account needs rights to read and write these directories; photo
files are served only through the authenticated `/api/v1/photos/:key` route.

## 6. Run migrations

```sh
yarn --cwd backend migration:run
```

Expected: the versioned TypeORM migrations enable `postgis` and `pg_trgm`,
create the schema (users, categories, assets, enums, indexes, the
`asset_number_seq` sequence, and the migrations history table) and commit.
Running the same command again must print that no migrations are pending.

Verify schema and extensions with `psql` if needed:

```sql
SELECT extname FROM pg_extension ORDER BY extname;          -- pg_trgm, plpgsql, postgis
SELECT name FROM migrations ORDER BY id;
```

## 7. Seed the first account and the initial categories

`seed:setup` is idempotent and reads only the three `BOOTSTRAP_*` variables.

```sh
BOOTSTRAP_ADMIN_USERNAME=admin \
BOOTSTRAP_ADMIN_FULL_NAME="System Admin" \
BOOTSTRAP_ADMIN_PASSWORD="<local password>" \
yarn --cwd backend seed:setup
```

On first run it creates one active System Admin (password hashed with Argon2id)
and the three initial bilingual categories (`أعمدة الإنارة` / `Light poles`,
`الأشجار` / `Trees`, `اللوحات الإرشادية` / `Guide signs`) and prints a
non-secret JSON summary. A second run inserts nothing, exits `0`, and reports
that the admin and categories were skipped - that is the expected idempotency
proof.

After the seed succeeds, remove `BOOTSTRAP_ADMIN_PASSWORD` (and the other
bootstrap variables) from the runtime environment; they are not needed to start
the app. Keep the password only in your own credential store.

## 8. Optional local-only demo dataset

The demo seed is opt-in and **local/test-only**. It refuses to run when
`NODE_ENV=production`, and it requires a **freshly migrated, empty database
dedicated to demo data** - it refuses any database that already has users,
categories, or assets, including one seeded with `seed:setup`. Never combine
both seeds in one database.

Use a second database (for example `geowathiq_demo`) with `DATABASE_URL`
pointed at it:

```sh
yarn --cwd backend migration:run
DEMO_PASSWORD="<local test-only password>" yarn --cwd backend seed:demo
```

The deterministic revision-1 dataset is 50 accounts (10 System Admins and 40
Viewers, 40 active / 10 inactive), 10 bilingual categories, 10,000 non-deleted
assets (6,000 `good`, 2,500 `needs_maintenance`, 1,500 `out_of_service`; 1,000
per category; 1,000 in a dense Riyadh cluster), 500 assets with photos (250 PNG,
250 JPG) under `UPLOADS_DIR/assets/<asset-id>/<uuid>.<ext>`, and 100 soft-deleted
rows. Demo credentials and data are for local demos and tests only; the demo
password must never appear in docs, evidence, or git. See the seed notes in
[backend/src/database/seeds/README.md](../../backend/src/database/seeds/README.md).
Known issue: demo-seeded photo URLs currently return `404` because the seed
writes nested keys the photo route does not serve; photos uploaded through the
app work. The trial dry run recorded this as an open defect (issue 1) in
[trial-verification.md](trial-verification.md#open-issues-found-during-verification).

To reset a demo database, drop and recreate it, migrate, and seed again (the
seed never duplicates rows). Deleting the database also removes its photo rows;
clear `UPLOADS_DIR` as well so old files do not linger.

## 9. Build and start

Development mode (Vite dev server with the `/api` proxy to `localhost:3000`):

```sh
yarn --cwd backend start:dev        # API on :3000
yarn --cwd frontend dev            # UI on :5173
```

Trial mode (production build, closer to the checkpoint used for tests and
performance):

```sh
yarn --cwd backend build
yarn --cwd backend start:prod

cd frontend
VITE_TILE_URL="https://tile.openstreetmap.org/{z}/{x}/{y}.png" \
VITE_TILE_ATTRIBUTION="&copy; OpenStreetMap contributors" \
yarn build
cd ..

node e2e/serve-dist.mjs            # serves frontend/dist on :5173 with /api proxy to :3000
```

`e2e/serve-dist.mjs` honours `E2E_DIST_DIR`, `E2E_APP_PORT`, and
`E2E_API_TARGET` if the defaults do not fit. On Windows PowerShell set the
`VITE_*` values with `$env:VITE_TILE_URL = '...'` before `yarn build`, and keep
the literal `{z}/{x}/{y}` placeholders.

## 10. Verify the running trial

1. `GET http://localhost:3000/api/v1/health` returns `200` with
   `{"status":"ok","database":"up"}` and no secrets.
2. `GET http://localhost:5173/api/v1/health` through the proxy returns the same.
3. Open `http://localhost:5173`, sign in with the bootstrap admin credentials,
   and confirm the dashboard shows the total assets and the three status
   columns (zeros on a fresh setup database) and the initial categories.
4. Switch language to Arabic and back; the layout must flip RTL/LTR and keep the
   choice after reload.
5. Continue with [trial-verification.md](trial-verification.md) for the full
   role, bilingual, error/security, logging, backup, and performance checklist.

Inspect a log file in `LOG_DIR` (one JSON object per line) for the expected
fields (`requestId`, `method`, `route`, `statusCode`, `durationMs`, `event`) and
confirm no password, cookie, token, JWT secret, or `DATABASE_URL` value appears.

## 11. Stop, restart, and reset

- Stop the frontend and API with `Ctrl+C` (or stop the background processes) and
  confirm ports 5173 and 3000 are free.
- Restart with the same commands and the same database and uploads directory.
  The app must start without the bootstrap variables and keep its data and
  existing sign-in accounts.
- Reset the trial database by stopping the API, dropping the application tables
  (or recreating the database as an administrator), and re-running migrations
  and the seed you want. Back up first if the data matters (section 12).
- Log files are rotated daily with a 10 MB cap and 30 files kept; retention is
  controlled by `LOG_RETENTION_DAYS`.

## 12. Tests, performance, backup, restore, and logs

- Automated end-to-end, accessibility, and browser matrix commands
  (`yarn test:e2e`, `E2E_PROJECTS=all ...`, production-stack instructions) are
  documented in [e2e/README.md](../../e2e/README.md). The latest measured
  evidence (86/86 cross-browser tests, 80 axe scans with zero violations,
  21/21 performance scenarios, manual accessibility checklist) is recorded in
  [docs/testing/evidence/2026-12-19/README.md](../testing/evidence/2026-12-19/README.md)
  with the performance summary in
  [performance/summary.md](../testing/evidence/2026-12-19/performance/summary.md).
- The performance harness runs from the repository root with
  `yarn test:perf` (production stack running; see the evidence README for the
  exact command sequence).
- Backup, restore, and log rotation/retention commands, prerequisites, and the
  recorded restore drill are in
  [backup-restore-and-logs.md](backup-restore-and-logs.md). Backup and restore
  require the API to be stopped and refuse to run while it is listening.

## 13. Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| API exits at startup with a configuration error | A required variable is missing or malformed (`DATABASE_URL`, `JWT_SECRET`, `ALLOWED_ORIGINS`, `UPLOADS_DIR`). Compare `backend/.env` with the template; the error names the variable, never its value. |
| Health returns `database: down` or the API fails to connect | PostgreSQL is not running, the database does not exist, the role lacks connect rights, or `DATABASE_URL` uses the wrong port/name. Test with `psql "$DATABASE_URL" -c "select 1"`. |
| Migration fails with "permission denied to create extension" | The role cannot enable extensions. Enable `postgis` and `pg_trgm` once as an administrator, then re-run `migration:run`. |
| `seed:demo` exits `1` with a refusal | `NODE_ENV=production`, a missing/invalid `DEMO_PASSWORD`, or a non-empty database. Use a dedicated fresh demo database and a valid test-only password. |
| Sign-in fails with 429 | Sign-in throttling after repeated failed attempts; wait for the window to pass or restart the API, then use the right credentials. |
| Signed-in requests fail with 403 `CSRF_ORIGIN_REJECTED` | The browser origin is not listed in `ALLOWED_ORIGINS`; add it without a trailing slash. |
| Map is blank | `VITE_TILE_URL` was empty at build time or the tile server is unreachable; rebuild with a valid template. |
| Backup/restore refuses to start | The API is still listening on `PORT`, `UPLOADS_DIR` is not empty or invalid for restore, or a checksum failed. See the operations guide. |

## 14. Local-trial boundary, production gaps, and exclusions

**Boundary:** the first release is a runnable local trial on one machine. No
paid service, domain, cloud hosting, email, SMS, SSO, geocoding, or production
environment is created, and no availability, backup automation, or support
commitment is made ([PRD-039](../../SDD/prds/PRD-039-first-release-scope-and-exclusions.md),
[TDR-017](../../SDD/tdrs/TDR-017-local-only-deferred-hosting.md)).

**Production gaps to close before any real hosting:** HTTPS/TLS termination and
certificate management, `COOKIE_SECURE=true`, a secret manager instead of a
local `.env`, scheduled and off-site backups with tested restores, centralized
logging/monitoring with alerting, database hardening and least-privilege roles,
edge rate limiting (per-instance throttling is not shared across instances),
dependency and image vulnerability scanning, malware scanning or photo content
security if required, a KSA-hosted tile endpoint instead of public OSM tiles, and
privacy/data-residency and security review with named operational ownership.

**Excluded product features:** self-registration, password recovery/reset by
email, user-facing business audit trail, import/export, soft-delete restore or
purge, and multi-instance/shared-session support.

The verification run that exercised this runbook, including environment
deviations, is recorded in [trial-verification.md](trial-verification.md).
