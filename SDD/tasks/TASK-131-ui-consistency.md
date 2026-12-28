# TASK-131: Align navigation, scrolling, dashboard and map surfaces
- **Status:** Done
- **Date:** 2026-12-28
- **Feature:** [FEAT-011](../features/FEAT-011-ui-consistency.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [DS-069](../design-system/README.md#ds-069), [PRD-074](../prds/PRD-074-ui-consistency.md), [DS-068](../design-system/README.md#ds-068), [TQ-035](../open-questions/TQ-035-ui-polish.md), [TDR-045](../tdrs/TDR-045-no-automated-testing-policy.md), [ARCH-077](../ARCHITECTURE.md#arch-077)
- **Touches:** frontend/src/features/categories, frontend/src/shared/i18n/locales, frontend/src/app/layouts, frontend/src/features/assistant, frontend/src/features/dashboard, frontend/src/features/map, frontend/src/styles/globals.css, frontend/src/styles/theme.css
- **Thread:** None
- **Issue:** [#246](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/246)

## What
Show localized numeric examples in both empty category count filters without setting limits.
Match the assistant send button to the resting field height and center it per [DS-070](../design-system/README.md#ds-070). The owner screenshot shows a bottom-aligned 36px button beside a 44px field at CSS scale.
Reuse the original thin scrollbar for internal scroll areas. Align sidebar toggle with its navigation caption. Remove the empty collapsed conversation rail and restore from the thread header. Match the account trigger to the language button, with role in the menu. Place quick access immediately after KPIs. Use separate category cards with a 16px gap and retain the divider for status. Use one map details surface with a divided header and naturally sized map filter dates.

## Why
Remove wasted space and inconsistent nested surfaces shown in the five screenshots.

## How
Reuse controls, preferences and tokens. Adjust placement and scoped styles only.

## Acceptance criteria
- **Given** desktop and compact views, **When** toggling navigation and chats, **Then** no blank rail remains and focus is restored.
- **Given** dashboard and map views, **When** inspecting either language, **Then** all approved placements, gaps, trigger heights and scroll treatments match the design decision.
- **Given** frontend changes, **When** verifying, **Then** build, types, lint and format pass. Record manual coverage.

## Blockers
None

## Open questions
None

## Planning decisions
Approved in the linked decision.

## Spec changes
Presentation only.

## Implementation record
2026-12-28 - Merged the desktop navigation caption and toggle. Removed the collapsed conversation rail and put its focus target in the thread header. Matched the account and language triggers at 34px, keeping role in the dropdown. Placed quick access below KPIs, retained access during errors and added a 16px gap and divider above both exact tables. Reused the original scrollbar tokens for nested areas. Removed nested map details borders and rounding, divided the header and reset the date field flex basis in the vertical panel.

Frontend Prettier --check on all ten changed files, yarn typecheck, yarn lint and yarn build passed. Vite reported the existing large chunk warning. Git diff --check passed. Inspected source order and responsive classes. Manual review below.

2026-12-28 - Local T3 preview, demo administrator, 1280x800 and 390x720 CSS pixels. English and Arabic dashboard showed equal 34px language and account triggers with 11px vertical clearance. Role appeared inside the account menu. Navigation caption and toggle shared one row. Both sidebar controls retained focus on collapse. In Arabic, folding chats widened the composer from 630 to 910px and left the reopen button in the thread header. Both lists reopened. Quick access followed KPIs and preceded charts at both widths. English mobile view showed a clear gap and rule before the category table, with consistent thin scrollbars on page, chart and table. Arabic map date controls were 69px apart top-to-top at both widths. Asset details displayed one flush 360px desktop drawer with a header divider and a 390px mobile sheet.

Still pending: independent stable Chrome, Edge, Firefox and Safari observations and measured performance. Preview dimensions alone do not verify those targets.

2026-12-28 - Account menu clipping defect. The portal inherited layer 20 below the sticky topbar at 30. Scoped its layer to the topbar plus one and set the trigger offset to 16px. In T3 preview the header ended at y=56 and the menu started at y=61 in English and Arabic at 1280px and Arabic at 390px. Both actions were visible and Escape dismissed the menu. Frontend yarn prettier --check src/app/layouts/TopbarUserMenu.tsx, yarn typecheck, yarn lint and yarn build passed with the existing bundle size warning. Production CSS contains the scoped layer.

2026-12-28 - Balanced the navigation caption padding and split the category chart and table into two cards with a 16px gap. T3 preview in Arabic and English showed the caption at y=69 (33px high) and toggle at y=68 (34px high). The dashboard category region rendered in the Arabic preview. Frontend yarn typecheck, yarn lint, yarn prettier --check src/styles/theme.css src/features/dashboard/components/category-breakdown.tsx and yarn build passed after formatting, with the existing bundle size warning. Independent browser and timing checks remain pending.

2026-12-28 - Composer alignment. Bound send size to the 44px field minimum and centered the row, preserving multiline growth. Frontend yarn prettier --check on Composer.tsx and theme.css, yarn typecheck, yarn lint and yarn build passed with the existing bundle warning. Manual single-line and multiline browser review pending.

2026-12-28 - The owner screenshot shows empty minimum and maximum asset fields without hints. Both share an input without a placeholder.
Added localized placeholders for 10 and 100 without changing values or validation. Frontend yarn prettier --check on the three changed files, yarn typecheck, yarn lint and yarn build passed with the existing chunk warning. Browser review pending.

2026-12-28 - Final local T3 preview. English and Arabic count inputs had empty values and examples 10 and 100. Searching for the Arabic parking term showed one matching category within 0.80s including tool overhead. The categories navigation load event occurred at 409ms, which does not measure full data readiness. In Arabic the empty composer and button both started at y=676 and measured 44px high. With three unsent lines their centers were within 0.5px. Clearing restored the disabled state. In English the category chart ended at y=902.5 and table started at y=918.5. These observations supersede earlier pending preview notes.

## Closure
2026-12-28 - [TQ-037](../open-questions/TQ-037-ui-closure.md) authorizes closure with independent four-browser coverage and full performance verification outstanding. No pass is claimed for those checks.
