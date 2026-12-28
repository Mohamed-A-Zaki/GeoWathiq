# Database seeds

These commands run against the database named by `DATABASE_URL` from the
validated backend environment. Both use the shared TypeORM data source and
never print passwords, password hashes, or other secret values.

## `seed:setup`

```sh
BOOTSTRAP_ADMIN_USERNAME=admin \
BOOTSTRAP_ADMIN_FULL_NAME="System Admin" \
BOOTSTRAP_ADMIN_PASSWORD="<initial password>" \
yarn seed:setup
```

- Requires `BOOTSTRAP_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_FULL_NAME`, and
  `BOOTSTRAP_ADMIN_PASSWORD`; all three are validated with the TASK-008 rules
  before any database connection is opened.
- Hashes the password with Argon2id using the validated `ARGON2_*` parameters
  (TDR-018).
- Creates one active System Admin only when no account matches
  `lower(username)`, and creates the three initial bilingual categories
  (`أعمدة الإنارة` / `Light poles`, `الأشجار` / `Trees`,
  `اللوحات الإرشادية` / `Guide signs`) only when their Arabic or English
  names are absent.
- Repeat runs insert nothing, exit `0`, and print a deterministic summary
  (non-secret counts and Argon2id parameters).

## `seed:demo`

`seed:demo` is opt-in and for local demo data only. It refuses to run when
`NODE_ENV=production`, validates `DEMO_PASSWORD` with the TASK-008 password
rules (never trimmed, never printed), and requires a freshly migrated, empty
database dedicated to demo data. `DEMO_PASSWORD` is a seed-only variable for
the 50 demo accounts; provide it in the shell or an untracked local
environment file, never in git.

```sh
DEMO_PASSWORD="<local demo password>" yarn seed:demo
```

The deterministic dataset (revision `1`) is:

- 50 accounts: 10 System Admins (8 active, 2 inactive) and 40 Viewers (32
  active, 8 inactive), all with Argon2id-hashed `DEMO_PASSWORD`.
- 10 bilingual categories with descriptions: the three initial categories
  plus seven additional demo categories.
- 10,000 non-deleted assets across all 10 categories (1,000 each) and all
  three statuses (6,000 `good`, 2,500 `needs_maintenance`, 1,500
  `out_of_service`), with coordinates inside Saudi Arabia, including a
  1,000-asset dense cluster in Riyadh, and registration dates spanning
  January through November 2026.
- 500 non-deleted assets (a deterministic subset spread across categories,
  statuses, locations, and dates) with small valid photos written to
  `UPLOADS_DIR/assets/<asset-id>/<uuid>.<ext>`: 250 PNG and 250 JPG files.
- 100 soft-deleted asset rows retained in the database.

All rows and photo files are created atomically; a failure rolls back the
database transaction and removes any photo files written by the run. The
command prints the deterministic counts and Argon2id parameters without
secrets.

### Reset procedure for a demo database

The demo seed refuses to run when any users, categories, or assets already
exist (including after `seed:setup`), so it never duplicates data. Drop and
recreate the dedicated demo database, migrate it, and seed it again:

```sh
# With an administrative connection (not DATABASE_URL):
#   DROP DATABASE geowathiq_demo;
#   CREATE DATABASE geowathiq_demo;

# With DATABASE_URL pointing at the fresh dedicated database:
yarn migration:run
DEMO_PASSWORD="<local demo password>" yarn seed:demo
```

Run `yarn seed:setup` against a separate non-demo database, or reset the demo
database first as above; do not combine both seeds in one database.
