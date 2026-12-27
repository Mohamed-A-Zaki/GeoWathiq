# UI/UX enhancement decisions

- Answered by: business owner in project chat (question panel) on 2026-12-27.
- Written answer (English translation): "Option A (the recommended option) for all twelve questions."
- Scope: the choices below, the Q16 clarification, the Business Analysis stage approval recorded in [APPROVALS-2026-12-27-ui-ux-enhancement.md](APPROVALS-2026-12-27-ui-ux-enhancement.md), and the six Product Design layout choices D1–D6 recorded below. The Product Design visual review is pending owner approval; Engineering Planning remains pending.

| Question | Answer | Status |
| --- | --- | --- |
| Q1 | A. Four features under new [EPIC-002](../epics/EPIC-002-ui-ux-enhancement.md): application shell, list/map layouts, dashboard analytics, and AI assistant workspace. | Answered |
| Q2 | A. Desktop sidebar collapses between 228px and 64px with the choice remembered; at 980px and below it becomes a temporary drawer opened from a menu button. | Answered |
| Q3 | A. Status donut chart and horizontal category bar chart, each backed by an exact data table for assistive technology. | Answered |
| Q4 | A. Real dashboard filters by category, status, and registration-date range; all indicators and charts update together. | Answered |
| Q5 | A. Keep exactly the three approved asset statuses; the visuals remain ready for future statuses without adding any now. | Answered |
| Q6 | A. Full-area map, filters in a trigger-opened panel, and asset details in a desktop side drawer and mobile bottom sheet. | Answered |
| Q7 | A. Fixed search box plus a filter button with an active count and chips; the remaining filters open in a sheet/popover. | Answered |
| Q8 | A. Safe Markdown replies (headings, lists, tables, bold, code), model formatting guidance, and a Copy action. | Answered |
| Q9 | A. Collapsible conversation list with the state remembered and a wider thread than the current 820px cap while filling the viewport height. | Answered |
| Q10 | A. Topbar user dropdown with name, username, role, sign-out, and a link to a read-only "My account" page for both roles. | Answered |
| Q11 | A. Keep the approved visual identity (colors, IBM Plex fonts, simple borders, RTL) and add only needed tokens and components. | Answered |
| Q12 | A. Priority order: shell, then lists/map, then dashboard, then AI assistant. | Answered |
| Q13 | A. Under active dashboard filters, every category and all three statuses stay visible with zero counts when no matching assets exist. | Answered |
| Q14 | A. Dashboard starts unfiltered (all non-deleted assets) and filter values live in the shareable URL, with a reset action. | Answered |
| Q15 | B. The feature map is complete for now; no additional features are named. | Answered |
| Q16 | B. The "Filters" button counter counts active filters plus active search text; search text stays in the search box without a chip. | Answered |

## Stage approval

On 2026-12-27 the business owner approved the Business Analysis stage for [FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md) to [FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md) and [PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md) to [PRD-071](../prds/PRD-071-first-release-scope-after-ui-ux-enhancement.md): "أيوه، موافق على المرحلة (موصى به)". The approval, together with the Q16 clarification, is recorded in [APPROVALS-2026-12-27-ui-ux-enhancement.md](APPROVALS-2026-12-27-ui-ux-enhancement.md). Product Design and Engineering Planning are still pending.

## Product Design pre-writing choices (2026-12-27)

- Answered by: business owner in the project chat question panel on 2026-12-27.
- Channel / evidence: six choose-an-option answers submitted through the interactive question panel.
- Scope: the six layout choices below. These are design inputs for the Product Design package; they do not replace the separate Product Design stage visual-review approval.

| Question | Written answer | English translation | Status |
| --- | --- | --- | --- |
| D1 — Dashboard order after adding filters and charts | "المحتوى التحليلي أولًا (موصى به)" | Analytical content first: welcome header → filter bar → KPI tiles → charts with exact tables → quick-access cards last. | Answered |
| D2 — Exact chart companion tables | "ظاهر دائمًا تحت الرسم (موصى به)" | Always visible under each chart: the category table scrolls inside the chart card and the status table has three rows; exact numbers are visible without hover. | Answered |
| D3 — Assistant thread max content width | "بدون حد ثابت" | No fixed max width: reply content fills the available thread width with 24px inline padding, replacing the 820px cap. | Answered |
| D4 — Assistant desktop conversation-list collapse | "شريط إعادة فتح ضيق (موصى به)" | Narrow reopen rail: collapse control in the list header; when collapsed a 44px slim rail remains at the inline-start with a reopen icon button and tooltip. | Answered |
| D5 — Map desktop asset details drawer | "درج 360px فوق الخريطة (موصى به)" | 360px overlay drawer from the inline-end over the map with a subtle shadow; the map keeps its full width behind it and the visible area stays usable. | Answered |
| D6 — List filter panel surface | "Popover ديسكتوب + Bottom Sheet موبايل (موصى به)" | Desktop Popover anchored under the Filters button at 360px wide; compact/mobile Bottom Sheet at full width. | Answered |

The initial request asked for UI/UX enhancements covering a collapsible large-screen sidebar, richer dashboard charts and filters, a better AI assistant workspace with structured replies, a full-area map with filters and details in drawers/sheets, compact list-page filters, and a topbar user menu with a possible account page. Planning only was requested; implementation, task claiming, commits, pushes, and deployment are not authorized.
