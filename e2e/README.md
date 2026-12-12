# End-to-end tests

Playwright black-box tests ([TDR-020](../SDD/tdrs/TDR-020-testing-strategy.md),
[ARCH-033](../SDD/ARCHITECTURE.md#arch-033)). The suite runs against the real
frontend and backend: the smoke test signs in as the seeded System Admin,
creates a Viewer through the admin API, then signs in as the Viewer and checks
that `/users` is denied while the shell and the Assets link stay available.

## Required local services

- PostgreSQL with PostGIS running locally (TDR-008).
- The backend migrations applied and the seed run at least once:
  - `yarn --cwd backend migration:run`
  - `yarn --cwd backend seed`
- Ports `3000` (API) and `5173` (frontend) free, or already serving the apps.
  Playwright starts both with `yarn --cwd backend start` and
  `yarn --cwd frontend dev` and reuses an already running instance locally.

## Credentials

The runner loads `backend/.env` and then `e2e/.env` (see `e2e/.env.example`).
No credentials are committed.

- `E2E_ADMIN_EMAIL` — defaults to `SEED_ADMIN_EMAIL`.
- `E2E_ADMIN_PASSWORD` — the admin password the smoke test wants to use. It
  must differ from `SEED_ADMIN_PASSWORD`. When it is not set, the runner uses
  `${SEED_ADMIN_PASSWORD}-e2e`.
- On a freshly seeded database the admin still has `mustChangePassword = true`
  ([PRD-035](../SDD/prds/PRD-035-forced-initial-password-change.md)); the smoke
  test completes that forced change to `E2E_ADMIN_PASSWORD` before continuing.
  Later runs sign in with `E2E_ADMIN_PASSWORD` directly.
- The Viewer is generated per run (`e2e-viewer-…@example.com`) and deleted in a
  `finally` block with the admin session captured at the start.

Optional overrides: `E2E_APP_URL`, `E2E_API_URL`, `E2E_APP_ORIGIN`.

## Shared support

`e2e/support/` holds the helpers every spec uses:

- `useEnglish(page)` in `test.beforeEach` pins the saved language so English
  accessible names are stable.
- `signIn`, `signInAsAdmin`, and `signOut` drive the real login and account
  menu; `completeForcedChangeIfShown` handles a freshly seeded admin.
- `api(page)` calls the backend with the browser session cookie and the
  required `Origin` header. `createAsset` sends the multipart photo and
  location; `getAssets(search)` finds a created record.
- `uniqueName`/`uniqueEmail` and `photoFile()` keep each run's data distinct.
- `createCleanup()` tracks temporary IDs and `cleanup.run(page)` deletes them
  in `finally` (assets, then categories, then users), re-authenticating as the
  admin first so it also works after a Viewer session.

```ts
test('example', async ({ page }) => {
  const cleanup = createCleanup();

  try {
    await useEnglish(page);
    // ... arrange and assert
  } finally {
    await cleanup.run(page);
  }
});
```

## Running

From the repository root:

```bash
yarn playwright install chromium   # once per machine
yarn test:e2e                      # or: yarn test:e2e:ui
```

Artifacts go to `e2e/test-results/` and `e2e/playwright-report/`, both ignored
by `e2e/.gitignore`.
