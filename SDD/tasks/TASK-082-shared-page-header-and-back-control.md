# TASK-082: The asset create and edit pages use a shared page header with an icon-only back control

- **Status:** Done
- **Date:** 2026-12-13
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Build
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-005](../prds/PRD-005-responsive-web-access.md), [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-017](../prds/PRD-017-asset-number-generation.md), [DS-016](../design-system/README.md#ds-016), [DS-017](../design-system/README.md#ds-017), [DS-018](../design-system/README.md#ds-018), [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027), [ARCH-022](../ARCHITECTURE.md#arch-022), [ARCH-023](../ARCHITECTURE.md#arch-023)
- **Touches:** `frontend/src/shared/components/page-header.tsx`, `frontend/src/shared/components/page-header.test.tsx`, `frontend/src/features/assets/pages/AssetFormPage.tsx`, `frontend/src/features/assets/pages/AssetFormPage.test.tsx`
- **Thread:** None
- **Issue:** [#88](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/88)

## What
The asset create and edit pages use one shared page header with an icon-only back control, the title and subtitle, and no text back link.

**Out of scope:** the list-page headers (their title rows stay as they are), the unauthorized-page back link, the asset form's save action (it stays in the form footer), and the asset/category action icons ([TASK-083](TASK-083-save-and-delete-icons-assets.md)).

## Why
[DS-026](../design-system/README.md#ds-026) requires a shared page header for detail and form pages that have a parent: an icon-only back control on the inline-start, the title and subtitle, and an optional primary action on the inline-end. The asset create and edit pages currently stack a text "Back to assets" link above the title, which differs from the Approved pattern and takes a full line on mobile ([PRD-005](../prds/PRD-005-responsive-web-access.md)). [DS-018](../design-system/README.md#ds-018) mirrors the back arrow with the page direction, and [DS-017](../design-system/README.md#ds-017) requires the icon-only control to keep a clear accessible name.

## How
1. Create `frontend/src/shared/components/page-header.tsx` with two exports:
   - `PageHeaderBack({ to, label })`: a `Button asChild variant="ghost" size="icon-sm"` wrapping a react-router `Link` to `to` with `aria-label={label}`. Render `ArrowLeft` when `getCurrentLanguage()` is not `ar` and `ArrowRight` when it is, with `aria-hidden="true"` and the Button's default icon size.
   - `PageHeader({ title, subtitle?, backTo?, backLabel?, action? })`: a `flex flex-wrap items-start gap-3` row. When `backTo` and `backLabel` are set, render `PageHeaderBack` as the first child with `shrink-0`; render the title (`h1.text-2xl.font-semibold`) and optional subtitle (`p.text-muted-foreground`) in a `min-w-0 flex-1` column; render an optional `action` in a `shrink-0` inline-end slot. Keep logical order so RTL mirrors the back control and action automatically.
2. In `frontend/src/features/assets/pages/AssetFormPage.tsx`, replace the `AssetFormLayout` header block with `PageHeader` using `title`, `subtitle`, `backTo="/assets"`, and `backLabel={t('form.back')}`. Pass the existing `form.create.title`, `form.create.subtitle`, `form.edit.title`, and `form.edit.subtitle` values unchanged.
3. Replace the edit-error fallback's text back link with `PageHeaderBack to="/assets" label={t('form.back')}`. Do not add a second `h1` to the fallback.
4. Remove the now-unused `Link` import from `AssetFormPage.tsx` if `PageHeader` is the only link consumer.
5. Add `frontend/src/shared/components/page-header.test.tsx`: render `PageHeader` with a title, subtitle, `backTo="/assets"`, and `backLabel="Back to assets"` inside `MemoryRouter` and `I18nextProvider`; assert one level-1 heading, the subtitle text, a link named "Back to assets" with `href="/assets"`, an `svg` with `lucide-arrow-left`, and no visible text node "Back to assets". Switch the language to Arabic and assert the arrow becomes `lucide-arrow-right`.
6. Extend `frontend/src/features/assets/pages/AssetFormPage.test.tsx` to assert the create page renders a link named "Back to assets" with `href="/assets"` and that the icon-only control contains an `svg`.
7. Run the frontend type check, lint, format check, and test suite.

## Acceptance criteria
- **Given** the asset create page, **When** it renders, **Then** the header shows an icon-only back control on the inline-start, the title, and the subtitle in one wrapping row.
- **Given** the asset edit page, **When** it renders, **Then** it uses the same header with the edit title and subtitle and the same back control.
- **Given** the back control, **When** it is focused or read by assistive technology, **Then** its name is "Back to assets" and it links to `/assets`.
- **Given** the icon-only control, **When** the page renders, **Then** no visible "Back to assets" text is shown outside the accessible name.
- **Given** English, **When** the header renders, **Then** the arrow points left; **Given** Arabic, **Then** it points right.
- **Given** the asset edit load error, **When** the fallback renders, **Then** it shows the same back control and still has no duplicate heading.
- **Given** the change is complete, **When** type check, lint, format check, and tests run, **Then** they all pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
Fully determined by the Approved specs listed in Sources; no options were offered. The shared-header shape, the icon-only back control, and the RTL arrow direction are the Approved [DS-026](../design-system/README.md#ds-026), [DS-027](../design-system/README.md#ds-027), and [DS-018](../design-system/README.md#ds-018) values.

## Spec changes
None.

## Implementation record

- **Started:** 2026-12-13
- **Finished:** 2026-12-13
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/components/page-header.tsx | Created | `PageHeaderBack` and `PageHeader` (How step 1) |
| frontend/src/shared/components/page-header.test.tsx | Created | Heading, subtitle, icon-only link, and RTL arrow tests (How step 5) |
| frontend/src/features/assets/pages/AssetFormPage.tsx | Modified | Uses `PageHeader` on create/edit; `PageHeaderBack` on the edit load error; drops `Link` (How steps 2-4) |
| frontend/src/features/assets/pages/AssetFormPage.test.tsx | Modified | Create/edit header and edit load-error back-control tests (How step 6) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | Given the asset create page, When it renders, Then the header shows an icon-only back control on the inline-start, the title, and the subtitle in one wrapping row. | `AssetFormPage.test.tsx > shows the page header with an icon-only back control on create`; `page-header.test.tsx` asserts the `flex flex-wrap` header; browser check at 1200x800: back and title share a row, back on the inline-start, title "Add asset" and subtitle present. | Pass |
| 2 | Given the asset edit page, When it renders, Then it uses the same header with the edit title and subtitle and the same back control. | `AssetFormPage.test.tsx > edits an asset...` asserts the level-1 heading "Edit asset" and the edit subtitle; the shared `PageHeader` renders the same back control. | Pass |
| 3 | Given the back control, When it is focused or read by assistive technology, Then its name is "Back to assets" and it links to `/assets`. | `page-header.test.tsx` and `AssetFormPage.test.tsx` query `getByRole('link', { name: 'Back to assets' })` and assert `href="/assets"`; browser check shows the same accessible name. | Pass |
| 4 | Given the icon-only control, When the page renders, Then no visible "Back to assets" text is shown outside the accessible name. | `page-header.test.tsx` and the create test assert `link.textContent === ''` and `queryByText('Back to assets')` is null; browser check reports `linkText: ""`. | Pass |
| 5 | Given English, When the header renders, Then the arrow points left; Given Arabic, Then it points right. | `page-header.test.tsx > mirrors the back arrow in Arabic`; browser check: English `lucide-arrow-left`, Arabic `lucide-arrow-right`, with the Arabic label. | Pass |
| 6 | Given the asset edit load error, When the fallback renders, Then it shows the same back control and still has no duplicate heading. | `AssetFormPage.test.tsx > keeps the icon-only back control on the edit load error`: link named "Back to assets" with `href="/assets"`, an `svg`, and zero level-1 headings. | Pass |
| 7 | Given the change is complete, When type check, lint, format check, and tests run, Then they all pass. | Commands below. | Pass |

Commands run: `yarn typecheck` (pass), `yarn lint` (pass), `yarn format:check` (pass), `yarn test` (21 files, 125 tests passed), `yarn build` (pass; pre-existing chunk-size warning only); focused `yarn test page-header AssetFormPage` after the final spacing tweak (2 files, 10 tests passed).

### Deviations
- `PageHeaderBack` calls `useTranslation()` and carries `'use no memo'` so the arrow re-evaluates on language change, matching the existing `LanguageSwitch` pattern; the How named only `getCurrentLanguage()`.
- In the edit load-error fallback the back control sits above the alert, where the page header would be, instead of at the old text link's position below the alert; no heading was added.
- Added the edit header assertions and the edit load-error test beyond the create-page assertion in How step 6, to prove criteria 2 and 6. The title column keeps the old `gap-1` spacing inside the `space.1`-`space.3` range from [DS-026](../design-system/README.md#ds-026).

### Follow-ups
- None.
