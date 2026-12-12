# TASK-066: Seed the demo dataset for local development

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** [TASK-006](TASK-006-seed-admin-and-categories.md), [TASK-021](TASK-021-assets-backend-core.md)
- **Blocked by:** None
- **Sources:** [DB-014](../DATABASE.md#db-014), [DB-004](../DATABASE.md#db-004), [DB-012](../DATABASE.md#db-012), [PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-012](../prds/PRD-012-account-core-fields.md), [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-014](../prds/PRD-014-asset-statuses.md), [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-021](../prds/PRD-021-asset-location-requirement.md), [TDR-018](../tdrs/TDR-018-password-hashing-argon2id.md), [ARCH-015](../ARCHITECTURE.md#arch-015)
- **Touches:** `backend/src/database/seeds/`, `SDD/DATABASE.md`, `SDD/tasks/`, `README.md`
- **Thread:** None
- **Issue:** [#72](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/72)

## What
Extend `yarn seed` with a repeatable demo dataset: fifty accounts (ten System Admins, forty Viewers), ten meaningful Arabic asset categories, and three hundred assets spread across Riyadh, each with a real placeholder photo file on disk.

**Out of scope:** real production data, real photography, schema or migration changes, and any change to the existing initial-admin and three-example-category seed behavior ([DB-004](../DATABASE.md#db-004), [DB-012](../DATABASE.md#db-012)).

## Why
Manual testing of the asset list, map, dashboard, and role-based access needs enough realistic records to exercise filtering, clustering, counts, and the creator-protected user rules. Hand-entering them is slow and produces meaningless names, so the local seed should create a realistic demo set on demand ([DB-014](../DATABASE.md#db-014)).

## How
1. Add `backend/src/database/seeds/demo-data.ts` with ten Arabic categories (label and colour), ten Arabic System Admin names with password `admin`, forty Arabic Viewer names with password `user`, and a deterministic builder for 300 assets (name, category, status, Riyadh point, notes, creator index).
2. Add `backend/src/database/seeds/placeholder-photo.ts` that generates a valid solid-colour PNG so every asset has a real photo file the photo endpoint can stream.
3. Extend `runSeed` in `backend/src/database/seeds/seed.ts` to ensure the demo categories and demo accounts, then top the demo assets up to 300, writing each photo under `UPLOADS_DIR` in the same `assets/<asset-id>/<uuid>.png` layout `StorageService` uses.
4. Keep the command idempotent: match users by email, categories by name, and assets by the demo creators' count, so a second run creates nothing.
5. Verify counts, the password hashes, the photo files, and a repeat run in the local database.

## Acceptance criteria
- **Given** an empty local database and the seed variables, **When** `yarn seed` runs, **Then** fifty demo accounts exist (ten `system_admin` with password `admin` and forty `viewer` with password `user`), plus ten demo categories and 300 demo assets.
- **Given** the seeded demo assets, **When** they are inspected, **Then** each has a demo category, a demo admin creator, a Riyadh location, and an existing photo file under `UPLOADS_DIR`.
- **Given** the demo dataset already exists, **When** `yarn seed` runs again, **Then** no duplicate demo users, categories, or assets are created.
- **Given** a seeded demo admin or viewer, **When** they sign in, **Then** `admin` or `user` authenticates and no forced password change is required.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
The user chose to extend the existing `yarn seed`, to seed ten System Admins and forty Viewers, to use Arabic names and Riyadh locations, and to write real placeholder image files under `UPLOADS_DIR`.

## Spec changes
Added [DB-014](../DATABASE.md#db-014): the demo seed dataset is an Approved local-development addition to `yarn seed`.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| `backend/src/database/seeds/demo-data.ts` | Created | Ten Arabic categories, 50 accounts, deterministic 300-asset builder ([DB-014](../DATABASE.md#db-014)) |
| `backend/src/database/seeds/placeholder-photo.ts` | Created | Valid solid-colour PNG generator for the required asset photos |
| `backend/src/database/seeds/seed.ts` | Modified | Extended `runSeed` with idempotent demo categories, accounts, assets, and photo files |
| `backend/src/database/seeds/demo-data.spec.ts` | Created | User mix, password rule, category coverage, status distribution, Riyadh bounds, determinism |
| `backend/src/database/seeds/placeholder-photo.spec.ts` | Created | PNG signature and declared size |
| `SDD/DATABASE.md` | Modified | Added [DB-014](../DATABASE.md#db-014) and documented the demo dataset under seed data |
| `README.md` | Modified | Describes the demo dataset seeded by `yarn seed` |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Empty database + `yarn seed` creates 50 accounts, 10 categories, 300 assets | `yarn seed` printed `50 demo user(s) and 300 demo asset(s) created`; SQL counted 50 `@geowathiq.sa` users (10 admins, 40 viewers) and 300 demo assets across 10 categories | Pass |
| 2 | Each asset has category, admin creator, Riyadh location, photo file | SQL counted 300 demo assets, 10 distinct categories, 10 distinct creators; 210 good / 60 needs maintenance / 30 out of service; `uploads/assets` contained 300 PNG files | Pass |
| 3 | A second `yarn seed` creates no duplicates | Second run printed `0 demo user(s) and 0 demo asset(s) created` | Pass |
| 4 | Demo admin `admin` and viewer `user` authenticate; no forced change | Argon2 verified `admin` against the admin hash and `user` against the viewer hash; all demo accounts were seeded with `must_change_password = false` | Pass |

Commands run:
- `yarn typecheck` -> exit 0
- `yarn test --runInBand database/seeds` -> 3 suites, 15 tests passed
- `eslint src/database/seeds/**/*.ts` -> exit 0
- `yarn seed` (twice) -> created the dataset once, idempotent on the second run
- `psql` count, status, and hash checks on the local database -> results above

### Deviations
None.

### Follow-ups
- The demo credentials are intentionally weak and local-only; production deployment stays out of scope ([TDR-017](../tdrs/TDR-017-local-only-deferred-hosting.md)).
