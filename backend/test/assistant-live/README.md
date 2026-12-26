# Live assistant verification

This opt-in Jest suite starts the built Nest application on a random loopback port and uses the real tools, PostgreSQL and Groq Cloud. The default Jest and Playwright runs exclude live cases.

## Prepare

1. Use a disposable PostgreSQL database with PostGIS and pg_trgm. Its name must end in `_test`. Set `TEST_DATABASE_URL` and `DATABASE_URL` to that same database in the test shell. Never use production data. Set separate writable `LOG_DIR` and `UPLOADS_DIR`.
2. Set `DEMO_PASSWORD` for the seeded accounts and configure the development environment as described in the [runbook](../../../docs/operations/local-trial-runbook.md). The default test administrator is `admin.01`. Supply `E2E_ADMIN_USERNAME` and `E2E_ADMIN_PASSWORD` together when overriding the login.
3. The owner supplies the secret `GROQ_API_KEY` in untracked `backend/.env`. Never print it, commit it or pass it to frontend code. The default model is `openai/gpt-oss-120b` at `https://api.groq.com/openai/v1`. Network access and available quota are required. There is no fallback model or OpenCode dependency.
4. From the repository root, build and initialize the empty database once.

```sh
yarn --cwd backend build
yarn --cwd backend migration:run
yarn --cwd backend seed:demo
```

## Run

```sh
yarn --cwd backend test:assistant:live
yarn test:e2e:assistant:live
```

Run these sequentially. The [browser suite](../../../e2e/README.md) needs the same isolated stack. Check the frontend API base before reusing running servers. To pace requests on a constrained account, set `ASSISTANT_LIVE_INTERVAL_MS=42000` in the test shell. This sets a minimum interval between turn starts within each worker. It neither changes application latency nor retries failed requests.

Each run uses unique test users and removes their chats, memory and test category before deactivating the users and closing Nest. Dispose of the test database after checking teardown. Missing prerequisites and provider errors fail the run. Record the model, date, command, counts, HTTP status when available and incomplete scenarios in [TASK-091](../../../SDD/tasks/TASK-091-assistant-live-model-tests-local-serve.md). Never include raw provider payloads or credentials.

See [TDR-040](../../../SDD/tdrs/TDR-040-assistant-groq-direct-openai-compatible-runtime.md), [TDR-043](../../../SDD/tdrs/TDR-043-assistant-live-model-testing-groq-direct.md) and [ARCH-075](../../../SDD/ARCHITECTURE.md#arch-075).
