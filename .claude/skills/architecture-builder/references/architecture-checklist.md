# Architecture topic checklist

Use this to find structure rules nobody decided yet. Skip topics that clearly do not apply; list them as deferred only if they will matter later. Always follow the conventions of the frameworks chosen in the Approved TDRs.

## 1. Repository and top-level layout
- Single repo or monorepo; where apps, packages, docs, scripts, config, and infrastructure live.
- Source root name; separation of source, assets, and generated files; under a no-testing TDR, no test folders or test files exist.
- Where the spec files live (`SDD/prds/`, `SDD/tdrs/`, `SDD/DATABASE.md`, `SDD/design-system/`, `SDD/ARCHITECTURE.md`, `SDD/tasks/`) and how they link to code.

## 2. Organization principle
- By feature (vertical slices), by layer (horizontal), or hybrid. Where shared code lives.
- How business domains from the PRDs map to modules (e.g. accounts, catalog, loans, admin) and to table/collection groups in `SDD/DATABASE.md`. Record the mapping as the domain map; a name that differs between specs is a question.
- Rule for when code may be promoted to shared (e.g. used by more than one feature).

## 3. Layers and dependency direction
- The layers that exist (e.g. UI, application/service, domain, data access, infrastructure) and their purpose.
- The allowed dependency matrix: which layer or module may import which. Forbidden directions. No cycles.
- Whether features may import each other; if yes, only through public entry points.
- Where business rules live and where they must not (e.g. never in UI components).

## 4. Module / feature anatomy
- The standard internal structure of one feature or module (e.g. components, hooks, services, schemas, types; tests only when an approved TDR allows automated tests).
- What is public (exported entry point) and what is private to the module.
- Barrel / index file policy and its limits.

## 5. Naming conventions
- Folders (case style, singular/plural), files per kind (component, hook, service, controller, schema, DTO, type, constant), and suffix patterns.
- Identifiers: components, functions, constants, types/interfaces, enums, environment variables.
- Data and API naming: database tables/columns, API routes, query keys, event names.
- Story/fixture/mock naming where used; test file naming and location only when an approved TDR allows automated tests, otherwise state that no test files are placed.
- Path aliases and import style/order.

## 6. Cross-cutting concerns
- Configuration and environment variables (where read, how validated, never read elsewhere).
- Error handling (error types, where mapped to responses), logging, and observability hooks.
- Auth and permissions (where checks live; guards, middleware, route protection).
- i18n / RTL resources and formatting helpers; shared validation; shared types and constants.
- Rule for `utils`/`helpers`/`common` folders (avoid dumping grounds; require a clear name and owner).

## 7. Data flow
- The request or interaction path end to end (e.g. UI → API client → server controller → service → repository → database).
- Where DTOs, mapping, and validation happen at each boundary.
- Frontend: where server state, client state, forms, and routing live.

## 7b. Data layer (from `SDD/DATABASE.md`)
- Where entities/models/schemas live per table group; where repositories or queries live; who may call them.
- Where each business rule is enforced (database, data layer, service, UI) and which layer owns validation when a rule is enforced in more than one place.
- Where migrations and seed data live, who runs them, and whether generated artifacts are committed.
- DTO and mapping location between the data layer and the API/UI.

## 7c. UI and design system (from `SDD/design-system/`)
- Where tokens and theme config live, as required by the framework mapping and the TDR-chosen UI/styling stack.
- Component layering: primitives, composed components, feature components; which layer may import which; where shared UI lives.
- Where icons, fonts, and static assets live; where global styles live.
- Where RTL/i18n resources and direction helpers live; how components access them.
- How component names in the design system map to file and folder names.

## 7d. Cross-spec consistency (always run)
- PRD domains vs table groups vs proposed modules: same names, same grouping.
- `SDD/DATABASE.md` enforcement locations vs the proposed layers.
- Design-system framework mapping vs TDR UI/styling choices vs proposed placement.
- Anything one spec calls X and another calls Y.

## 8. Verification layout
- If an approved TDR allows automated tests: colocated vs separate test folders; what each layer's tests cover; naming; shared test utilities and fixtures.
- If an approved TDR removes automated testing: state that no test folders, test files, fixtures, harnesses, test-only scripts, test-only dependencies, or test configs exist; verification uses production builds, type checks, ESLint, Prettier where configured, the SDD checker for specs/docs, and concise manual/runtime checks recorded in the task Implementation record.

## 9. Tooling and configuration files
- Where tool configs live (lint, format, build, CI); scripts folder; generated code location and whether it is committed.

## 10. Enforcement
- How dependency and naming rules are checked: lint/boundary rules, structure checks, builds/type checks, manual verification checklists (not tests when a no-testing TDR applies), CI steps, CODEOWNERS, PR checklist. Only name tools that an Approved TDR chose.

## 11. Growth and change
- When to split a module, when to extract a package, when to promote code to shared, and how structure changes are recorded (new ARCH rule, superseding the old one).

## 12. Onboarding aids
- A "where does X go?" cheat sheet and a short glossary.
