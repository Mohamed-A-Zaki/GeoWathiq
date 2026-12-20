# TASK-054: Store demo-seeded photos under the flat non-guessable photo key contract

- **Status:** Done
- **Date:** 2026-12-20
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-010](TASK-010-bootstrap-and-demo-seeds.md), [TASK-012](TASK-012-photo-storage-backend.md)
- **Blocked by:** None
- **Sources:** [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md), [DB-013](../DATABASE.md#db-013), [answer](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md)
- **Touches:** backend/src/database/seeds/demo.ts, backend/test/seeds/bootstrap-and-demo-seeds.e2e-spec.ts
- **Thread:** None
- **Issue:** [#160](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/160)

## What

Make the opt-in demo seed store each generated demo photo under the existing flat non-guessable photo key contract: one file named `<64 lowercase hex chars>.png|jpg` directly in `UPLOADS_DIR`, with `assets.photo_path` set to that same flat key. Update the demo seed end-to-end test to assert the flat key, the root-level file, and that the stored key is served by the authenticated photo endpoint. No change to the photo endpoint, storage adapter, or [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md).

**Out of scope:** Changing `PhotosController`, `LocalDiskStorageAdapter`, `StorageService`, or the `PHOTO_KEY_PATTERN` contract; changing the demo dataset size, generated image bytes/format, account/category/asset data, or the setup seed; adding a migration or data-repair script for other environments.

## Why

On 2026-12-20 the technical owner reported that asset photos do not appear on the asset details views. Investigation showed `AST-003858` in the report genuinely has no photo (`photo_path = null`, correct no-photo state), but the 500 demo-seeded assets that do have photos return HTTP 404. `prepareDemoPhoto` in `backend/src/database/seeds/demo.ts` writes `uploads/assets/<asset-id>/<uuid>.<ext>` and stores that nested path in `photo_path`, while `assets.service.ts` and `assets-search.service.ts` build `photoUrl = /api/v1/photos/${photo_path}`; `PhotosController` (`@Get(':key')`) and `LocalDiskStorageAdapter.resolveKeyPath`/`isValidPhotoKey` accept only a flat key matching `/^[0-9a-f]{64}\.(?:jpg|jpeg|png)$/` at the uploads root. Every seeded photo URL therefore contains slashes and is rejected as 404, violating [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-025](../prds/PRD-025-map-asset-details.md), and [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md). The technical owner chose the flat-key alignment in writing ([answer](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md), Q4 option A).

## How

1. In `backend/src/database/seeds/demo.ts`, change `prepareDemoPhoto` to generate a 256-bit random key (`randomBytes(32).toString('hex')`) plus the validated extension (`.png` for the solid-colour PNG, `.jpg` for the JPEG), write the buffer directly to `path.resolve(uploadsDir, key)` creating the uploads root only when missing, and return the flat key itself as `photo_path`. Remove the per-asset `assets/<asset-id>` directory creation and its directory-tracking parameter/cleanup that no longer have a purpose; keep the existing `validatePhotoFile` check and the generated PNG/JPEG bytes unchanged.
2. Update the insert of demo asset rows so `photo_path` stores the returned flat key; keep the existing count and format mix (500 assets with a photo: 250 `.png` and 250 `.jpg`, 9,500 without).
3. Update `backend/test/seeds/bootstrap-and-demo-seeds.e2e-spec.ts`: assert each non-null `photo_path` matches `/^[0-9a-f]{64}\.(png|jpg)$/`, that the file exists directly at `path.resolve(uploadsDir, photo_path)` inside the uploads root, that there are exactly 500 files directly under the uploads root (no nested `assets/` directories), and that the stored keys are valid for `isValidPhotoKey`. In the same test file, add an API check that signs in and requests `GET /api/v1/photos/<photo_path>` for one seeded `.png` and one seeded `.jpg`, expecting 200 with the matching image content type and bytes, and 401 without a session. Keep the existing idempotency/refusal tests passing.
4. Run the demo seed e2e test, the affected storage/asset tests, backend type check, and lint on the changed files. With the local stack, reset the local demo database per the documented `seed:demo` procedure, re-run the demo seed, and verify through the running API as an authenticated user (for example `admin.02`) that `GET /api/v1/assets/<a seeded asset id with photo>` returns `photoUrl: /api/v1/photos/<64-hex>.<ext>` and that fetching it returns 200 with a non-empty image; also confirm a seeded asset without a photo still returns `photoUrl: null`. Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** a freshly seeded demo database, **When** the demo seed finishes, **Then** every non-null `assets.photo_path` is a flat `<64 lowercase hex>.<png|jpg>` key and the corresponding file exists directly under `UPLOADS_DIR` with no nested `assets/` directory.
- **Given** a seeded demo asset with a photo, **When** an authenticated user fetches its `photoUrl` (`/api/v1/photos/<photo_path>`), **Then** the API returns 200 with the stored image bytes and the correct `image/png` or `image/jpeg` content type, and an unauthenticated request returns 401.
- **Given** a seeded demo asset without a photo, **When** its asset detail is requested, **Then** `photoUrl` is null and the details views keep their clear no-photo state.
- **Given** the updated seed test file, backend type check, lint on changed files, and the demo seed end-to-end test, **When** they run after the change, **Then** they pass.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** How should the seeded demo photo 404 defect be routed and fixed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Route a new Fix task and align the demo seed with the existing flat photo-key contract (`<64 hex>.<ext>` at the uploads root), without changing the endpoint or [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md) (Recommended) | yes | yes |
| B | Extend the photo endpoint and storage adapter to serve nested keys; requires changing the storage spec | | |
| C | Repair only existing seeded data with a one-off script and keep the seed unchanged | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen in writing by the technical owner on 2026-12-20 as part of the routing answer ([answer](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md), Q1 and Q4).

## Spec changes

- None. [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-025](../prds/PRD-025-map-asset-details.md), and [TDR-016](../tdrs/TDR-016-photo-storage-local-disk.md) already define the flat non-guessable key contract; this task restores the demo seed to that contract.

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| backend/src/database/seeds/demo.ts | Modified | `prepareDemoPhoto` writes a flat `<64 lowercase hex>.<png\|jpg>` key directly under `UPLOADS_DIR` and returns it as `photo_path`; removed the per-asset `assets/<asset-id>/` directory creation, directory tracking, and rollback directory cleanup (How 1-2) |
| backend/test/seeds/bootstrap-and-demo-seeds.e2e-spec.ts | Modified | Asserts flat photo keys, `isValidPhotoKey`, root-level files only, and adds the authenticated/unauthenticated `GET /api/v1/photos/:key` API check for one seeded `.png` and one seeded `.jpg` (How 3) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Freshly seeded demo database: every non-null `assets.photo_path` is a flat `<64 lowercase hex>.<png\|jpg>` key and the file exists directly under `UPLOADS_DIR` with no nested `assets/` directory | `yarn test:seeds` > `seed:demo > stores 500 deterministic small valid PNG/JPG photos under UPLOADS_DIR and none for other assets` (flat-key regex, `isValidPhotoKey`, `path.dirname === uploadsRoot`, 500 root file entries, none directories) | Pass |
| 2 | Authenticated `GET /api/v1/photos/<photo_path>` returns 200 with stored image bytes and correct content type; unauthenticated returns 401 | `yarn test:seeds` > `seed:demo > serves seeded flat-key photos from the authenticated photo endpoint` (signs in as demo `admin.01`; `.png` -> `image/png`, `.jpg` -> `image/jpeg`, bytes equal stored file; anonymous -> 401 `UNAUTHORIZED`); live API check via `admin.02` on re-seeded local stack: PNG 200 `image/png` 74 bytes, JPG 200 `image/jpeg` 285 bytes, anonymous 401 | Pass |
| 3 | Seeded asset without a photo returns `photoUrl: null` and the no-photo state remains correct | Seed test photo counts (`without_photo: 9500`, soft-deleted photo count 0) and live API detail check of seeded no-photo asset `AST-000028` -> 200 with `photoUrl: null` | Pass |
| 4 | Updated seed test, affected storage/asset tests, backend type check, lint on changed files pass | `yarn test:seeds` 17/17 passed; `yarn test --runInBand` 8 suites / 128 tests passed; storage Jest config 2 suites / 31 tests passed; `yarn typecheck` passed; `eslint` and `prettier --check` on both changed files passed; `yarn build` passed | Pass |

Commands run: baseline regression with the updated seed assertions before fixing `demo.ts`: `TEST_DATABASE_URL=postgres://geowathiq:***@localhost:5432/geowathiq yarn test:seeds` -> failed for the reported reason (`Received string: "assets/<asset-id>/<uuid>.png"` did not match flat key pattern). After the fix: `yarn typecheck` -> passed; `eslint src/database/seeds/demo.ts test/seeds/bootstrap-and-demo-seeds.e2e-spec.ts` -> 0 errors; `prettier --check` on both files -> passed; `yarn build` -> passed; `yarn test:seeds` (same local `geowathiq` test URL, as `geowathiq_test` is absent and the local role lacks `CREATEDB`) -> 17/17 passed; `yarn test --runInBand` -> 128/128 passed; storage Jest config (`test/storage/jest.config.json`) -> 31/31 passed. Local demo database reset after the DB-backed tests (truncated `assets`, `asset_categories`, `users`, restarted `asset_number_seq`, cleared `backend/uploads` since the local role cannot drop/create the database) and re-seeded with `DEMO_PASSWORD=<documented demo password> yarn seed:demo` -> summary 50 accounts / 10 categories / 10,100 assets / 500 photos. Live API check against `http://localhost:3000` as `admin.02`: asset with `.png` -> `photoUrl` `/api/v1/photos/<64-hex>.png` (200, `image/png`, 74 bytes), with `.jpg` -> 200 `image/jpeg` 285 bytes, both 401 anonymously; `AST-000028` -> `photoUrl: null`. `sdd_check.py linkify`, `check`, `index` run after the record update.

### Deviations
- None.

### Follow-ups
- `backend/src/database/seeds/README.md` still describes demo photos under `UPLOADS_DIR/assets/<asset-id>/<uuid>.<ext>` and claims failed runs remove written photo files; update the seed documentation to the flat contract and current rollback behavior.
- Local `geowathiq_test` database is missing and the `geowathiq` role lacks `CREATEDB`; DB-backed suites currently have to point `TEST_DATABASE_URL` at the local `geowathiq` database and re-run the documented demo reset afterward.
