# TDR-007: Backend on NestJS v12

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** None

## Context
The backend serves a REST API for an internal government asset registry. The user chose NestJS v12 with TypeScript. The framework should provide structure (modules, dependency injection, validation, guards) suitable for role-based access control and a clear codebase.

## Options offered and your choice
Provided by the user; no options were offered.

## Decision
The backend is built with NestJS v12 on Node.js, in TypeScript, using its module/controller/service structure, guards for authorization, and pipes for validation. NestJS uses the latest stable v12 at project start, pinned in the lockfile.

## Options considered
### Option A: NestJS v12 (chosen)
- Pros: opinionated structure, dependency injection, guards/interceptors/pipes, first-class TypeScript, good fit for role-based access ([PRD-001](../prds/PRD-001-user-roles-and-permissions.md), [PRD-007](../prds/PRD-007-unauthorized-access-handling.md)).
- Cons: heavier framework and boilerplate than a minimal server; learning curve for its conventions.
### Option B: Express (minimal)
- Pros: small and flexible.
- Cons: no built-in structure; validation, DI, and guards must be assembled manually.
- Why not: more glue code and less consistency for a multi-module app.
### Option C: Fastify (minimal)
- Pros: high performance, lightweight.
- Cons: same structural gaps as Express for this project's needs.
- Why not: NestJS provides the structure the user chose.

## Consequences
- Positive: consistent module boundaries and reusable cross-cutting concerns (auth, validation, errors).
- Negative / trade-offs we accept: more boilerplate; framework conventions must be followed.
- Follow-ups: module layout and dependency rules defined in `SDD/ARCHITECTURE.md`.

## Verification
The backend boots as a NestJS app, exposes a health endpoint, and an authorized vs unauthorized request behaves per [PRD-007](../prds/PRD-007-unauthorized-access-handling.md) through a guard.

## Revisit when
Framework overhead becomes limiting, or a required capability is not supported.
