# Technical decision checklist

Use this to find decisions the user did not mention. Skip categories that clearly do not apply; list them as Deferred only if they will matter later.

## Architecture and structure
- Overall style (monolith, modular monolith, separate frontend/backend, serverless) and why.
- Repository layout (single repo, monorepo, separate repos) and module boundaries.
- Rendering model for web UIs (SPA, SSR, static, hybrid) and routing approach.

## Frontend
- Language and framework; UI component library; styling approach.
- State and data-fetching strategy; forms and validation.
- Internationalization, RTL/Arabic support, accessibility baseline, browser support.

## Backend
- Language, runtime, framework; project structure and layering.
- API style (REST, GraphQL, RPC) and versioning; error format; pagination.
- Input validation and where business rules are enforced.

## Data
- Database engine and why (relational vs document, etc.).
- Schema migrations tool and process; ORM or query builder.
- Transactions and concurrency for contested resources (e.g. the last available unit).
- Representation of money (integer minor units vs decimals) and of dates/times (UTC storage, time zone for "day" boundaries).
- Soft delete vs hard delete; history/audit storage; backups and retention.

## Auth and security
- Authentication mechanism (sessions, tokens, third-party) and session lifetime.
- Password hashing, password reset flow, rate limiting, brute-force protection.
- Authorization model for roles; where it is enforced.
- Secrets management, CORS, CSRF/XSS protections, security headers, dependency scanning.

## Background work and time
- How scheduled jobs are run (overdue calculations, reminders) or whether values are computed on read.
- Email/notification delivery provider and failure handling.

## Quality
- Verification/testing strategy: automated tests (unit, integration, end-to-end, coverage) or a no-automated-testing policy with production builds, type checks, lint/format, and documented manual/runtime checks; what must be covered and how evidence is recorded.
- Linting, formatting, type checking; commit conventions; code review rules.

## Delivery and operations
- Environments (local, staging, production) and configuration.
- Hosting/platform, domain, TLS; CI/CD pipeline and branching strategy.
- Logging, monitoring, error tracking, health checks; backup and restore.
- Local development setup and onboarding steps.

## Non-functional targets
- Expected users, data volume, response-time goals, availability target, cost ceiling.
