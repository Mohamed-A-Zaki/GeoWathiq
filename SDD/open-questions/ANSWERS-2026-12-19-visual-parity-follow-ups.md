# Owner answer - TASK-035 visual parity follow-up tasks - 2026-12-19

- **Status:** Recorded
- **Date:** 2026-12-19
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Written choice answers in the OpenCode session (structured choice prompts)
- **Related:** [Tasks](../tasks/README.md), [TASK-035](../tasks/TASK-035-global-visual-check.md), [TASK-043](../tasks/TASK-043-asset-form-registration-date-hint.md), [TASK-044](../tasks/TASK-044-mobile-page-header-action-wrap.md), [TASK-045](../tasks/TASK-045-mobile-topbar-user-chip.md), [TASK-035](../tasks/TASK-035-global-visual-check.md) visual-parity evidence (removed 2026-12-27 under [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md)), [components.md](../design-system/components.md), [DS-040](../design-system/README.md#ds-040)
- **Baseline:** v2

## Questions

1. **[TASK-043](../tasks/TASK-043-asset-form-registration-date-hint.md) (finding F-01):** Should the create-mode asset form Registration date read-only field show the prototype hint text instead of `-` (recommended option A), or be recorded as an accepted deviation (option B)?
2. **[TASK-044](../tasks/TASK-044-mobile-page-header-action-wrap.md) (finding F-02):** Should the shared mobile page header wrap the Add action onto its own row below the title and subtitle on Categories and Accounts like the prototype (recommended option A), or keep the single-row mobile header as an accepted deviation (option B)?
3. **[TASK-045](../tasks/TASK-045-mobile-topbar-user-chip.md) (finding F-03):** Should `components.md` be aligned with the prototype (whole user chip hidden at ≤640px) and the whole chip hidden at mobile (recommended option A), or keep the avatar-only mobile chip per the existing `components.md` wording as an accepted deviation (option B)?
4. **Create-mode asset number (`AST-000000`):** The app shows `-` plus helper text per [DS-040](../design-system/README.md#ds-040); should that stay as is (recommended), be added to [TASK-043](../tasks/TASK-043-asset-form-registration-date-hint.md), or not be decided?

## Options offered and your choice

### Q1 - TASK-043 (F-01, asset form Registration date hint)

| # | Option | Your choice |
|---|---|---|
| A | Create and implement this Fix task to show the prototype hint in the create-mode Registration date field, then recapture the asset-form cell (Recommended) | x |
| B | Record the difference as an accepted deviation from [DS-040](../design-system/README.md#ds-040) and leave the form unchanged | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-19. [TASK-043](../tasks/TASK-043-asset-form-registration-date-hint.md) is approved and Ready.

### Q2 - TASK-044 (F-02, mobile page-header action wrapping)

| # | Option | Your choice |
|---|---|---|
| A | Create and implement this Fix task so mobile page headers wrap the Add action below the title/subtitle like the prototype, then recapture the categories and accounts cells (Recommended) | x |
| B | Record the current single-row mobile header as an accepted deviation from [DS-040](../design-system/README.md#ds-040) | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-19. [TASK-044](../tasks/TASK-044-mobile-page-header-action-wrap.md) is approved and Ready.

### Q3 - TASK-045 (F-03, mobile topbar user chip)

| # | Option | Your choice |
|---|---|---|
| A | Align `components.md` to the prototype ("user chip hidden <=640px") through `task-planner`, create and implement this Fix task to hide the whole chip at mobile, then recapture the authenticated cells (Recommended) | x |
| B | Keep the current avatar-only mobile chip per the existing `components.md` wording and record this as an accepted prototype deviation | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-19. [components.md](../design-system/components.md) Shell topbar user-chip wording is aligned to the prototype before implementation, and [TASK-045](../tasks/TASK-045-mobile-topbar-user-chip.md) is approved and Ready.

### Q4 - Create-mode asset number (`AST-000000`)

| # | Option | Your choice |
|---|---|---|
| A | Leave the create-mode asset number as `-` plus helper text per [DS-040](../design-system/README.md#ds-040) (Recommended) | x |
| B | Expand [TASK-043](../tasks/TASK-043-asset-form-registration-date-hint.md) to also show `AST-000000` in create mode | |
| C | Not decided yet | |

**Outcome:** Option A chosen by the technical owner in writing on 2026-12-19. The prototype `AST-000000` remains an accepted sample-value difference (evidence `A-04`); [TASK-043](../tasks/TASK-043-asset-form-registration-date-hint.md) covers only the registration-date hint.

## Spec changes recorded

- [components.md](../design-system/components.md) Shell topbar now records that the whole user chip is hidden at ≤640px (topbar keeps brand, language switch, and logout), aligning the component wording with the approved prototype under [DS-040](../design-system/README.md#ds-040) and the owner's written answer above.
