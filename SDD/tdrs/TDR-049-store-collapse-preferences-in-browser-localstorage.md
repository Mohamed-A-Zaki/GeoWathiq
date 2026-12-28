# TDR-049: Store collapse preferences in browser localStorage

- **Status:** Approved
- **Date:** 2026-12-27
- **Related:** [PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md), [PRD-069](../prds/PRD-069-assistant-collapsible-list-and-wider-thread.md), [TDR-005](TDR-005-zustand.md), [TDR-019](TDR-019-i18n-react-i18next.md), [PRD-005](../prds/PRD-005-responsive-web-access.md)
- **Sources:** Technical owner's written answer TQ-024 on 2026-12-27 in [ANSWERS-2026-12-27-epic-002-engineering-tdrs.md](../open-questions/ANSWERS-2026-12-27-epic-002-engineering-tdrs.md)

## Context
[PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md) requires the desktop sidebar (above 980px) to expand/collapse between 228px and 64px and to remember the user's choice on later visits in the same browser; [PRD-069](../prds/PRD-069-assistant-collapsible-list-and-wider-thread.md) requires the desktop assistant conversation list to collapse/expand and remember that choice on later visits in the same browser. In both features the compact-width (≤980px) drawer/sheet always starts closed and is not controlled by the desktop preference. The frontend already persists the language preference in `localStorage` ([TDR-019](TDR-019-i18n-react-i18next.md)); client UI state belongs to Zustand ([TDR-005](TDR-005-zustand.md)). The open question is where and how these two UI preferences are stored: browser storage, cookie, or server-side per-account setting.

## Options offered and your choice
**Question (TQ-024, 2026-12-27):** Where should the desktop sidebar and assistant conversation-list collapse preferences be stored?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Store each preference in `localStorage` under namespaced `geowathiq.ui.*` keys | ✅ | ✅ |
| B | Store the preference in a cookie | | |
| C | Persist a per-user preference on the server | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-27 (question panel; see [answers record](../open-questions/ANSWERS-2026-12-27-epic-002-engineering-tdrs.md)).

## Decision
Approved: store both collapse preferences in the browser's `localStorage`, under dedicated namespaced keys, as client-only UI state; no cookie, server endpoint, database field, or account setting is added.

- **Keys and values:** use one boolean key per preference: `geowathiq.ui.sidebarCollapsed` and `geowathiq.ui.assistantListCollapsed`. Store the literal string `true` or `false`. A missing or unrecognized value means expanded (`false`), matching the default expanded state in both PRDs.
- **Read/write behavior:** read the stored value during client initialization (synchronously before first meaningful paint of the shell/list where practical to avoid a visible jump) and write on each explicit user toggle. Wrap `localStorage` access in `try/catch`; if storage is unavailable, blocked, or fails to write (private mode/quota), continue with the in-memory default and current session value without breaking the UI or showing an error.
- **State ownership:** the collapse open/closed UI state lives in focused client-only Zustand store state ([TDR-005](TDR-005-zustand.md)); it is never copied into TanStack Query or the server cache. The stored values are not security- or auth-related and hold no personal data.
- **Width behavior:** above 980px, the stored value determines the sidebar/list initial expanded or collapsed state; at 980px and below, the temporary navigation drawer and conversation-list sheet always start closed, are temporary UI state, and ignore the desktop stored preference ([PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md), [PRD-069](../prds/PRD-069-assistant-collapsible-list-and-wider-thread.md)). Toggling on desktop does not change the compact sheet state and vice versa.
- **Scope:** per browser/profile, not per account; no cross-device sync and no user-facing reset control are added by this decision.

## Options considered
### Option A: Store each preference in `localStorage` under namespaced `geowathiq.ui.*` keys (chosen)
- Pros: matches the "same browser" persistence requirement of both PRDs; synchronous, offline, no network/API/schema work; follows the existing `localStorage` precedent for the language preference ([TDR-019](TDR-019-i18n-react-i18next.md)); simple to fall back when storage is blocked.
- Cons: preferences are not synced across browsers/devices or accounts; clearing site data resets them to expanded; on a shared browser a second user sees the same layout preference (non-sensitive); requires defensive parsing and try/catch handling for corrupted or unavailable storage.

### Option B: Store the preference in a cookie
- Pros: available with every request and on the document; survives reloads; could be read server-side if SSR were added later.
- Cons: adds cookie values to every request/response and cookie-parsing concerns; the app is an SPA with no SSR need; mixes UI preference into cookie/session-adjacent surface unnecessarily.
- Why not: cookies are meant for transport/session-like data; `localStorage` is already the project pattern for local UI preferences.

### Option C: Persist a per-user preference on the server
- Pros: would sync across devices and browsers for the same account; survives clearing site data.
- Cons: requires a new database column/table, API endpoints, DTOs, validation, cache invalidation, and migration; exceeds the product requirement of remembering in the same browser and adds scope to the first release.
- Why not: no approved PRD requires cross-device sync, and the cost/complexity is unjustified.

### Option D: Not decided yet
- Not chosen: leaving the storage mechanism open would block the shell and assistant workspace tasks and risk inconsistent persistence.

## Consequences
- Positive: both desktop collapse preferences survive reload and later visits in the same browser with zero backend/schema change; graceful fallback if storage fails; no sensitive data stored.
- Negative / trade-offs we accept: no cross-device/account sync; clearing browser data resets expanded defaults; shared-browser layout preference persists; tests replace runtime storage checks with manual verification.
- Follow-ups: shared shell collapse state/hook and assistant list collapse state/hook components in the task plan; ensure compact widths always start closed; run manual reload/persistence checks per task.

## Verification
Per [TDR-045](TDR-045-no-automated-testing-policy.md), no automated tests, test files, or test tooling are created; verification uses builds, type checks, lint, format, and concise manual/runtime checks recorded in the task Implementation records:
- Frontend build, type check, lint, and format checks pass; no backend/API/migration change is introduced for preferences.
- Manual runtime checks: collapse the desktop sidebar, reload and reopen the app in the same browser, confirm it starts collapsed; expand and repeat; do the same for the assistant conversation list.
- Manual edge checks: a fresh browser profile starts expanded; a missing or invalid stored value falls back to expanded; blocking/failing storage does not crash the shell or assistant page; resizing to 980px or below starts the navigation drawer/conversation sheet closed regardless of stored desktop state; toggling compact drawer/sheet does not overwrite the desktop preference.
- Application network panel shows no preference-related API request; `localStorage` shows only the namespaced boolean keys.

## Revisit when
The product adds cross-device/per-account preference sync, more UI preferences need a shared settings model, or the app adds SSR/server-rendered shell that needs preferences before hydration.

## v1 traceability
New v2 TDR ([FEAT-007](../features/FEAT-007-app-shell-and-account-menu.md) and [FEAT-010](../features/FEAT-010-assistant-workspace-and-structured-replies.md); [PRD-062](../prds/PRD-062-collapsible-sidebar-and-compact-drawer.md), [PRD-069](../prds/PRD-069-assistant-collapsible-list-and-wider-thread.md)).
