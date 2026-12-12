# TASK-048: Shared Playwright support for browser e2e suites

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [TDR-020](../tdrs/TDR-020-testing-strategy.md), [ARCH-033](../ARCHITECTURE.md#arch-033), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [PRD-006](../prds/PRD-006-login-identifier-and-authentication.md), [PRD-010](../prds/PRD-010-session-persistence-until-logout.md)
- **Touches:** `e2e/support/`, `e2e/README.md`
- **Thread:** None
- **Issue:** [#54](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/54)

## What
Shared Playwright support modules provide authentication, locale pinning, API data setup/cleanup, unique names, and a valid photo fixture for every browser e2e suite.

**Out of scope:** Adding or changing any spec assertions (covered by [TASK-049](TASK-049-auth-session-language-e2e.md) through [TASK-056](TASK-056-dashboard-e2e.md)); changing production code, Playwright config, backend tests, or the shared dev database.

## Why
[TDR-020](../tdrs/TDR-020-testing-strategy.md) requires browser e2e tests against the real frontend and backend, and [ARCH-033](../ARCHITECTURE.md#arch-033) places them in `e2e/`. [e2e/auth-smoke.spec.ts](../../e2e/auth-smoke.spec.ts) currently carries inline sign-in, locale, and API setup helpers. Repeating those in the new suites would duplicate resilience logic and make cleanup easy to forget, leaving users, categories, assets, and photo files in the local database after a failed run.

## How
1. Create `e2e/support/env.ts`. Export `APP_ORIGIN` (`E2E_APP_ORIGIN`, default `http://localhost:5173`), `API_URL` (`E2E_API_URL`, default `http://localhost:3000/api/v1`), `adminEmail()` (`E2E_ADMIN_EMAIL` then `SEED_ADMIN_EMAIL`), and `adminPassword()` (`E2E_ADMIN_PASSWORD`, else `${SEED_ADMIN_PASSWORD}-e2e`). Throw a clear error naming the missing variable when no value exists, matching the current smoke test's contract.
2. Create `e2e/support/locale.ts`. Export `pinLanguage(page, language)` using `page.addInitScript` to set `localStorage['geowathiq.language']`; export `useEnglish(page)` as `pinLanguage(page, 'en')`.
3. Create `e2e/support/auth.ts`. Export `signIn(page, email, password)` returning `'signed-in' | 'must-change' | 'failed'`: go to `/login`, fill the exact `Email` and `Password` labels, click `Sign in`, then poll for navigation, the `Sign-in failed` text, or `/change-password`. Export `signInAsAdmin(page)`, `signOut(page)` (Account menu -> `Sign out`), and `completeForcedChangeIfShown(page, newPassword)` (change-password screen only).
4. Create `e2e/support/data.ts`. Export `uniqueName(prefix)` (prefix plus a timestamp and random suffix), `uniqueEmail(prefix)`, and `TINY_PNG` as a valid 1x1 PNG `Buffer` whose leading bytes satisfy `hasValidPhotoSignature`; export `photoFile()` returning `{ name, mimeType: 'image/png', buffer: TINY_PNG }`.
5. Create `e2e/support/api.ts`. Export `api(page)` with `request(path, options)` that prefixes `API_URL` and sends `Origin: APP_ORIGIN`. Add `createUser`, `updateUser`, `resetUserPassword`, `deleteUser`, `createCategory`, `deleteCategory`, `createAsset` (multipart with `name`, `categoryId`, `status`, `location: JSON.stringify({ lat, lng })`, optional `notes`, and `photo`), `deleteAsset`, `getCategories`, and `getAssets(search?)`. Fail the helper on an unexpected status; accept 204 for deletes.
6. Create `e2e/support/cleanup.ts`. Export `createCleanup()` that tracks asset, category, and user IDs and exposes `asset(id)`, `category(id)`, `user(id)`, and `run(page)`. `run` first signs in as the admin through `page.request.post('/auth/login')` so it also works after a Viewer session, then deletes assets first, categories second, and users last through `api(page)`; tolerate 404 and 409 (already gone or still protected) and log skipped IDs.
7. Create `e2e/support/index.ts` re-exporting the modules. Update `e2e/README.md` with one short "Shared support" section describing the env variables, the English pin, and the `finally { await cleanup.run(page) }` pattern; do not change `playwright.config.ts`.
8. Run `npx playwright test --list` and `npm run test:e2e` from the repository root; the existing auth smoke must still pass.

## Acceptance criteria
- **Given** the new `e2e/support` modules, **When** `npx playwright test --list` runs, **Then** it lists the existing browser test and reports no TypeScript or import errors.
- **Given** the existing auth smoke, **When** `npm run test:e2e` runs, **Then** it still passes without edits to `e2e/auth-smoke.spec.ts`.
- **Given** a tracked asset with a tracked category and a tracked user, **When** `cleanup.run(page)` runs, **Then** all three are removed through the API, with assets before categories and categories before users.
- **Given** `E2E_ADMIN_PASSWORD` and `SEED_ADMIN_PASSWORD` are both unset, **When** `signInAsAdmin(page)` is called, **Then** it fails with an error that names `E2E_ADMIN_PASSWORD`.

## Blockers
- None.

## Open questions
- None.

## Planning decisions

**Q1:** How deep should the browser e2e coverage go?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | All user-facing flows plus the key PRD rules | ✅ | ✅ |
| B | Only the critical happy paths | | |
| C | Not decided yet | | |

**Q2:** How should browser e2e test data be isolated from the local dev database?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Per-run unique records deleted through the API in `finally`, with `workers: 1` | ✅ | ✅ |
| B | Reuse fixed seed records and never delete them | | |
| C | Truncate the database between tests | | |
| D | Not decided yet | | |

**Q3:** Where should shared Playwright helpers live?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Shared `e2e/support/` modules | ✅ | ✅ |
| B | Duplicate helpers in each spec file | | |
| C | Not decided yet | | |

**Outcome:** Approved: options A, A, and A chosen in the task-list confirmation. Per-run records with API cleanup keep the local database usable, and one shared support folder prevents the helpers from drifting between specs.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-12
- **Finished:** 2026-12-12
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| e2e/support/env.ts | Created | App origin, API URL, admin email/password with clear missing-variable errors (How step 1) |
| e2e/support/locale.ts | Created | `pinLanguage`/`useEnglish` via `addInitScript` (How step 2) |
| e2e/support/auth.ts | Created | Form sign-in outcome, admin sign-in, forced change, sign-out (How step 3) |
| e2e/support/data.ts | Created | Unique names/emails and the valid PNG fixture (How step 4) |
| e2e/support/api.ts | Created | Cookie-sharing API setup/cleanup helpers and admin re-authentication (How step 5) |
| e2e/support/cleanup.ts | Created | Tracks records and deletes assets, categories, then users; tolerates 404/409 (How step 6) |
| e2e/support/index.ts | Created | Re-exports the support modules (How step 7) |
| e2e/README.md | Updated | Short shared-support section, env contract, and `finally` cleanup pattern (How step 7) |
| SDD/tasks/TASK-048-e2e-shared-support.md | Updated | Status and implementation record |
| SDD/tasks/README.md | Updated | Task status |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the new modules, when Playwright lists tests, then the existing test is listed with no TypeScript/import errors | Temporary import spec plus `node ./node_modules/@playwright/test/cli.js test --list` listed the existing auth smoke and the import spec | Pass |
| 2 | Given the existing auth smoke, when the e2e suite runs, then it passes without edits | `npm run test:e2e` -> 1 passed | Pass |
| 3 | Given a tracked asset, category, and user, when cleanup runs, then all three are removed in FK-safe order | Temporary `e2e/support-verification.spec.ts` created all three through `api(page)`, ran `cleanup.run(page)`, and confirmed the category and user were gone (category removal proves its asset was deleted first); spec removed after the pass | Pass |
| 4 | Given no admin passwords, when `signInAsAdmin` is called, then the error names `E2E_ADMIN_PASSWORD` | Temporary `e2e/support-env-check.spec.ts` unset both variables and expected `rejects.toThrow('E2E_ADMIN_PASSWORD')`; spec removed after the pass | Pass |

Commands run: `npx playwright test --list` -> failed in this environment because npx resolved `@playwright/test/cli.js` from `D:\projects\ai-projects`; `node ./node_modules/@playwright/test/cli.js test --list` -> 1 test, no import errors; `npm run test:e2e` -> 1 passed; temporary cleanup and missing-env specs -> 1 passed each (both removed).

### Deviations
- `npx playwright ...` is broken in this local environment (module resolution above the repo), so the same Playwright CLI was run directly from `node_modules` and through `npm run test:e2e`. `playwright.config.ts` was not changed.
- `api(page)` also exposes `listUsers`, `getAsset`, `updateAsset`, and `authenticateAdmin`; they keep cleanup self-contained and support the later tasks without changing this task's scope.
- Two temporary verification specs were created and deleted after passing; no deliverable spec assertions were added.

### Follow-ups
- None.
