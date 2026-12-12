# TASK-060: Reusable form controls, required marker, and focus indicator

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-001](../features/FEAT-001-foundation-access.md)
- **Kind:** Refactor
- **Depends on:** [TASK-057](TASK-057-select-menu-placement-direction.md)
- **Blocked by:** None
- **Sources:** [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [DS-016](../design-system/README.md#ds-016), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-024](../design-system/README.md#ds-024), [ARCH-022](../ARCHITECTURE.md#arch-022)
- **Touches:** `frontend/src/styles/globals.css`, `frontend/src/shared/ui/form.tsx`, `frontend/src/shared/ui/field.tsx`, `frontend/src/shared/ui/input.tsx`, `frontend/src/shared/ui/textarea.tsx`, `frontend/src/shared/ui/select.tsx`, `frontend/src/shared/ui/button.tsx`, `frontend/src/shared/components/asset-filter-bar.tsx`, `frontend/src/features/assets/components/AssetForm.tsx`, `frontend/src/features/assets/components/AssetLocationPicker.tsx`, `frontend/src/features/auth/pages/LoginPage.tsx`, `frontend/src/features/auth/pages/ChangePasswordPage.tsx`, `frontend/src/features/users/components/CreateUserDialog.tsx`, `frontend/src/features/users/components/EditUserDialog.tsx`, `frontend/src/features/users/components/ResetPasswordDialog.tsx`, `frontend/src/features/categories/components/CategoryDialog.tsx`
- **Thread:** None
- **Issue:** [#66](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/66)

## What
Every form field uses one shared field/label component, every required field shows the same asterisk, all controls inherit the application direction, and the focus indicator is a border/inset highlight instead of an external halo.

**Out of scope:** changing validation rules, field names, translations, layouts, or the select menu placement (owned by [TASK-057](TASK-057-select-menu-placement-direction.md)); the file upload (owned by [TASK-061](TASK-061-reusable-file-upload.md)).

## Why
The labels and required asterisks are copy-pasted in each screen, so required fields are inconsistent (some show `*`, some do not), and controls are assembled ad hoc. [DS-016](../design-system/README.md#ds-016) defines one Form field, and [DS-018](../design-system/README.md#ds-018) requires direction to follow the active language. The global `:focus-visible` outline in `globals.css` draws an external halo around inputs; the user rejected that halo but not keyboard accessibility, so [DS-024](../design-system/README.md#ds-024) replaces it with a border/inset indicator.

## How
1. Create `frontend/src/shared/ui/field.tsx` exporting `RequiredMark` (an `aria-hidden` `*`) and `FieldLabel` (a `Label` that renders `RequiredMark` when `required` is true), plus a `Field` wrapper that lays out label, control, description, and error outside react-hook-form.
2. In `form.tsx`, make `FormLabel` accept `required?: boolean` and render `RequiredMark`; keep the accessible name unchanged (star is `aria-hidden`).
3. Update every required label to pass `required` (login email/password, change-password new/confirm, create/edit user name/email/role, reset/create password, category name, asset name/category/status). Leave optional fields without it.
4. In `AssetLocationPicker.tsx`, use `RequiredMark` instead of the inline star.
5. In `globals.css`, replace the external `:focus-visible` outline with a 2px inset outline (`outline-offset: -2px`) so no halo is drawn outside an element; keep the focus colour token. Ensure inputs/selects/textarea keep their `focus-visible` border colour.
6. In `AssetFilterBar.tsx`, use `FieldLabel`/`Field` for the search, category, and status fields instead of raw `Label`.
7. Remove hard-coded `dir="ltr"` from editable fields where it is not a numeric/data token.
8. Run `tsc -b --noEmit` and `vitest run`; fix any accessible-name regressions (the star is `aria-hidden`, so names stay the same).

## Acceptance criteria
- **Given** a required field on any screen (login, users, categories, asset form), **When** it renders, **Then** its label shows the same `*` marker and the accessible name excludes it.
- **Given** an optional field, **When** it renders, **Then** it shows no `*`.
- **Given** Arabic is active, **When** a field or filter renders, **Then** its direction is `rtl`; in English it is `ltr`.
- **Given** a focused input, select, button, or link, **When** `:focus-visible` applies, **Then** the indicator is drawn inside the element (no external halo) and remains visible.
- **Given** the frontend, **When** `tsc -b --noEmit` and `vitest run` execute, **Then** they pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** How should the focus indicator be drawn after the halo is removed?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Inset/border emphasis (no external halo), keeps WCAG focus visible | ✅ | ✅ |
| B | Remove all focus feedback | | |
| C | Keep the external halo | | |

**Outcome:** Approved: option A (recorded as [DS-024](../design-system/README.md#ds-024)).

## Implementation record

### Result
Added `FieldLabel`/`RequiredMark`/`Field`, supported `required` on `FormLabel`, applied it across auth, users, categories, the asset form, the location picker, and the filter bar, and replaced the external focus halo with an inset outline ([DS-024](../design-system/README.md#ds-024)).

### Verification
| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `vitest run` (frontend, 95 tests) | Pass |
| `npm run build` | Pass |

## Spec changes
- Added [DS-024](../design-system/README.md#ds-024): focus indicator is a border/inset highlight, not an external halo.
