# Product decisions (PRDs)

This folder holds the v2 product decisions. Each PRD records one decision, the options offered, and the owner's choice. Numbers are permanent and reuse the v1 numbers for traceability; five superseded decisions are kept as `Superseded` records.

**Status at a glance:** 58 records — 52 Approved, 0 Not approved, 6 Superseded. All 38 business questions are answered; the answers are recorded in [ANSWERS-2026-12-16.md](../open-questions/ANSWERS-2026-12-16.md). [PRD-039](PRD-039-first-release-scope-and-exclusions.md) to [PRD-046](PRD-046-security-requirements-baseline.md) carry the additional decisions from the same answer batch. [PRD-048](PRD-048-asset-search-relevance-ordering.md) is the 2026-12-16 search-relevance addition, answered in [ANSWERS-2026-12-16-additions.md](../open-questions/ANSWERS-2026-12-16-additions.md). [PRD-049](PRD-049-standalone-asset-details-page.md) is the 2026-12-20 standalone asset details page addition, answered in [ANSWERS-2026-12-20-viewer-details-and-photos.md](../open-questions/ANSWERS-2026-12-20-viewer-details-and-photos.md). [PRD-050](PRD-050-ai-assistant-access-and-permissions.md) to [PRD-058](PRD-058-ai-assistant-action-logging-in-technical-logs.md) are the 2026-12-24 AI assistant additions for [FEAT-005](../features/FEAT-005-ai-assistant.md), answered in [ANSWERS-2026-12-24-ai-assistant.md](../open-questions/ANSWERS-2026-12-24-ai-assistant.md) and [ANSWERS-2026-12-24-ai-assistant-tdrs.md](../open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md). [PRD-057](PRD-057-ai-assistant-action-audit-logging.md) is superseded by [PRD-058](PRD-058-ai-assistant-action-logging-in-technical-logs.md), which keeps the no-business-audit-table rule of [PRD-044](PRD-044-business-audit-and-technical-logging.md) and logs assistant write actions in the existing technical/security logs.

| ID | Decision | Status | Feature | Date |
|---|---|---|---|---|
| [PRD-001](PRD-001-user-roles-and-permissions.md) | User roles and permissions | Approved | None (project-wide) | 2026-12-15 |
| [PRD-002](PRD-002-admin-only-account-provisioning.md) | Admin-only account provisioning | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2026-12-15 |
| [PRD-003](PRD-003-account-management.md) | Account management | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2026-12-15 |
| [PRD-004](PRD-004-arabic-first-language-and-switching.md) | Arabic-first language and switching | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2026-12-15 |
| [PRD-005](PRD-005-responsive-web-access.md) | Responsive web access | Approved | None (project-wide) | 2026-12-15 |
| [PRD-006](PRD-006-username-and-authentication.md) | Username and authentication | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2026-12-15 |
| [PRD-007](PRD-007-unauthorized-access-handling.md) | Unauthorized access handling | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2026-12-15 |
| [PRD-008](PRD-008-dashboard-visibility.md) | Dashboard visibility | Approved | [FEAT-004](../features/FEAT-004-dashboard.md) | 2026-12-15 |
| [PRD-009](PRD-009-minimum-one-active-admin.md) | Minimum one active administrator | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2026-12-15 |
| [PRD-010](PRD-010-session-duration.md) | Session duration and expiry | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2026-12-15 |
| [PRD-011](PRD-011-initial-password-and-reset.md) | Initial password and password reset | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2026-12-15 |
| [PRD-012](PRD-012-account-core-fields.md) | Account core fields | Superseded by [PRD-047](PRD-047-account-core-fields-and-edit-reset-separation.md) | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2026-12-15 |
| [PRD-013](PRD-013-asset-core-data-fields.md) | Asset core data fields | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-014](PRD-014-asset-statuses.md) | Asset statuses | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-015](PRD-015-asset-category-management.md) | Asset category management | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-016](PRD-016-category-fields-and-uniqueness.md) | Category fields and uniqueness | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-017](PRD-017-asset-number-generation.md) | Asset number generation | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-018](PRD-018-asset-soft-deletion.md) | Asset soft deletion | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-019](PRD-019-asset-category-deletion-when-in-use.md) | Category deletion when in use | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-020](PRD-020-asset-photo.md) | Asset photo | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-021](PRD-021-asset-location-requirement.md) | Asset location requirement | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-022](PRD-022-asset-search-and-filtering.md) | Asset search and filtering | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-023](PRD-023-asset-registration-date.md) | Asset registration date | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-024](PRD-024-map-assets-by-status.md) | Assets displayed on the map by status | Approved | [FEAT-003](../features/FEAT-003-geo-map.md) | 2026-12-15 |
| [PRD-025](PRD-025-map-asset-details.md) | Asset details on map selection | Approved | [FEAT-003](../features/FEAT-003-geo-map.md) | 2026-12-15 |
| [PRD-026](PRD-026-map-search-and-filtering.md) | Map search and filtering | Approved | [FEAT-003](../features/FEAT-003-geo-map.md) | 2026-12-15 |
| [PRD-027](PRD-027-map-location-capture.md) | Map location capture via pin | Superseded by [PRD-033](PRD-033-map-location-capture.md) | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-028](PRD-028-nearby-asset-duplicate-warning.md) | Nearby-asset duplicate warning | Superseded by [PRD-034](PRD-034-nearby-asset-duplicate-warning.md) | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-029](PRD-029-dashboard-indicators.md) | Dashboard indicators | Approved | [FEAT-004](../features/FEAT-004-dashboard.md) | 2026-12-15 |
| [PRD-030](PRD-030-dashboard-zero-count-display.md) | Dashboard zero-count display | Approved | [FEAT-004](../features/FEAT-004-dashboard.md) | 2026-12-15 |
| [PRD-031](PRD-031-dashboard-total-scope.md) | Dashboard total scope | Approved | [FEAT-004](../features/FEAT-004-dashboard.md) | 2026-12-15 |
| [PRD-032](PRD-032-account-deletion-and-creator-protection.md) | Account deletion and asset-creator protection | Superseded by [PRD-003](PRD-003-account-management.md) | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2026-12-15 |
| [PRD-033](PRD-033-map-location-capture.md) | Map location capture | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-034](PRD-034-nearby-asset-duplicate-warning.md) | Nearby-asset duplicate warning | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-035](PRD-035-forced-initial-password-change.md) | Forced initial password change | Superseded by [PRD-011](PRD-011-initial-password-and-reset.md) | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2026-12-15 |
| [PRD-036](PRD-036-registry-list-pagination-and-sorting.md) | Registry list pagination and sorting | Approved | None (project-wide) | 2026-12-15 |
| [PRD-037](PRD-037-role-based-landing-and-dashboard-home.md) | Role-based landing and dashboard home | Approved | [FEAT-004](../features/FEAT-004-dashboard.md) | 2026-12-15 |
| [PRD-038](PRD-038-asset-status-assignment-and-changes.md) | Asset status assignment and changes | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-039](PRD-039-first-release-scope-and-exclusions.md) | First-release scope and exclusions | Approved | None (project-wide) | 2026-12-15 |
| [PRD-040](PRD-040-performance-and-capacity-targets.md) | Performance and capacity targets | Approved | None (project-wide) | 2026-12-15 |
| [PRD-041](PRD-041-supported-browsers.md) | Supported browsers | Approved | None (project-wide) | 2026-12-15 |
| [PRD-042](PRD-042-date-display-and-timezone.md) | Date display and timezone | Approved | None (project-wide) | 2026-12-15 |
| [PRD-043](PRD-043-initial-category-data.md) | Initial category data | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-044](PRD-044-business-audit-and-technical-logging.md) | Business audit and technical logging | Approved | None (project-wide) | 2026-12-15 |
| [PRD-045](PRD-045-soft-deleted-asset-retention.md) | Soft-deleted asset retention | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-15 |
| [PRD-046](PRD-046-security-requirements-baseline.md) | Security requirements baseline | Approved | None (project-wide) | 2026-12-15 |
| [PRD-047](PRD-047-account-core-fields-and-edit-reset-separation.md) | Account core fields and edit/reset separation | Approved | [FEAT-001](../features/FEAT-001-foundation-access.md) | 2026-12-16 |
| [PRD-048](PRD-048-asset-search-relevance-ordering.md) | Asset search relevance ordering | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-16 |
| [PRD-049](PRD-049-standalone-asset-details-page.md) | Standalone asset details page | Approved | [FEAT-002](../features/FEAT-002-asset-registry.md) | 2026-12-20 |
| [PRD-050](PRD-050-ai-assistant-access-and-permissions.md) | AI assistant access and permission boundaries | Approved | [FEAT-005](../features/FEAT-005-ai-assistant.md) | 2026-12-24 |
| [PRD-051](PRD-051-ai-assistant-task-and-question-scope.md) | AI assistant task scope and data-only questions | Approved | [FEAT-005](../features/FEAT-005-ai-assistant.md) | 2026-12-24 |
| [PRD-052](PRD-052-ai-assistant-write-confirmation.md) | AI assistant write-action confirmation | Approved | [FEAT-005](../features/FEAT-005-ai-assistant.md) | 2026-12-24 |
| [PRD-053](PRD-053-ai-assistant-per-user-chats-page.md) | AI assistant per-user chats page and conversation history | Approved | [FEAT-005](../features/FEAT-005-ai-assistant.md) | 2026-12-24 |
| [PRD-054](PRD-054-ai-assistant-shared-memory.md) | AI assistant shared memory across a user's chats | Approved | [FEAT-005](../features/FEAT-005-ai-assistant.md) | 2026-12-24 |
| [PRD-055](PRD-055-ai-assistant-reply-language.md) | AI assistant reply language | Approved | [FEAT-005](../features/FEAT-005-ai-assistant.md) | 2026-12-24 |
| [PRD-056](PRD-056-ai-assistant-error-and-unavailable-model.md) | AI assistant error and unavailable-model behavior | Approved | [FEAT-005](../features/FEAT-005-ai-assistant.md) | 2026-12-24 |
| [PRD-057](PRD-057-ai-assistant-action-audit-logging.md) | AI assistant action audit logging | Superseded by [PRD-058](PRD-058-ai-assistant-action-logging-in-technical-logs.md) | [FEAT-005](../features/FEAT-005-ai-assistant.md) | 2026-12-24 |
| [PRD-058](PRD-058-ai-assistant-action-logging-in-technical-logs.md) | AI assistant write-action logging in technical and security logs | Approved | [FEAT-005](../features/FEAT-005-ai-assistant.md) | 2026-12-24 |

## Out of scope / for later ADRs

Technical choices for the AI assistant are not PRD decisions and are deferred to the TDR step: the OpenCode SDK integration, the free-model selection and quota handling, how memory is stored and extracted, streaming versus non-streaming responses, and the API/tool contract shape between the assistant and the backend.

## Reading a record

- **Approved** means the owner's written answer is recorded in an answer log ([2026-12-15](../open-questions/ANSWERS-2026-12-15.md), [2026-12-16](../open-questions/ANSWERS-2026-12-16.md)), the brief states it directly, or the record is derived from recorded answers ([PRD-046](PRD-046-security-requirements-baseline.md)) without adding a new owner decision.
- **Not approved** means one or more options are offered, a recommendation is recorded, and no decision is made yet. Nothing is built on it. No PRD is currently in this state.
- **Superseded by PRD-NNN** means the decision was replaced. The replacing record holds the current rule; this file is kept for traceability and is not edited into the new decision.
