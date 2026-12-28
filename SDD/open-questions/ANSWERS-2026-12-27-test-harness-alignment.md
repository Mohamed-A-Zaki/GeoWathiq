# Owner answer - Stale E2E specs and performance harness alignment Fix - 2026-12-27

- **Status:** Recorded
- **Date:** 2026-12-27
- **Answered by:** Technical owner (project owner in the OpenCode session)
- **Channel:** Project chat during the [TASK-112](../tasks/TASK-112-management-list-regression-checks.md) verification session, through a structured choice prompt after the full [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) checkpoint reproduced four failures in unchanged test/harness files
- **Related:** [Tasks](../tasks/README.md), [TASK-112](../tasks/TASK-112-management-list-regression-checks.md), [TASK-113](../tasks/TASK-113-align-stale-e2e-specs-and-performance-harness.md), [TASK-046](../tasks/TASK-046-custom-date-picker.md), [TASK-055](../tasks/TASK-055-asset-details-view-page.md), [TASK-097](../tasks/TASK-097-shell-main-scroll-range-fix.md), [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md), [TDR-020](../tdrs/TDR-020-testing-strategy.md), [PRD-041](../prds/PRD-041-supported-browsers.md), [PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [DS-041](../design-system/README.md#ds-041)
- **Baseline:** v2

> A recommendation is not a decision. The answer below is the owner's written choice for routing four pre-existing failures in test and harness files outside the [TASK-112](../tasks/TASK-112-management-list-regression-checks.md) scope. Option A creates one narrowly scoped Fix task, [TASK-113](../tasks/TASK-113-align-stale-e2e-specs-and-performance-harness.md), limited to test and harness alignment with no application behavior change.

## Reported problem

During the [TASK-112](../tasks/TASK-112-management-list-regression-checks.md) quality checkpoint on 2026-12-27, the full [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) matrix on the current tree failed only in four unchanged files outside the task's `Touches`:

1. `e2e/auth.spec.ts` expected the viewer `View details` row action to open `/map?asset=...` directly, while the current app opens the standalone read-only asset details page at `/assets/:id` ([PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [TASK-055](../tasks/TASK-055-asset-details-view-page.md)) and reaches the map through the `View on map` link.
2. `e2e/assets-search.spec.ts` and `backend/test/performance/run.ts` called `.fill()` on the shared custom date picker's buttons instead of choosing a day through its popover dialog ([DS-041](../design-system/README.md#ds-041), [TASK-046](../tasks/TASK-046-custom-date-picker.md)).
3. Playwright Firefox 162 returned `scrollbar-width: none` from `getComputedStyle` on every element, including inline `!important` values, while CSSOM still exposed the applied `.custom-scrollbar { scrollbar-width: thin }` rule; `e2e/shell-scroll.spec.ts` asserted only the computed value.
4. Playwright WebKit skipped `nav a[href="/assistant"]` in Tab order, matching Safari's default keyboard navigation behavior already handled in `e2e/a11y-manual.spec.ts`; `e2e/assistant.spec.ts` expected Tab to reach the link without the WebKit branch.

## Questions

1. **Routing:** how should the four pre-existing failures in test and harness files outside the [TASK-112](../tasks/TASK-112-management-list-regression-checks.md) scope be handled?

## Options offered and your choice

### Q1 - Routing

**Question (Arabic original):** فحص [TDR-023](../tdrs/TDR-023-quality-matrix-test-execution.md) الكامل على الشجرة الحالية بيفشل في 4 ملفات اختبار/أداة بره نطاق [TASK-112](../tasks/TASK-112-management-list-regression-checks.md) (من مش كود [FEAT-006](../features/FEAT-006-account-category-search.md)): (1) e2e/auth.spec.ts قديم بعد صفحة تفاصيل الأصل: بيفترض إن View details يفتح /map?asset= مباشرة، بينما التطبيق بيفتح /assets/:id وبعدها رابط View on map؛ (2) e2e/assets-search.spec.ts و backend/test/performance/run.ts بيستخدموا .fill() على أزرار DatePicker المخصصة بدل اختيار اليوم من الـ popover؛ (3) Firefox في e2e/shell-scroll.spec.ts:220: getComputedStyle بترجع scrollbar-width = "none" لأي عنصر، بينما CSSOM فيه قاعدة .custom-scrollbar { scrollbar-width: thin } مطبقة فعلاً؛ (4) WebKit في e2e/assistant.spec.ts:1524 بيتخطى روابط <a> في ترتيب Tab (نفس السلوك المعالج في e2e/a11y-manual.spec.ts). جربت إصلاحات محدودة على نسخ مؤقتة خارج الريبو (تعديلات اختبارات/أداة فقط، بدون تغيير سلوك التطبيق): كل السيناريوهات نجحت — 164/164 اختبار على Chromium وEdge وFirefox وWebKit، و16/16 لملفَي auth وassets-search، و8/8 للفشلين الآخرين. إزاي تحب نكمّل؟ "How would you like to proceed?"

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Create a separate Fix task through `task-planner` with limited test/harness-only fixes (no application behavior change), implement it, then finish [TASK-112](../tasks/TASK-112-management-list-regression-checks.md) and close [FEAT-006](../features/FEAT-006-account-category-search.md) (مهمة Fix مستقلة) | ✅ | ✅ |
| B | Expand [TASK-112](../tasks/TASK-112-management-list-regression-checks.md) scope with a recorded deviation allowing the limited test/harness edits directly | | |
| C | Record them as follow-ups and keep [TASK-112](../tasks/TASK-112-management-list-regression-checks.md) In progress until routing is resolved | | |
| D | Not decided yet (لسه محددتش) | | |

**Outcome:** Approved: option A chosen in writing by the owner on 2026-12-27 in the project chat with the written answer "A) مهمة Fix مستقلة (موصى بيه)" ("A separate Fix task (recommended)"). Recorded as [TASK-113](../tasks/TASK-113-align-stale-e2e-specs-and-performance-harness.md).

## Triage

- The four failures are stale test/harness expectations and runner-specific measurement assumptions, not product defects: the app already implements [PRD-049](../prds/PRD-049-standalone-asset-details-page.md), [DS-041](../design-system/README.md#ds-041), the shell scrollbar styling, and WebKit-compatible navigation.
- Route: project-wide Fix task [TASK-113](../tasks/TASK-113-align-stale-e2e-specs-and-performance-harness.md), touching only `e2e/auth.spec.ts`, `e2e/assets-search.spec.ts`, `e2e/shell-scroll.spec.ts`, `e2e/assistant.spec.ts`, and `backend/test/performance/run.ts`. No application code, behavior, routes, styles, API, database, or decided spec changes.
- Verified on temporary copies outside the repository before planning: all four browser projects passed the targeted scenarios and the full suite reached 164/164; those temporary copies are not part of the repository and are deleted or replaced by the task implementation.
