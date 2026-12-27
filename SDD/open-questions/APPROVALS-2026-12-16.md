# Stage approval record — 2026-12-16

This record captures the owner's written stage approvals and implementation notes. A stage approval is separate from the individual answers in [ANSWERS-2026-12-15.md](ANSWERS-2026-12-15.md) and [ANSWERS-2026-12-16.md](ANSWERS-2026-12-16.md).

## Business Analysis stage

| Stage | Decision | Approved by | Role | Date | Channel / evidence |
|---|---|---|---|---|---|
| Business Analysis | **Approved** | Business owner (delivered by the project owner in the OpenCode session) | Business owner | 2026-12-16 | Written chat message in the OpenCode session |

The Business Analysis package is [BUSINESS-ANALYSIS.md](../BUSINESS-ANALYSIS.md). The approval applies to the v2 baseline at commit `370b63a` and the 42 approved PRDs listed in [prds/README.md](../prds/README.md), subject to the implementation notes below.

### Owner implementation notes recorded with the approval

These notes are written owner directions. They do not create new business scope; they correct and complete the implementation baseline.

| Note | Direction | Where carried |
|---|---|---|
| N-01 | **Separate account-data editing from password reset.** Normal edits to account data do not require setting a new password. Password reset is a separate action. | [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-022](../engineering-plan/PROJECT-TECHNICAL-SPEC.md#validation-and-input-limits) |
| N-02 | **Add input limits for usernames and category names** in the appropriate decisions before implementation. | [Project Technical Specification](../engineering-plan/PROJECT-TECHNICAL-SPEC.md#validation-and-input-limits), [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), [DATABASE.md](../DATABASE.md) |
| N-03 | **Align approval rules in skills and workflows with the Process.** Stage approvals replace per-question/per-routine approvals. Keep Product Design independent, allow engineering studies in parallel with visual review, preserve traceability/reuse, and continue measurement. | [PROCESS.md](../PROCESS.md), [AGENTS.md](../../AGENTS.md), skills updates |

No business question was reopened. The Business Analysis stage does not need to be re-submitted unless a major new business change is requested (owner direction on approval handling).

## Engineering Planning & Technical Specifications stage

| Stage | Decision | Approved by | Role | Date | Channel / evidence |
|---|---|---|---|---|---|
| Engineering Planning & Technical Specifications | **Approved** | Technical owner (project owner in the OpenCode session) | Technical owner | 2026-12-16 | Written direction and answers in the OpenCode session |

The approval covers:

- technical decisions [TDR-001](../tdrs/TDR-001-typescript.md) to [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md) ([tdrs/README.md](../tdrs/README.md));
- database design [DATABASE.md](../DATABASE.md), decisions [DB-001](../DATABASE.md#db-001) to [DB-018](../DATABASE.md#db-018);
- architecture [ARCHITECTURE.md](../ARCHITECTURE.md), decisions [ARCH-001](../ARCHITECTURE.md#arch-001) to [ARCH-044](../ARCHITECTURE.md#arch-044);
- the Engineering Planning package in [SDD/engineering-plan/](../engineering-plan/README.md): [PROJECT-TECHNICAL-SPEC.md](../engineering-plan/PROJECT-TECHNICAL-SPEC.md), [TECH-SPEC-FEAT-001.md](../engineering-plan/TECH-SPEC-FEAT-001.md) to [TECH-SPEC-FEAT-004.md](../engineering-plan/TECH-SPEC-FEAT-004.md), [IMPACT-ANALYSIS.md](../engineering-plan/IMPACT-ANALYSIS.md), `TEST-CONDITIONS.md` (removed 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)), [DELIVERY-AND-OPERATIONS.md](../engineering-plan/DELIVERY-AND-OPERATIONS.md), [ESTIMATES.md](../engineering-plan/ESTIMATES.md), and [MEASUREMENT.md](../engineering-plan/MEASUREMENT.md).

### Recorded technical-owner directions and answers

| Item | Written direction / answer | Where carried |
|---|---|---|
| Technical baseline | Use the v1-baseline technical designs and choose Option A, adapted only where the approved v2 PRDs require an adjustment. | [TDR-001](../tdrs/TDR-001-typescript.md) to [TDR-022](../tdrs/TDR-022-validation-and-input-limits.md), DATABASE.md, ARCHITECTURE.md, engineering-plan package |
| [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md) ([PRD-010](../prds/PRD-010-session-duration.md) session duration) | **"الخيار A — جلسة منتهية (موصى به)"** — stateless JWT in an HttpOnly cookie with per-request account/role lookup, 30-minute idle timeout and 8-hour absolute lifetime, configurable by environment. Option B (v1 long-lived JWT until logout) is replaced. | [TDR-014](../tdrs/TDR-014-stateless-jwt-cookie.md), [ARCHITECTURE.md](../ARCHITECTURE.md) |
| Stage scope | This approval is for Engineering Planning & Technical Specifications only. Product Design is a separate stage; input limits and other engineering defaults do not approve Product Design or any DS decision. Task execution remains gated by each task's planning decision and its dependencies; Product Design and the DS decisions were approved separately in the Product Design stage recorded below. | [Product Design](../product-design/README.md), [design system](../design-system/README.md), [Tasks](../tasks/README.md) |

The approval does not mark Product Design or any [DS-001](../design-system/README.md#ds-001) to [DS-039](../design-system/README.md#ds-039) decision `Approved`; those were approved separately in the Product Design stage recorded below. No application code change is made by this approval. Measurement actuals remain `not available` until real values are captured; no values are fabricated.

## Product Design stage

| Stage | Decision | Approved by | Role | Date | Channel / evidence |
|---|---|---|---|---|---|
| Product Design | **Approved** | Client / business owner (delivered by the project owner in the OpenCode session) | Client / business owner | 2026-12-16 | Written chat message in the OpenCode session |

The business owner approved the [Product Design package](../product-design/README.md), its [interactive prototype](../product-design/prototype/geo-wathiq-v2-prototype.html), and all 39 design-system decisions ([design-system/README.md](../design-system/README.md), [DS-001](../design-system/README.md#ds-001) to [DS-039](../design-system/README.md#ds-039)) as proposed. The exact written direction was:

> "الحاجة التانية أنا عايز أعمل أبروف على البرودكت ديزاين وديزاين سيستم."

This approval covers tokens, colors, typography, spacing and layout, shape and elevation, motion, iconography, components, accessibility, RTL/i18n, and framework mapping as recorded in the [design system](../design-system/README.md) and [tokens.md](../design-system/tokens.md). It is the independent visual stage after the [Business Analysis approval](#business-analysis-stage) and is recorded separately from the [Engineering Planning & Technical Specifications approval](#engineering-planning--technical-specifications-stage) above. It does not make any task `Ready` or change application code; every task still requires its own written Q1 task-planning answer and Done dependencies before it can start.

## Next stage gates

| Stage | Status | Review package |
|---|---|---|
| Business Analysis | Approved 2026-12-16 | [BUSINESS-ANALYSIS.md](../BUSINESS-ANALYSIS.md), [prds/README.md](../prds/README.md) |
| Product Design | Approved 2026-12-16 | [SDD/product-design/README.md](../product-design/README.md), [design-system/README.md](../design-system/README.md) |
| Engineering Planning & Technical Specifications | Approved 2026-12-16 | [SDD/engineering-plan/README.md](../engineering-plan/README.md), [tdrs/README.md](../tdrs/README.md), [DATABASE.md](../DATABASE.md), [ARCHITECTURE.md](../ARCHITECTURE.md) |
| Implementation | Not started; every task is `Not approved` pending its own written Q1 task-planning answer and Done dependencies; requires `Ready` tasks | [SDD/tasks/README.md](../tasks/README.md) |
