# TASK-058: Clarify that the category asset count includes soft-deleted assets

- **Status:** Done
- **Date:** 2026-12-20
- **Feature:** None (project-wide)
- **Kind:** Fix
- **Depends on:** [TASK-021](TASK-021-categories-administration-frontend.md), [TASK-033](TASK-033-categories-visual-parity.md)
- **Blocked by:** None
- **Sources:** [PRD-015](../prds/PRD-015-asset-category-management.md), [PRD-018](../prds/PRD-018-asset-soft-deletion.md), [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-004](../prds/PRD-004-arabic-first-language-and-switching.md), [components.md](../design-system/components.md), [answer](../open-questions/ANSWERS-2026-12-20-category-asset-count.md)
- **Touches:** frontend/src/shared/i18n/locales/ar/categories.json, frontend/src/shared/i18n/locales/en/categories.json, frontend/src/features/categories/pages/CategoriesPage.test.tsx
- **Thread:** None
- **Issue:** [#164](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/164)

## What

Keep the `/categories` assets count exactly as it is (every asset record in the category, including soft-deleted assets, so each demo category shows 1,010) and clarify its meaning on the Categories page in both Arabic and English: the subtitle explains that the asset count includes soft-deleted assets, which still block deleting the category. No backend, API, count, badge, or deletion behavior changes.

**Out of scope:** Changing `assetCount` in the backend or API, excluding soft-deleted assets from the count or from the delete block, changing the Categories table structure, column order, badges, dialogs, or any other screen.

## Why

On 2026-12-20 the technical owner reported that `/categories` shows 1,010 assets per category while the visible assets are 1,000. Verification against the local demo database showed 1,000 non-deleted plus 10 soft-deleted assets in every category (10,000 + 100 overall). Counting soft-deleted assets is required by [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) so a category used only by soft-deleted assets still cannot be deleted ([PRD-018](../prds/PRD-018-asset-soft-deletion.md)); the technical owner chose in writing to keep 1,010 and clarify the meaning ([answer](../open-questions/ANSWERS-2026-12-20-category-asset-count.md), Q1 option B).

## How

1. Update the `subtitle` string in `frontend/src/shared/i18n/locales/en/categories.json` to add a short sentence explaining that the asset count includes soft-deleted assets, which still block deleting the category; keep the existing page-purpose sentence.
2. Update the `subtitle` string in `frontend/src/shared/i18n/locales/ar/categories.json` with the equivalent Arabic clarification, keeping the existing sentence and correct RTL wording.
3. In [components.md](../design-system/components.md), add to the Badge content note (category use-count) that the displayed asset count is the total asset records in the category including soft-deleted assets, per [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), so it can exceed the visible non-deleted asset count.
4. Add a regression test in `frontend/src/features/categories/pages/CategoriesPage.test.tsx` asserting the English subtitle includes the soft-deleted clarification and that a category with `assetCount: 3` still renders `3` with the `In use` badge; add an Arabic assertion to the existing Arabic labels test for the Arabic clarification text.
5. Run the affected test file, the full frontend unit suite, type check, lint on changed files, format check, and production build. With the running stack, open `/categories` as `admin.01` in `ar` and `en` at desktop and mobile: the subtitle shows the clarification, the counts remain 1,010 with `In use`, rows/actions/pagination are intact, no horizontal overflow, and 0 page errors. Run `python .agents/skills/spec-driven-development/scripts/sdd_check.py linkify` and `check`.

## Acceptance criteria

- **Given** the Categories page in English, **When** it loads, **Then** the subtitle explains that the asset count includes soft-deleted assets that still block category deletion, while the page purpose sentence remains.
- **Given** the Categories page in Arabic, **When** it loads, **Then** the subtitle shows the equivalent Arabic clarification and the page keeps its RTL layout.
- **Given** a category with `assetCount: 1010`, **When** the table renders, **Then** it still shows `1,010` (localized number) with the `In use` badge, and the backend/API/deletion behavior is unchanged.
- **Given** the updated regression tests, affected tests, full frontend unit suite, type check, lint on changed files, format check, and production build, **When** they run, **Then** the affected tests and tooling pass with no new failures beyond the recorded pre-existing unrelated suite failures.

## Blockers

None

## Open questions

None

## Planning decisions

**Q1:** What should be done with the reported 1,010 category asset count?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Show only the non-deleted count (1,000) in the assets column while keeping the in-use badge and deletion block based on all records including soft-deleted assets, and explain hidden assets in the delete dialog; requires a Fix task and a [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) clarification | | |
| B | Keep the 1,010 total as specified by [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) and clarify its meaning in the UI and design-system wording, with no behavior change | yes | yes |
| C | Exclude soft-deleted assets from both the count and the deletion block; would change [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) and needs a new decision | | |
| D | Not decided yet | | |

**Outcome:** Approved: option B chosen in writing by the technical owner on 2026-12-20 ([answer](../open-questions/ANSWERS-2026-12-20-category-asset-count.md), Q1).

## Spec changes

- [components.md](../design-system/components.md) Badge content note is clarified to state that the category asset count includes soft-deleted assets per [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md), matching the technical owner's 2026-12-20 answer; no PRD, TDR, database, or design-system decision changes.

## Implementation record

- **Started:** 2026-12-20
- **Finished:** 2026-12-20
- **Result:** Done

### Files
| Path | Change | Purpose |
|---|---|---|
| frontend/src/shared/i18n/locales/en/categories.json | Modified | Clarify in the Categories subtitle that the asset count includes soft-deleted assets, which still block deleting the category |
| frontend/src/shared/i18n/locales/ar/categories.json | Modified | Arabic equivalent clarification in the Categories subtitle |
| frontend/src/features/categories/pages/CategoriesPage.test.tsx | Modified | Assert the English/Arabic subtitle clarification and that `assetCount: 1010` renders `1,010` with the `In use` badge |
| SDD/design-system/components.md | Modified | Badge content note states the category asset count includes soft-deleted assets per [PRD-019](../prds/PRD-019-asset-category-deletion-when-in-use.md) |

### Verification
| # | Acceptance criterion | Check | Result |
|---|---|---|---|
| 1 | English `subtitle` clarifies the count includes soft-deleted assets that still block deletion, keeping the page purpose sentence | `CategoriesPage.test.tsx > shows 10 of 25 bilingual categories with Riyadh dates and default newest-first sort`; live Playwright at 1366x900 and 390x844 in `en` | Pass |
| 2 | Arabic `subtitle` shows the equivalent clarification and RTL layout stays intact | `CategoriesPage.test.tsx > renders Arabic labels and mirrored pagination chevrons`; live Playwright at 1366x900 and 390x844 in `ar` (`dir=rtl`, no horizontal overflow) | Pass |
| 3 | A category with `assetCount: 1010` still shows `1,010` (localized number) with the `In use` badge; backend/API/deletion behavior unchanged | `CategoriesPage.test.tsx > shows the total asset count including soft-deleted assets with the In use badge`; live `/categories` rows show `1,010` and `In use` / `قيد الاستخدام` in all four runs; no backend/API files changed | Pass |
| 4 | Affected tests, full frontend unit suite, type check, lint on changed files, format check, build | `vitest run src/features/categories/pages/CategoriesPage.test.tsx` 24/24 passed; full `test --run` 676 passed / 3 pre-existing unrelated failures (`env.test.ts`, `ResetPasswordDialog.test.tsx`, `AccountsPage.test.tsx` reset-password case); `typecheck` passed; `eslint` on the test file passed; Prettier check passed; `build` passed | Pass |

Commands run: `yarn --cwd frontend vitest run src/features/categories/pages/CategoriesPage.test.tsx` : 24 passed; `yarn --cwd frontend test --run` : 80 files passed, 3 pre-existing failures (676 tests passed); `yarn --cwd frontend typecheck` : passed; `yarn --cwd frontend eslint src/features/categories/pages/CategoriesPage.test.tsx` : passed; `yarn --cwd frontend prettier --check ...` : passed; `yarn --cwd frontend build` : passed; live verification `node verify-058.cjs` : passed with 0 page errors in all four runs.

### Deviations
- None.

### Follow-ups
- None.
