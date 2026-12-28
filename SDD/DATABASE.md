# Database Design (v2)

- **Status:** Approved — technical owner written approval recorded 2026-12-16; extended 2026-12-24 for [FEAT-005](features/FEAT-005-ai-assistant.md) ([DB-019](#db-019) to [DB-023](#db-023))
- **Date:** 2026-12-16 (base v2); 2026-12-24 (AI assistant addition)
- **Baseline:** v2; v1 design archived at tag `v1-baseline` for traceability
- **Sources:** approved [PRDs](prds/README.md), approved [TDRs](tdrs/README.md), and [PROCESS.md](PROCESS.md)
- **Stage approval:** recorded in [APPROVALS-2026-12-16.md](open-questions/APPROVALS-2026-12-16.md) (Engineering Planning & Technical Specifications, technical owner, 2026-12-16). This approves the database design; Product Design and all DS decisions were approved separately on 2026-12-16, and no schema is implemented by either approval. The AI assistant addition [DB-019](#db-019) to [DB-023](#db-023) is `Approved` by the technical owner's written answers on 2026-12-24 recorded in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md).

## Purpose and inputs
This file defines the data model for GeoWathiq (جيو واثق): tables, fields, keys, relationships, constraints, indexes, and where each product rule is enforced. It follows the approved PRDs and the approved TDRs, including the 2026-12-24 AI assistant additions ([PRD-050](prds/PRD-050-ai-assistant-access-and-permissions.md) to [PRD-058](prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md) and [TDR-025](tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md) to [TDR-033](tdrs/TDR-033-assistant-live-model-testing.md)). Every decision row below is `Approved` by the technical owner as recorded in the 2026-12-16 approval and the 2026-12-24 answers; implementation is tracked per task in [tasks/README.md](tasks/README.md).

## Database at a glance
- **Type and engine:** relational, PostgreSQL with the **PostGIS** extension ([TDR-008](tdrs/TDR-008-postgres-postgis.md)).
- **ORM / migrations:** TypeORM entities and versioned migrations ([TDR-013](tdrs/TDR-013-typeorm-migrations.md)).
- **Key conventions:** UUID v7 primary keys ([DB-001](#db-001)); `timestamptz` UTC with Riyadh display ([DB-008](#db-008)); asset soft delete via `deleted_at` ([DB-007](#db-007)); accounts never deleted ([DB-003](#db-003)); native PostgreSQL enums ([DB-005](#db-005)).
- **Tables:** `users`, `asset_categories`, `assets`, and the AI assistant tables `assistant_conversations`, `assistant_messages`, `assistant_pending_actions`, `assistant_memories` ([DB-019](#db-019) to [DB-022](#db-022)); enum types (`user_role`, `account_status`, `asset_status`, `assistant_message_kind`, `assistant_action_type`, `assistant_pending_action_status`); sequence `asset_number_seq`. No session table (stateless JWT, [TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md)); no business-audit table ([PRD-044](prds/PRD-044-business-audit-and-technical-logging.md), [PRD-058](prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [DB-023](#db-023)).
- **v2 changes from the frozen v1 prototype:** `users.email` and `users.must_change_password` are removed and `username` and `status` are added; accounts are never deleted; categories gain required `name_ar` and `name_en`; assets gain `deleted_at` and the photo becomes optional. The 2026-12-24 addition adds private per-user assistant conversations, messages/events, pending write actions, and per-user shared memory ([TDR-029](tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-030](tdrs/TDR-030-assistant-shared-memory-summary.md)).

## Data model diagram

### Relational: Entity Relationship Diagram
```mermaid
erDiagram
    users ||--o{ assets : creates
    asset_categories ||--o{ assets : classifies
    users ||--o{ assistant_conversations : owns
    users ||--o{ assistant_pending_actions : requests
    users ||--o| assistant_memories : remembers
    assistant_conversations ||--o{ assistant_messages : contains
    assistant_conversations ||--o{ assistant_pending_actions : proposes
    assistant_pending_actions |o--o{ assistant_messages : links

    users {
        uuid id PK
        text name
        text username UK
        text password_hash
        user_role role
        account_status status
        timestamptz created_at
        timestamptz updated_at
    }

    asset_categories {
        uuid id PK
        text name_ar UK
        text name_en UK
        text description
        timestamptz created_at
        timestamptz updated_at
    }

    assets {
        uuid id PK
        text asset_number UK
        text name
        text name_search
        uuid category_id FK
        asset_status status
        geography location
        text photo_path
        text notes
        uuid created_by_user_id FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    assistant_conversations {
        uuid id PK
        uuid user_id FK
        text title
        text opencode_session_id UK
        timestamptz created_at
        timestamptz updated_at
    }

    assistant_messages {
        uuid id PK
        uuid conversation_id FK
        bigint seq
        assistant_message_kind kind
        text content
        jsonb metadata
        uuid pending_action_id FK
        timestamptz created_at
    }

    assistant_pending_actions {
        uuid id PK
        uuid conversation_id FK
        uuid user_id FK
        assistant_action_type operation
        uuid target_id
        jsonb payload
        text summary
        assistant_pending_action_status status
        jsonb result
        text failure_reason
        timestamptz expires_at
        timestamptz resolved_at
        timestamptz created_at
        timestamptz updated_at
    }

    assistant_memories {
        uuid user_id PK
        text summary
        timestamptz created_at
        timestamptz updated_at
    }
```
Legend: `||--o{` one-to-many; `||--o|` one-to-zero-or-one; `|o--o{` zero-or-one to zero-or-many. A category has zero or more asset rows and each asset has exactly one category. A user creates zero or more assets and each asset has exactly one creator. Soft-deleted assets remain rows, so they still count as using their category. A user owns zero or more assistant conversations and at most one assistant memory row; each conversation contains zero or more messages/events and zero or more pending actions; a message may link to zero or one pending action (proposal/decision/result events), and a pending action may be referenced by several messages. Deleting a conversation cascades its messages and pending actions; deleting a linked pending action sets the message link to null.

## Entities and relationships
| Entity | Purpose | PRD sources |
|---|---|---|
| `users` | System accounts (System Admin / Viewer) that sign in, act as creator, and are enabled or disabled | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-003](prds/PRD-003-account-management.md), [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) |
| `asset_categories` | Bilingual, manageable grouping of assets | [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [PRD-043](prds/PRD-043-initial-category-data.md) |
| `assets` | Field assets with identity, status, location, optional photo, notes, and soft-delete marker | [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-020](prds/PRD-020-asset-photo.md), [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md) |
| `assistant_conversations` | Private per-user AI assistant chats with title, mapped OpenCode session, and timestamps | [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [TDR-029](tdrs/TDR-029-assistant-postgres-source-of-truth.md) |
| `assistant_messages` | Ordered conversation events: user messages, assistant replies, write proposals, confirmations/cancellations, results, and errors | [PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-029](tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-031](tdrs/TDR-031-assistant-sse-streaming-api.md) |
| `assistant_pending_actions` | Validated write actions waiting for the user's explicit confirmation, bound to one conversation and one user | [PRD-050](prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-028](tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md) |
| `assistant_memories` | One compact, human-readable shared memory summary per user across all of that user's chats | [PRD-054](prds/PRD-054-ai-assistant-shared-memory.md), [TDR-030](tdrs/TDR-030-assistant-shared-memory-summary.md) |

| Relationship | Cardinality | Implemented as | Delete behavior | PRD / rule |
|---|---|---|---|---|
| `asset_categories` → `assets` | 1 → 0..N (including soft-deleted rows) | FK `assets.category_id` | `ON DELETE RESTRICT` — a category with any asset row cannot be deleted | [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md) ([DB-010](#db-010)) |
| `users` → `assets` (creator) | 1 → 0..N | FK `assets.created_by_user_id` | `ON DELETE RESTRICT`; accounts are retained and never deleted | [PRD-003](prds/PRD-003-account-management.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) ([DB-003](#db-003)) |
| `users` → `assistant_conversations` | 1 → 0..N | FK `assistant_conversations.user_id` | `ON DELETE RESTRICT`; accounts are never deleted; hard delete of a conversation is owner-initiated and cascades messages/pending actions | [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [TDR-029](tdrs/TDR-029-assistant-postgres-source-of-truth.md) ([DB-019](#db-019)) |
| `assistant_conversations` → `assistant_messages` | 1 → 0..N | FK `assistant_messages.conversation_id` | `ON DELETE CASCADE`; a conversation and its messages are permanently deleted together | [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md) ([DB-020](#db-020)) |
| `assistant_conversations` → `assistant_pending_actions` | 1 → 0..N | FK `assistant_pending_actions.conversation_id` | `ON DELETE CASCADE`; pending actions of a deleted conversation are removed | [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [TDR-028](tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md) ([DB-021](#db-021)) |
| `users` → `assistant_pending_actions` | 1 → 0..N | FK `assistant_pending_actions.user_id` | `ON DELETE RESTRICT`; records who requested the action and enforces owner-only confirm/cancel | [PRD-050](prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md) ([DB-021](#db-021)) |
| `assistant_pending_actions` → `assistant_messages` | 0..1 → 0..N | nullable FK `assistant_messages.pending_action_id` | `ON DELETE SET NULL`; messages keep their content if the linked pending action is removed | [PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [TDR-028](tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md) ([DB-020](#db-020)) |
| `users` → `assistant_memories` | 1 → 0..1 | PK/FK `assistant_memories.user_id` | `ON DELETE RESTRICT`; one memory row per user; clearing deletes the row | [PRD-054](prds/PRD-054-ai-assistant-shared-memory.md), [TDR-030](tdrs/TDR-030-assistant-shared-memory-summary.md) ([DB-022](#db-022)) |

## Tables

### `users` ([DB-016](#db-016))
Purpose: system accounts. PRD sources: [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `id` | uuid | No | PK | app-generated UUID v7 | [DB-001](#db-001) |
| `name` | text | No |  |  | Required full name, 1–100 characters ([PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-022](tdrs/TDR-022-validation-and-input-limits.md)) |
| `username` | text | No | UNIQUE (functional on `lower(username)`) |  | Required, 3–50 ASCII chars `A-Z a-z 0-9 . _ -`, stored as entered, compared case-insensitively across all accounts including disabled ([PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)) ([DB-009](#db-009)) |
| `password_hash` | text | No |  |  | Argon2id hash only; never plain text ([PRD-011](prds/PRD-011-initial-password-and-reset.md), [TDR-018](tdrs/TDR-018-password-hashing-argon2id.md)) |
| `role` | `user_role` | No | enum |  | Exactly one role; System Admin or Viewer ([PRD-001](prds/PRD-001-user-roles-and-permissions.md)) |
| `status` | `account_status` | No | enum | `'active'` | Active or inactive; a new account is active unless disabled; disabled accounts keep the row ([PRD-003](prds/PRD-003-account-management.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)) |
| `created_at` | timestamptz | No |  | `now()` | Creation time ([DB-008](#db-008)) |
| `updated_at` | timestamptz | No |  | `now()` | Updated on edit or password reset ([DB-008](#db-008)) |

There is no `email` column and no `must_change_password` column in v2. An account edit updates `name`, `username`, `role`, or `status` only; a password reset updates `password_hash` and `updated_at` only.

### `asset_categories` ([DB-017](#db-017))
Purpose: asset categories. PRD sources: [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `id` | uuid | No | PK | app-generated UUID v7 | [DB-001](#db-001) |
| `name_ar` | text | No | UNIQUE |  | Required Arabic name, trimmed, 1–100 characters, unique among Arabic names ([PRD-016](prds/PRD-016-category-fields-and-uniqueness.md)) ([DB-009](#db-009)) |
| `name_en` | text | No | UNIQUE (functional on `lower(trim(name_en))`) |  | Required English name, trimmed, 1–100 characters, unique case-insensitively among English names ([PRD-016](prds/PRD-016-category-fields-and-uniqueness.md)) |
| `description` | text | Yes |  |  | Optional description, at most 500 characters ([PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [TDR-022](tdrs/TDR-022-validation-and-input-limits.md)) |
| `created_at` | timestamptz | No |  | `now()` | [DB-008](#db-008) |
| `updated_at` | timestamptz | No |  | `now()` | [DB-008](#db-008) |

### `assets` ([DB-018](#db-018))
Purpose: field assets. PRD sources: [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-020](prds/PRD-020-asset-photo.md), [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-023](prds/PRD-023-asset-registration-date.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `id` | uuid | No | PK | app-generated UUID v7 | [DB-001](#db-001) |
| `asset_number` | text | No | UNIQUE | `'AST-' || lpad(nextval('asset_number_seq')::text, 6, '0')` | Auto-generated, unique, read-only ([PRD-017](prds/PRD-017-asset-number-generation.md)) ([DB-002](#db-002)) |
| `name` | text | No |  |  | Required, 1–100 characters; names need not be unique ([PRD-013](prds/PRD-013-asset-core-data-fields.md)) |
| `name_search` | text | No | GIN trigram index | derived from `name` by the application | Normalized Arabic/English search text; never displayed or substituted for `name` ([PRD-022](prds/PRD-022-asset-search-and-filtering.md)) ([DB-011](#db-011)) |
| `category_id` | uuid | No | FK → `asset_categories(id)` ON DELETE RESTRICT |  | Exactly one category ([PRD-015](prds/PRD-015-asset-category-management.md)) ([DB-010](#db-010)) |
| `status` | `asset_status` | No | enum | `'good'` | One of Good, Needs maintenance, Out of service; free change by System Admin ([PRD-014](prds/PRD-014-asset-statuses.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md)) ([DB-005](#db-005)) |
| `location` | geography(Point,4326) | No | GiST index |  | Required point inside Saudi Arabia; metre-based distance ([PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md)) ([DB-006](#db-006)) |
| `photo_path` | text | Yes |  |  | Optional single photo stored on local disk; nullable; retained with the asset ([PRD-020](prds/PRD-020-asset-photo.md)) ([DB-013](#db-013)) |
| `notes` | text | Yes |  |  | Optional free text, at most 1,000 characters ([PRD-013](prds/PRD-013-asset-core-data-fields.md)) |
| `created_by_user_id` | uuid | No | FK → `users(id)` ON DELETE RESTRICT |  | Creator; accounts are never deleted ([PRD-003](prds/PRD-003-account-management.md)) ([DB-003](#db-003)) |
| `created_at` | timestamptz | No |  | `now()` | Registration date; not editable and unchanged by edits/status/soft delete ([PRD-023](prds/PRD-023-asset-registration-date.md)) ([DB-008](#db-008)) |
| `updated_at` | timestamptz | No |  | `now()` | Maintained on update ([DB-008](#db-008)) |
| `deleted_at` | timestamptz | Yes | partial indexes exclude non-null | `NULL` | Soft-delete marker; non-null means deleted from lists, search, map, dashboard; never auto-purged; no restore ([PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md)) ([DB-007](#db-007)) |

Indexes:
- `uix_users_username_lower`: UNIQUE(`lower(username)`) — case-insensitive unique username across all accounts ([PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)).
- `uix_asset_categories_name_ar`: UNIQUE(`name_ar`) — unique Arabic name.
- `uix_asset_categories_name_en_lower`: UNIQUE(`lower(trim(name_en))`) — case-insensitive unique English name.
- `uix_assets_asset_number`: UNIQUE(`asset_number`) — unique asset number.
- `ix_assets_category_id`: btree(`category_id`) — category filter and dashboard by category.
- `ix_assets_status`: btree(`status`) where `deleted_at IS NULL` — status filter and dashboard by status.
- `ix_assets_created_at`: btree(`created_at`) where `deleted_at IS NULL` — default newest-first ordering and registration-date range filter.
- `ix_assets_created_by`: btree(`created_by_user_id`) — creator lookup and FK performance.
- `gix_assets_location`: GiST(`location`) where `deleted_at IS NULL` — map bounds and 10 m proximity check.
- `gin_assets_name_search_trgm`: GIN(`name_search gin_trgm_ops`) where `deleted_at IS NULL` — partial normalized name search.
- `gin_assets_asset_number_trgm`: GIN(`asset_number gin_trgm_ops`) where `deleted_at IS NULL` — partial asset-number search.

### `assistant_conversations` ([DB-019](#db-019))
Purpose: private per-user AI assistant conversations; one row per chat. PRD sources: [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](prds/PRD-054-ai-assistant-shared-memory.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `id` | uuid | No | PK | app-generated UUID v7 | [DB-001](#db-001) |
| `user_id` | uuid | No | FK → `users(id)` ON DELETE RESTRICT |  | Owner; every query is scoped by the authenticated user's id; never from a request parameter ([PRD-050](prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md)) ([DB-019](#db-019)) |
| `title` | text | No | CHECK (`char_length(btrim(title)) BETWEEN 1 AND 100`) | derived from first user message: trimmed and truncated to 100 characters | Default title from the first user message; the owner can rename it to any non-empty title of at most 100 characters ([PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md)) ([DB-019](#db-019)) |
| `opencode_session_id` | text | Yes | UNIQUE (partial where not null) | `NULL` | Mapped OpenCode session execution detail; set when the session is created/rebuilt; not exposed to users; session storage is not the source of truth ([TDR-025](tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md), [TDR-029](tdrs/TDR-029-assistant-postgres-source-of-truth.md)) |
| `created_at` | timestamptz | No |  | `now()` | [DB-008](#db-008) |
| `updated_at` | timestamptz | No |  | `now()` | Updated on new message, rename, and title defaulting; used for newest-first listing ([PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md)) ([DB-008](#db-008)) |

Indexes:
- `ix_assistant_conversations_user_updated`: btree(`user_id`, `updated_at DESC`) — per-user chats list, newest first.
- `uix_assistant_conversations_opencode_session`: UNIQUE(`opencode_session_id`) where `opencode_session_id IS NOT NULL` — one conversation per mapped OpenCode session.
- `ix_assistant_conversations_user_id`: btree(`user_id`) — FK performance and owner-scoped lookups.

### `assistant_messages` ([DB-020](#db-020))
Purpose: ordered transcript events of an assistant conversation (single events table). PRD sources: [PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `id` | uuid | No | PK | app-generated UUID v7 | [DB-001](#db-001) |
| `conversation_id` | uuid | No | FK → `assistant_conversations(id)` ON DELETE CASCADE |  | Conversation the event belongs to; messages are permanently deleted with the conversation ([PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md)) ([DB-019](#db-019)) |
| `seq` | bigint | No | GENERATED ALWAYS AS IDENTITY, UNIQUE | identity | Monotonic insertion order used to list messages in conversation order deterministically ([DB-020](#db-020)) |
| `kind` | `assistant_message_kind` | No | enum |  | Event type: user message, assistant reply, write proposal, confirmation, cancellation, result, or error ([PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md)) ([DB-020](#db-020)) |
| `content` | text | No |  | `''` | User message text, assistant reply text, proposal summary, decision, result text, or localized error text; user text is stored before the model call so it survives model failure ([PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md)) |
| `metadata` | jsonb | Yes |  | `NULL` | Optional structured event data (for example proposal details, result identifiers, error code, language); never contains secrets, password hashes, or session data ([PRD-050](prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md)) |
| `pending_action_id` | uuid | Yes | FK → `assistant_pending_actions(id)` ON DELETE SET NULL | `NULL` | Links proposal, decision, and result events to the pending write action; read model returns proposal state from this link ([PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [TDR-028](tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md)) |
| `created_at` | timestamptz | No |  | `now()` | Event time ([DB-008](#db-008)) |

Indexes:
- `ix_assistant_messages_conversation_seq`: btree(`conversation_id`, `seq`) — load a conversation transcript in order.
- `ix_assistant_messages_pending_action_id`: btree(`pending_action_id`) where `pending_action_id IS NOT NULL` — lookup events linked to a pending action.

### `assistant_pending_actions` ([DB-021](#db-021))
Purpose: validated write-action proposals awaiting explicit confirmation, with their single-use lifecycle and result. PRD sources: [PRD-050](prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `id` | uuid | No | PK | app-generated UUID v7 | [DB-001](#db-001) |
| `conversation_id` | uuid | No | FK → `assistant_conversations(id)` ON DELETE CASCADE |  | Conversation in which the action was proposed; removed with the conversation ([PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md)) ([DB-021](#db-021)) |
| `user_id` | uuid | No | FK → `users(id)` ON DELETE RESTRICT |  | User who requested the action; confirm/cancel must match the authenticated user; the assistant cannot act for another user ([PRD-050](prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md)) ([DB-021](#db-021)) |
| `operation` | `assistant_action_type` | No | enum |  | Exact write operation proposed: asset add/edit/status/soft-delete or category add/edit/delete ([PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-051](prds/PRD-051-ai-assistant-task-and-question-scope.md)) ([DB-021](#db-021)) |
| `target_id` | uuid | Yes |  | `NULL` | Existing asset or category id for edit/status/soft-delete/delete operations; `NULL` for create operations; re-resolved and validated by the owning service at confirm time ([PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md)) |
| `payload` | jsonb | No |  |  | Validated proposed operation data (for example asset fields, category names, new status); used unchanged when the user confirms, so confirmation applies to exactly the summarized operation ([PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [TDR-028](tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md)) |
| `summary` | text | No |  |  | Human-readable summary shown to the user for confirmation ([PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md)) |
| `status` | `assistant_pending_action_status` | No | enum | `'pending'` | Lifecycle state; one pending action per conversation; transitions from `pending` to exactly one terminal state ([TDR-028](tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md)) ([DB-021](#db-021)) |
| `result` | jsonb | Yes |  | `NULL` | Actual outcome returned when confirmed (created/updated/deleted record identifier and summary data) ([PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md)) |
| `failure_reason` | text | Yes |  | `NULL` | Failure or rejection reason when a confirmed action fails validation/business rules; no partial change is recorded as success ([PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md)) |
| `expires_at` | timestamptz | No |  | `now() + interval '30 minutes'` (duration from environment configuration, default 30 minutes) | Pending actions older than this cannot be confirmed; an expired attempt transitions to `expired` ([TDR-028](tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md)) |
| `resolved_at` | timestamptz | Yes |  | `NULL` | When the action reached a terminal state (confirmed/executed, failed, cancelled, superseded, expired) |
| `created_at` | timestamptz | No |  | `now()` | Proposal time ([DB-008](#db-008)) |
| `updated_at` | timestamptz | No |  | `now()` | Updated on any state change ([DB-008](#db-008)) |

Indexes:
- `uix_assistant_pending_actions_one_pending`: UNIQUE(`conversation_id`) where `status = 'pending'` — at most one pending action per conversation; a new proposal supersedes the old one.
- `ix_assistant_pending_actions_user_status`: btree(`user_id`, `status`) — owner-scoped confirm/cancel checks and pending lookup.
- `ix_assistant_pending_actions_conversation_id`: btree(`conversation_id`) — FK performance and conversation transcript joins.
- `ix_assistant_pending_actions_expires_at`: btree(`expires_at`) where `status = 'pending'` — expiry checks.

### `assistant_memories` ([DB-022](#db-022))
Purpose: shared per-user assistant memory summary across all of that user's conversations. PRD sources: [PRD-054](prds/PRD-054-ai-assistant-shared-memory.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md).

| Field | Type | Null | Key / constraint | Default | Notes / PRD source |
|---|---|---|---|---|---|
| `user_id` | uuid | No | PK, FK → `users(id)` ON DELETE RESTRICT |  | Owner; exactly one memory row per user; created lazily on first remember/update; never shared across users ([PRD-054](prds/PRD-054-ai-assistant-shared-memory.md), [TDR-030](tdrs/TDR-030-assistant-shared-memory-summary.md)) ([DB-022](#db-022)) |
| `summary` | text | No |  | `''` | Compact human-readable summary of what the assistant remembers for this user; injected into that user's assistant turns; must not contain passwords, credentials, tokens, or secrets ([PRD-054](prds/PRD-054-ai-assistant-shared-memory.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md)) |
| `created_at` | timestamptz | No |  | `now()` | [DB-008](#db-008) |
| `updated_at` | timestamptz | No |  | `now()` | Updated whenever the summary is rewritten ([DB-008](#db-008)) |

Lifecycle: clearing a user's memory deletes their `assistant_memories` row (a missing row is equivalent to an empty summary) and does not touch `assistant_conversations` or `assistant_messages` ([PRD-054](prds/PRD-054-ai-assistant-shared-memory.md), [DB-022](#db-022)).

## Enumerations and lookup values
| Name | Allowed values | Allowed transitions | PRD source |
|---|---|---|---|
| `user_role` | `system_admin`, `viewer` | A System Admin may change another account's role between the two; never their own; never the last active System Admin | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-003](prds/PRD-003-account-management.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md) |
| `account_status` | `active`, `inactive` | A System Admin may enable or disable another account; never their own; never the last active System Admin | [PRD-003](prds/PRD-003-account-management.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) |
| `asset_status` | `good`, `needs_maintenance`, `out_of_service` | Any value to any other by a System Admin; new asset defaults to `good`; no history | [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md) |
| `assistant_message_kind` | `user_message`, `assistant_message`, `proposal`, `confirmation`, `cancellation`, `result`, `error` | Insert-only event rows; events are immutable after insert (errors and results are new rows, not edits) | [PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [DB-020](#db-020) |
| `assistant_action_type` | `asset_create`, `asset_update`, `asset_status_change`, `asset_soft_delete`, `category_create`, `category_update`, `category_delete` | Fixed set; no photo upload/removal operation ([PRD-051](prds/PRD-051-ai-assistant-task-and-question-scope.md)) | [PRD-051](prds/PRD-051-ai-assistant-task-and-question-scope.md), [PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [DB-021](#db-021) |
| `assistant_pending_action_status` | `pending`, `executed`, `failed`, `cancelled`, `superseded`, `expired` | `pending` → one terminal state only: confirm succeeds → `executed`; confirm rejected/error → `failed`; user cancels → `cancelled`; new proposal in the same conversation → `superseded`; confirm attempted after `expires_at` → `expired`; terminal states are final | [PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-028](tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [DB-021](#db-021) |

## Business rules and where they are enforced
| Rule (from PRD) | Enforced by | Mechanism | Decision ID |
|---|---|---|---|
| Exactly two roles; one role per account ([PRD-001](prds/PRD-001-user-roles-and-permissions.md)) | DB + application | `user_role` enum; backend authorization guards | [DB-005](#db-005) |
| Username unique case-insensitively across all accounts, including disabled ([PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)) | DB + application | Functional UNIQUE index `lower(username)`; duplicate error translated to a clear localized message | [DB-009](#db-009) |
| Accounts are never deleted; editing data never changes the password; reset is separate ([PRD-003](prds/PRD-003-account-management.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)) | DB + application | No delete endpoint; edit DTO omits password; reset endpoint updates only `password_hash` and `updated_at` | [DB-003](#db-003), [DB-016](#db-016) |
| At least one active System Admin ([PRD-009](prds/PRD-009-minimum-one-active-admin.md)) | Application | Transaction with row lock re-counts active System Admins before role change or disable | [DB-005](#db-005) |
| Passwords never stored or shown in plain text ([PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md)) | Application + DB | Only `password_hash` (Argon2id); API never returns it; logs never include it | [DB-016](#db-016) |
| Auto-generated, unique, read-only asset number ([PRD-017](prds/PRD-017-asset-number-generation.md)) | DB | `asset_number_seq` default expression + UNIQUE index; DTO rejects edits | [DB-002](#db-002) |
| Arabic and English category names required and unique within each language ([PRD-016](prds/PRD-016-category-fields-and-uniqueness.md)) | DB + application | UNIQUE(`name_ar`) and functional UNIQUE on `lower(trim(name_en))`; input limits 1–100 | [DB-009](#db-009), [DB-017](#db-017) |
| A category with any asset row, including soft-deleted, cannot be deleted ([PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md)) | DB + application | FK `category_id` ON DELETE RESTRICT; count query checks all rows | [DB-010](#db-010) |
| Asset name required ≤100 characters; notes optional ≤1,000; photo optional ([PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-020](prds/PRD-020-asset-photo.md)) | Application + DB | DTO validation mirrored in frontend; NOT NULL name/category/status/location/creator; nullable `photo_path` and `notes` | [DB-018](#db-018) |
| Asset status is one of three; default Good; free change ([PRD-014](prds/PRD-014-asset-statuses.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md)) | DB + application | `asset_status` enum NOT NULL DEFAULT `good`; admin-only update | [DB-005](#db-005) |
| Location required inside Saudi Arabia; 10 m same-category nearby warning ([PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md)) | DB + application | `geography(Point,4326)` NOT NULL + GiST; bounds validation in DTO/service; `ST_DWithin(location, :point, 10)` | [DB-006](#db-006) |
| Soft-deleted assets excluded from list, search, map, dashboard and counts; retained; still use category ([PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md)) | DB + application | `deleted_at` marker; all read queries filter `deleted_at IS NULL`; category guard does not filter | [DB-007](#db-007), [DB-010](#db-010) |
| Search by name or number with Arabic/English normalization; filters by category, status, inclusive registration-date range ([PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-026](prds/PRD-026-map-search-and-filtering.md)) | Application + DB | `name_search` normalized on write, trigram indexes, range on `created_at` computed in Riyadh timezone | [DB-011](#db-011) |
| Registration date automatic and immutable; stored UTC, displayed DD/MM/YYYY Riyadh ([PRD-023](prds/PRD-023-asset-registration-date.md), [PRD-042](prds/PRD-042-date-display-and-timezone.md)) | Application + DB | `created_at` set once; update DTO omits it | [DB-008](#db-008) |
| Photo file follows replace; retained for soft-deleted asset ([PRD-020](prds/PRD-020-asset-photo.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md)) | Application | Write new file before row update, remove previous file after commit; soft delete does not remove file | [DB-013](#db-013) |
| Dashboard total (all statuses), by category and by status, zero counts shown, soft-deleted excluded ([PRD-029](prds/PRD-029-dashboard-indicators.md), [PRD-030](prds/PRD-030-dashboard-zero-count-display.md), [PRD-031](prds/PRD-031-dashboard-total-scope.md)) | Application | Aggregate queries over `assets WHERE deleted_at IS NULL`; categories/statuses fetched from their tables and left-joined so zero counts appear | [DB-007](#db-007), [DB-011](#db-011) |
| No business audit tables or history ([PRD-044](prds/PRD-044-business-audit-and-technical-logging.md)) | Scope | No audit or status-history tables; technical logs are operational, not product data; assistant write actions are logged in technical/security logs only ([PRD-058](prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md)) | [DB-018](#db-018), [DB-023](#db-023) |
| Assistant conversations are private to their owner; no user, including System Admin, can list/open/rename/delete/continue another user's chat ([PRD-050](prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md)) | Application | Every conversation, message, and pending-action query is scoped by `user_id` from the authenticated session; `assistant_messages` access goes through its conversation's owner; another owner's id returns not found/forbidden with no data | [DB-019](#db-019), [DB-020](#db-020) |
| A new chat is saved to the owner's list on its first user message; its initial title is the trimmed first user message truncated to 100 characters and can be renamed to any non-empty title ≤100 characters ([PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md)) | Application + DB | Conversation created/updated in the same transaction as the first user message; `title` CHECK 1–100 after trimming; rename DTO rejects empty/whitespace and >100 | [DB-019](#db-019) |
| Deleting a chat permanently removes it and its messages; the owner can no longer open it ([PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md)) | DB + application | Hard delete of `assistant_conversations` in one transaction; FK cascades remove `assistant_messages` and `assistant_pending_actions`; OpenCode session cleanup is best-effort | [DB-019](#db-019), [DB-020](#db-020), [DB-021](#db-021) |
| User message is kept when the model fails; errors are stored in the conversation; no action is executed by the failed turn ([PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md)) | Application + DB | `user_message` row committed before calling the model; `error` event appended on failure; pending actions remain `pending` and are never confirmed by the failed turn | [DB-020](#db-020), [DB-021](#db-021) |
| Every write action requires explicit confirmation of the exact summarized operation; no write happens at proposal time; cancel/supersede/expiry prevent execution ([PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md)) | DB + application | Pending action starts `pending`; write tool only inserts it; confirm endpoint atomically updates `pending` → terminal state inside the transaction that executes via existing services; single partial unique index allows one `pending` per conversation; `expires_at` enforced and expired attempts marked `expired` | [DB-021](#db-021) |
| A double confirm or concurrent retry executes an action at most once; a failed confirmed action changes no business data and is not recorded as success ([PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md)) | DB + application | Conditional update `WHERE id = :id AND conversation_id = :c AND user_id = :u AND status = 'pending'` with row lock; if 0 rows affected, reject as already resolved; business write + state update share one transaction and roll back together on failure | [DB-021](#db-021) |
| Shared memory is per user, shared across that user's chats, viewable as a summary, and clearable; never stores secrets; never shared across users ([PRD-054](prds/PRD-054-ai-assistant-shared-memory.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md)) | Application + DB | `assistant_memories` keyed by `user_id` (PK/FK); all reads/writes use the session user's id; clear deletes the owner's row; memory tools strip/reject secrets before writing; no embeddings/vector store | [DB-022](#db-022) |
| Assistant write actions are recorded in technical/security logs with the assistant source marker, acting user, operation, entity/id, outcome, and timestamp; reads/cancelled proposals are not completed-write logs ([PRD-058](prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md)) | Application + logging | Structured log entry emitted from the confirm execution path through the existing backend logger; no database audit/log table; secrets excluded | [DB-023](#db-023) |

## Conventions
- **IDs** ([DB-001](#db-001)): UUID v7, generated by the application before insert; column type `uuid`.
- **Naming:** `snake_case` for tables and columns; modules in `SDD/ARCHITECTURE.md` use the same domain names.
- **Timestamps** ([DB-008](#db-008)): `timestamptz` stored in UTC; `created_at` defaults to `now()`; `updated_at` refreshed on update by the application. `assets.created_at` is the registration date ([PRD-023](prds/PRD-023-asset-registration-date.md)).
- **Money:** not applicable; no monetary values exist.
- **Delete policy** ([DB-007](#db-007)): assets are soft-deleted via `deleted_at`; accounts are never deleted; categories are hard-deleted only when no asset row references them.
- **Nullability:** `NOT NULL` unless a field is explicitly optional (`users` none; `asset_categories.description`, `assets.photo_path`, `assets.notes`, `assets.deleted_at` are nullable).
- **Enums** ([DB-005](#db-005)): native PostgreSQL enum types.
- **Username** ([DB-009](#db-009)): stored as entered; lookup and uniqueness use `lower(username)`; format enforced by backend DTO per [TDR-022](tdrs/TDR-022-validation-and-input-limits.md).
- **Category names** ([DB-009](#db-009)): `name_ar` compared in written form after trimming; `name_en` compared on `lower(trim(name_en))`; display uses the active UI language.
- **Search text** ([DB-011](#db-011)): `name_search` is derived from `name` and never displayed; normalization strips diacritics and tatweel and unifies alef/hamza and taa marbuta forms.
- **Assistant conversations** ([DB-019](#db-019)): titles are trimmed and limited to 1–100 characters; the default title comes from the first user message truncated to 100 characters; `assistant_conversations.updated_at` orders the owner's chats list newest first.
- **Assistant messages/events** ([DB-020](#db-020)): one append-only events table; `seq` is a bigint identity column used only for deterministic ordering; event rows are immutable after insert.
- **Assistant pending actions** ([DB-021](#db-021)): `payload` and `result` are `jsonb`; `operation` and `status` are native enums; at most one `pending` row exists per conversation (partial unique index); terminal rows are retained with their conversation until the conversation is deleted.
- **Assistant memory** ([DB-022](#db-022)): one row per user keyed by `user_id`; clearing deletes the row; there are no embeddings or vector columns.
- **No assistant audit table** ([DB-023](#db-023)): write-action logging goes to the existing technical/security log files per [PRD-044](prds/PRD-044-business-audit-and-technical-logging.md) and [PRD-058](prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md).

## Indexes and main queries
| Query / access pattern | Index or key that serves it | Table |
|---|---|---|
| Sign-in lookup by username (case-insensitive) and duplicate check on create/edit | `uix_users_username_lower` | `users` |
| Account list sorted by name or created date with 10-row pages | `created_at` index recommended for default order; name sort uses `lower(name)` | `users` |
| Category list and complete options feed | `uix_asset_categories_name_ar`, `uix_asset_categories_name_en_lower`, `created_at` | `asset_categories` |
| Asset by asset number or partial number search | `uix_assets_asset_number`, `gin_assets_asset_number_trgm` | `assets` |
| Partial search by asset name (normalized Arabic/English) | `gin_assets_name_search_trgm` | `assets` |
| Filter assets by category; dashboard counts by category | `ix_assets_category_id` | `assets` |
| Filter assets by status; dashboard counts by status | `ix_assets_status` | `assets` |
| Registration-date range and newest-first order | `ix_assets_created_at` | `assets` |
| Map assets and map bounds | `gix_assets_location` | `assets` |
| Nearby-asset warning within 10 m (same category, non-deleted, excluding current asset) | `gix_assets_location` + `ix_assets_category_id` + `ST_DWithin(location, :point, 10)` | `assets` |
| Block deletion of a category while any asset row uses it | `ix_assets_category_id` | `assets` |
| Owner's chats list newest first | `ix_assistant_conversations_user_updated` | `assistant_conversations` |
| Resolve a conversation from its mapped OpenCode session | `uix_assistant_conversations_opencode_session` | `assistant_conversations` |
| Load a conversation's messages in order | `ix_assistant_messages_conversation_seq` | `assistant_messages` |
| Pending write action for a conversation; enforce one pending per conversation | `uix_assistant_pending_actions_one_pending` | `assistant_pending_actions` |
| Owner-scoped confirm/cancel and pending/expiry lookup | `ix_assistant_pending_actions_user_status`, `ix_assistant_pending_actions_expires_at` | `assistant_pending_actions` |
| Read or clear one user's memory | PK `assistant_memories(user_id)` | `assistant_memories` |

## Data lifecycle and retention
- **Creation:** `created_at` set on insert; `updated_at` refreshed on update; asset number assigned from the sequence.
- **Assets:** soft delete sets `deleted_at`; the row and its photo remain; read endpoints exclude it; category-in-use checks include it; no automatic purge and no restore function exist ([PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md)).
- **Photos:** optional single file; replacing it writes the new file then removes the previous file after the row update succeeds; soft delete keeps the file; failed updates leave the previous file and row unchanged ([DB-013](#db-013)).
- **Accounts:** retained forever; disabling sets `status = 'inactive'`; no delete endpoint, no purge ([PRD-003](prds/PRD-003-account-management.md)).
- **Categories:** deleted only when no asset row references them ([PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md)).
- **History/audit:** no business-audit or status-history tables ([PRD-044](prds/PRD-044-business-audit-and-technical-logging.md)); assistant write actions are logged in technical/security logs only ([PRD-058](prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [DB-023](#db-023)).
- **Assistant conversations:** created (and added to the list) with the first user message; default title derived from that message; owner may rename; owner hard delete removes the conversation and cascades its messages and pending actions permanently; no automatic purge; OpenCode session cleanup is best-effort and its local storage is not authoritative ([PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [TDR-029](tdrs/TDR-029-assistant-postgres-source-of-truth.md), [DB-019](#db-019), [DB-020](#db-020)).
- **Assistant messages:** inserted in order; user message persisted before the model call; assistant reply/error/proposal/decision/result events persisted as they complete; retained until the conversation is deleted ([PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [DB-020](#db-020)).
- **Assistant pending actions:** created `pending` at proposal time; on a new proposal in the same conversation the previous pending row becomes `superseded`; confirm executes and marks `executed` or `failed` atomically with the business write; cancel marks `cancelled`; confirming after `expires_at` marks `expired` and executes nothing; terminal rows remain with the conversation and are deleted with it ([PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [TDR-028](tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md), [DB-021](#db-021)).
- **Assistant memory:** one row per user created lazily; summary rewritten by the assistant's memory capability; clearing deletes the row without changing conversations or messages; new and continued conversations after clearing no longer use cleared information ([PRD-054](prds/PRD-054-ai-assistant-shared-memory.md), [TDR-030](tdrs/TDR-030-assistant-shared-memory-summary.md), [DB-022](#db-022)).
- **Backups:** local trial procedure copies the database and uploads directory; no production schedule is imposed ([DB-015](#db-015), [TDR-017](tdrs/TDR-017-local-only-deferred-hosting.md)); assistant conversations, messages, pending actions, and memory are covered by the database backup like other application tables.

## Security and privacy of data
- `users.password_hash` stores Argon2id hashes only ([TDR-018](tdrs/TDR-018-password-hashing-argon2id.md)); plain-text passwords are never stored, logged, or returned.
- `users.name` and `users.username` are personal data; access is restricted by backend role guards ([PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-046](prds/PRD-046-security-requirements-baseline.md)).
- No email data is collected or stored ([PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md)).
- No session table: the stateless JWT is validated and the account status/role are re-read on each protected request ([TDR-014](tdrs/TDR-014-stateless-jwt-cookie.md)).
- Database credentials and storage paths come from environment configuration and are never committed ([TDR-017](tdrs/TDR-017-local-only-deferred-hosting.md)).
- Technical log content, levels, retention, and access are defined in the [Project Technical Specification](engineering-plan/PROJECT-TECHNICAL-SPEC.md); assistant write actions are logged there with the acting user id, assistant source marker, operation, entity/id, outcome, and timestamp, never secrets ([PRD-058](prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [DB-023](#db-023)).
- Assistant conversations, messages, pending-action payloads/summaries, and memory are personal data visible only to their owner; queries are scoped by the session user's id, and no user (including System Admin) can access another user's rows ([PRD-050](prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-054](prds/PRD-054-ai-assistant-shared-memory.md), [DB-019](#db-019), [DB-020](#db-020), [DB-021](#db-021), [DB-022](#db-022)).
- Assistant memory must never contain passwords, credentials, tokens, session data, or secrets; `assistant_messages.metadata` and pending-action payloads must not contain password hashes or session data ([PRD-046](prds/PRD-046-security-requirements-baseline.md), [PRD-050](prds/PRD-050-ai-assistant-access-and-permissions.md), [PRD-054](prds/PRD-054-ai-assistant-shared-memory.md)).
- OpenCode session ids stored in `assistant_conversations.opencode_session_id` are internal execution references and are never returned as user-visible identifiers that could be used to reach another user's session ([PRD-050](prds/PRD-050-ai-assistant-access-and-permissions.md), [TDR-029](tdrs/TDR-029-assistant-postgres-source-of-truth.md)).

## Migrations and seed data
- **Tool/policy:** TypeORM migrations; schema changes are versioned and tested against a fresh database ([TDR-013](tdrs/TDR-013-typeorm-migrations.md)). No SQL or migration file is written by this design step.
- **Extensions:** the initial migration enables `postgis` and `pg_trgm`; no new extension is needed for the assistant tables.
- **Assistant tables:** a new migration creates `assistant_conversations`, `assistant_pending_actions`, `assistant_messages`, and `assistant_memories` ([DB-019](#db-019) to [DB-022](#db-022)) plus their enum types and indexes; no seed rows are added for assistant data.
- **Seed data** (no scripts written here):
  - One first active System Admin created at setup from deployment-provided environment credentials, hashed with Argon2id, with no forced password change ([DB-004](#db-004)).
  - Three manageable bilingual categories: light poles (أعمدة الإنارة / Light poles), trees (الأشجار / Trees), guide signs (اللوحات الإرشادية / Guide signs) ([DB-012](#db-012), [PRD-043](prds/PRD-043-initial-category-data.md)).
  - Optional local demo dataset behind an explicit command for local demos and manual performance observation: 50 accounts, 10 categories, 10,000 assets, using disposable local credentials only ([DB-014](#db-014), [PRD-072](prds/PRD-072-performance-and-capacity-targets.md)); never run automatically against a shared database.

## Decision log
| ID | Decision | Source | Status | Options offered | Related | Date |
|---|---|---|---|---|---|---|
| <a id="db-001"></a>DB-001 | Primary keys are UUID v7 generated by the application | Default | Approved | A bigint identity (recommended in v1 analysis); B UUID v7; C ULID; D Not decided yet | [TDR-013](tdrs/TDR-013-typeorm-migrations.md) | 2026-12-16 |
| <a id="db-002"></a>DB-002 | Asset number is an immutable, unique, prefixed formatted string (`AST-` + zero-padded sequence) generated on insert | Open | Approved | A padded numeric sequence only; B prefixed `AST-` formatted string from a sequence; C reuse the primary key; D Not decided yet | [PRD-017](prds/PRD-017-asset-number-generation.md), [TDR-013](tdrs/TDR-013-typeorm-migrations.md) | 2026-12-16 |
| <a id="db-003"></a>DB-003 | Account rows are never hard-deleted; creator attribution is kept by FK `ON DELETE RESTRICT` | Derived | Approved | A nullable creator FK; B snapshot creator name; C keep accounts (active/inactive) and FK RESTRICT; D Not decided yet | [PRD-003](prds/PRD-003-account-management.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="db-004"></a>DB-004 | Seed one first active System Admin at setup from deployment-provided credentials; no forced initial password change | Open | Approved | A seed first admin at setup with deployment credentials; B one-time bootstrap CLI; C first-account self-registration; D Not decided yet | [PRD-002](prds/PRD-002-admin-only-account-provisioning.md), [PRD-009](prds/PRD-009-minimum-one-active-admin.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="db-005"></a>DB-005 | Native PostgreSQL enums for `user_role` (system_admin, viewer), `account_status` (active, inactive) and `asset_status` (good, needs_maintenance, out_of_service, default good) | Derived | Approved | A native PostgreSQL enums; B text + CHECK constraints; C lookup tables; D Not decided yet | [PRD-001](prds/PRD-001-user-roles-and-permissions.md), [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="db-006"></a>DB-006 | Asset location is required `geography(Point,4326)` with a GiST index; inside-Saudi-Arabia bounds checked by the application | Derived | Approved | A PostGIS geography point + GiST + application bounds check; B latitude/longitude numeric columns; C free-text location; D Not decided yet | [PRD-021](prds/PRD-021-asset-location-requirement.md), [PRD-033](prds/PRD-033-map-location-capture.md), [PRD-034](prds/PRD-034-nearby-asset-duplicate-warning.md), [TDR-008](tdrs/TDR-008-postgres-postgis.md) | 2026-12-16 |
| <a id="db-007"></a>DB-007 | Assets use soft delete via nullable `deleted_at`; rows are retained indefinitely, never auto-purged, and have no restore function | Derived | Approved | A nullable `deleted_at` retained forever; B boolean `is_deleted` only; C hard delete; D Not decided yet | [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md) | 2026-12-16 |
| <a id="db-008"></a>DB-008 | Timestamps are `timestamptz` stored in UTC; `created_at` defaults to `now()`, `updated_at` is updated by the application; `assets.created_at` is the immutable registration date displayed in Riyadh (UTC+3) as DD/MM/YYYY | Default | Approved | A `timestamptz` in UTC + Riyadh display; B local timestamps; C store formatted date text; D Not decided yet | [PRD-023](prds/PRD-023-asset-registration-date.md), [PRD-042](prds/PRD-042-date-display-and-timezone.md) | 2026-12-16 |
| <a id="db-009"></a>DB-009 | Uniqueness indexes: `users.username` unique on `lower(username)` across all accounts; category Arabic name unique after trim and English name unique on `lower(trim(name_en))`; `assets.asset_number` unique | Derived | Approved | A functional unique indexes as described; B application-only uniqueness checks; C case-sensitive unique columns; D Not decided yet | [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [PRD-017](prds/PRD-017-asset-number-generation.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="db-010"></a>DB-010 | `assets.category_id` FK is `ON DELETE RESTRICT` and counts soft-deleted rows, so a category in use cannot be deleted | Derived | Approved | A FK RESTRICT counting all asset rows; B application-only check; C cascade delete; D Not decided yet | [PRD-019](prds/PRD-019-asset-category-deletion-when-in-use.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md) | 2026-12-16 |
| <a id="db-011"></a>DB-011 | Search/filter indexes: GIN trigram on normalized asset name, btree on asset number, `category_id`, `status`, `created_at`, `deleted_at`, and stored normalized search text maintained by the application without changing displayed values | Open | Approved | A stored normalized search text + GIN trigram and btree filters on non-deleted rows; B full sequential scan; C external search engine; D Not decided yet | [PRD-022](prds/PRD-022-asset-search-and-filtering.md), [PRD-026](prds/PRD-026-map-search-and-filtering.md), [PRD-023](prds/PRD-023-asset-registration-date.md), [PRD-036](prds/PRD-036-registry-list-pagination-and-sorting.md) | 2026-12-16 |
| <a id="db-012"></a>DB-012 | Seed three manageable initial categories with Arabic and English names: light poles (أعمدة الإنارة / Light poles), trees (الأشجار / Trees), guide signs (اللوحات الإرشادية / Guide signs) | Default | Approved | A seed three manageable bilingual categories; B hard-coded immutable categories; C no initial categories; D Not decided yet | [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [PRD-043](prds/PRD-043-initial-category-data.md) | 2026-12-16 |
| <a id="db-013"></a>DB-013 | Asset photos are optional single files on local disk outside PostgreSQL via nullable `photo_path`; replacement removes the previous file after a successful save; files of soft-deleted assets are retained | Open | Approved | A local disk + nullable `photo_path` + storage abstraction and retained deleted-asset files; B photo bytes in PostgreSQL; C cloud object store; D Not decided yet | [PRD-020](prds/PRD-020-asset-photo.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md), [TDR-016](tdrs/TDR-016-photo-storage-local-disk.md) | 2026-12-16 |
| <a id="db-014"></a>DB-014 | An opt-in local demo seed generates the documented volume (50 accounts, 10 categories, 10,000 assets) for local demos and manual performance observation (wording updated 2026-12-27 under [TDR-045](tdrs/TDR-045-no-automated-testing-policy.md); the seed decision is unchanged) | Open | Approved | A opt-in `seed:demo` command for 50 accounts and 10,000 assets; B extend the default seed; C no demo dataset; D Not decided yet | [PRD-039](prds/PRD-039-first-release-scope-and-exclusions.md), [PRD-072](prds/PRD-072-performance-and-capacity-targets.md), [TDR-045](tdrs/TDR-045-no-automated-testing-policy.md) | 2026-12-16 |
| <a id="db-015"></a>DB-015 | Retention and backup: soft-deleted assets are retained with no purge or restore; local trial backup copies the PostgreSQL/PostGIS database and uploads directory | Derived | Approved | A retain all asset rows + document DB and uploads backup; B purge soft-deleted assets after a schedule; C no backup; D Not decided yet | [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-045](prds/PRD-045-soft-deleted-asset-retention.md), [TDR-017](tdrs/TDR-017-local-only-deferred-hosting.md) | 2026-12-16 |
| <a id="db-016"></a>DB-016 | `users` stores id, full name, username, password hash, role, account status, created_at, updated_at; no email column and no forced-password-change flag | Derived | Approved | A account columns without email or must_change_password; B keep an optional email column; C separate profile table; D Not decided yet | [PRD-006](prds/PRD-006-username-and-authentication.md), [PRD-011](prds/PRD-011-initial-password-and-reset.md), [PRD-047](prds/PRD-047-account-core-fields-and-edit-reset-separation.md) | 2026-12-16 |
| <a id="db-017"></a>DB-017 | `asset_categories` stores bilingual required names `name_ar` and `name_en` plus optional `description` up to 500 characters | Derived | Approved | A bilingual name columns + optional description; B single name column with translation table; C JSON names; D Not decided yet | [PRD-015](prds/PRD-015-asset-category-management.md), [PRD-016](prds/PRD-016-category-fields-and-uniqueness.md), [TDR-022](tdrs/TDR-022-validation-and-input-limits.md) | 2026-12-16 |
| <a id="db-018"></a>DB-018 | `assets` stores immutable asset number and registration date, required name/category/status/location/creator, optional photo and notes, and `deleted_at`; status changes are free and unhistoried | Derived | Approved | A single assets table with the listed fields; B separate status history table; C split location table; D Not decided yet | [PRD-013](prds/PRD-013-asset-core-data-fields.md), [PRD-014](prds/PRD-014-asset-statuses.md), [PRD-018](prds/PRD-018-asset-soft-deletion.md), [PRD-038](prds/PRD-038-asset-status-assignment-and-changes.md) | 2026-12-16 |
| <a id="db-019"></a>DB-019 | `assistant_conversations` holds per-user chats (id, user_id FK RESTRICT, title 1–100 with default from the first user message truncated to 100 characters, nullable unique `opencode_session_id`, timestamps), listed newest first by `(user_id, updated_at)` | Open | Approved | A default title from the first user message (trimmed, ≤100 chars); B fixed default placeholder; C model-generated title; D Not decided yet | [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [TDR-029](tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-025](tdrs/TDR-025-assistant-opencode-sdk-embedded-runtime.md) | 2026-12-24 |
| <a id="db-020"></a>DB-020 | Conversation events use one append-only `assistant_messages` table: id, conversation FK CASCADE, bigint identity `seq` for ordering, `kind` enum (`user_message`, `assistant_message`, `proposal`, `confirmation`, `cancellation`, `result`, `error`), text `content`, nullable `metadata` JSONB, nullable `pending_action_id` FK SET NULL, created_at | Open | Approved | A one events table with kind enum, content, metadata JSONB, pending_action_id, bigint identity sequence; B separate tables for messages and action events; C transcript JSONB array per conversation; D Not decided yet | [PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-053](prds/PRD-053-ai-assistant-per-user-chats-page.md), [PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-029](tdrs/TDR-029-assistant-postgres-source-of-truth.md), [TDR-031](tdrs/TDR-031-assistant-sse-streaming-api.md) | 2026-12-24 |
| <a id="db-021"></a>DB-021 | `assistant_pending_actions` stores validated write proposals (conversation FK CASCADE, user FK RESTRICT, operation enum, nullable target_id, payload JSONB, summary, status enum pending/executed/failed/cancelled/superseded/expired, result JSONB, failure_reason, expires_at default +30 min, resolved_at, timestamps) with a partial unique index allowing one `pending` row per conversation | Derived | Approved | A one row per proposal with JSONB payload/result and partial unique pending index; B typed columns per operation; C separate table per operation type; D Not decided yet | [PRD-052](prds/PRD-052-ai-assistant-write-confirmation.md), [PRD-056](prds/PRD-056-ai-assistant-error-and-unavailable-model.md), [TDR-028](tdrs/TDR-028-assistant-server-side-pending-action-confirmation.md) | 2026-12-24 |
| <a id="db-022"></a>DB-022 | `assistant_memories` stores one row per user (`user_id` PK/FK RESTRICT, `summary` text, timestamps); clearing deletes the row and leaves conversations/messages unchanged; no embeddings or vector columns | Open | Approved | A one text summary row per user; B summary + structured JSONB entries; C multiple memory rows per user; D Not decided yet | [PRD-054](prds/PRD-054-ai-assistant-shared-memory.md), [TDR-030](tdrs/TDR-030-assistant-shared-memory-summary.md) | 2026-12-24 |
| <a id="db-023"></a>DB-023 | No audit or history table is added for assistant actions; executed write actions are logged as structured entries in the existing technical/security logs with the assistant source marker | Derived | Approved | A assistant-only audit table in Postgres; B technical/security logs only with no audit table; C full business audit trail for all actions; D Not decided yet | [PRD-044](prds/PRD-044-business-audit-and-technical-logging.md), [PRD-058](prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md), [DB-018](#db-018) | 2026-12-24 |

## Approval status

All decisions [DB-001](#db-001) to [DB-018](#db-018) are `Approved` by the technical owner on 2026-12-16 in the Engineering Planning & Technical Specifications stage ([approval record](open-questions/APPROVALS-2026-12-16.md)). Product Design and the design-system decisions were approved separately on 2026-12-16. No database change is implemented by these approvals; implementation waits for `Ready` tasks.

The AI assistant decisions [DB-019](#db-019) to [DB-023](#db-023) are `Approved` by the technical owner's written answers on 2026-12-24 recorded in [ANSWERS-2026-12-24-ai-assistant-tdrs.md](open-questions/ANSWERS-2026-12-24-ai-assistant-tdrs.md): title default from the first message, one events table, one text memory summary per user, and the conflict resolution to log assistant write actions in technical/security logs only ([PRD-058](prds/PRD-058-ai-assistant-action-logging-in-technical-logs.md)). No schema is implemented by these approvals.

## Blocked
None.
