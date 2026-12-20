# TDR-022: Validation rules and input limits for accounts and categories

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-006](../prds/PRD-006-username-and-authentication.md), [PRD-011](../prds/PRD-011-initial-password-and-reset.md), [PRD-013](../prds/PRD-013-asset-core-data-fields.md), [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md), [PRD-047](../prds/PRD-047-account-core-fields-and-edit-reset-separation.md), [TDR-012](TDR-012-rest-api-openapi.md), [TDR-018](TDR-018-password-hashing-argon2id.md)

## Context
The business owner directed (implementation note N-02, 2026-12-16) that input limits for usernames and category names must be added in the appropriate decisions before implementation. Product rules already set asset name ≤100 characters, notes ≤1,000 characters, and photo ≤5 MB. The technical validation values and enforcement mechanism need to be decided before tasks can start.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Apply field-level limits and normalization below: username 3–50 ASCII chars, full name ≤100, category Arabic/English names 1–100, description ≤500, password 8–128; enforce on backend and mirror in frontend | ✅ | ✅ |
| B | Allow unlimited text for usernames and category names and validate only HTML/DB limits |  | |
| C | Use shorter limits: username 4–20, category names 1–50, description ≤200, password 8–64 |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: option A chosen by the technical owner on 2026-12-16, with these exact rules and limits:

| Field | Rule | Enforced where |
|---|---|---|
| Username | Required; trimmed; 3–50 characters; allowed characters `A-Z a-z 0-9 . _ -`; no whitespace; stored as entered but uniqueness compared on `lower(username)` across all accounts including disabled | Backend DTO + DB unique functional index; frontend mirrors max/min and character hint |
| Full name | Required; trimmed; 1–100 characters; any Unicode text | Backend + frontend |
| Password | Required at create/reset; 8–128 characters; case-sensitive; control characters allowed only if printable; never trimmed silently; no forced change | Backend + frontend; Argon2id hashing per [TDR-018](TDR-018-password-hashing-argon2id.md) |
| Category Arabic name | Required; trimmed; 1–100 characters; unique among Arabic names after trimming (written-form comparison per [PRD-016](../prds/PRD-016-category-fields-and-uniqueness.md)) | Backend + DB unique index; frontend mirrors limit |
| Category English name | Required; trimmed; 1–100 characters; unique among English names case-insensitively | Backend + DB unique functional index on `lower(trim(name_en))`; frontend mirrors limit |
| Category description | Optional; trimmed; at most 500 characters | Backend + frontend |
| Asset name | Required; trimmed; at most 100 characters (business rule [PRD-013](../prds/PRD-013-asset-core-data-fields.md)) | Backend + frontend |
| Asset notes | Optional; at most 1,000 characters (business rule [PRD-013](../prds/PRD-013-asset-core-data-fields.md)) | Backend + frontend |
| Asset photo | Optional; one file; JPG or PNG detected by extension and magic bytes; at most 5 MB (5,242,880 bytes as the test threshold) | Backend upload validation + frontend pre-check; [PRD-020](../prds/PRD-020-asset-photo.md) |

All validation is authoritative in the backend; the frontend mirrors the same rules and localizes messages in Arabic and English. Length counts Unicode code points unless a rule says ASCII; whitespace-only values fail the required check. Username normalization for lookup uses `lower(username)` and does not alter the stored display value. Validation errors return field-specific machine-readable codes plus a localized message key; plain-text passwords are never echoed. Category creation/editing rejects duplicates before commit and translates database unique violations into a clear duplicate error.

## Options considered
### Option A: Apply field-level limits and normalization below: username 3–50 ASCII chars, full name ≤100, category Arabic/English names 1–100, description ≤500, password 8–128; enforce on backend and mirror in frontend (recommended)
- Pros: Directly implements owner note N-02; practical limits for a government web app; enough room for bilingual category names and reasonable passwords; reuses existing DTO/DTO validation stack.
- Cons: Asset photo byte threshold must be applied consistently in tests.
### Option B: Allow unlimited text for usernames and category names and validate only HTML/DB limits
- Pros: No arbitrary limits.
- Cons: Fails owner note N-02; allows abusive or absurd input, poor indexing/UX, and DB errors.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Use shorter limits: username 4–20, category names 1–50, description ≤200, password 8–64
- Pros: Tighter limits.
- Cons: Risk of rejecting valid usernames or Arabic/English category names; password max 64 is unnecessarily restrictive.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: complete validation baseline and clear DB constraints. Negative: existing v1 data/tests must be adjusted if any value exceeds the approved limits. Follow-ups: [TASK-005](../tasks/TASK-005-initial-schema-entities-and-constraints.md)/008/011/016 implement limits and tests; DATABASE.md reflects DB-enforced constraints.

## Verification
Boundary tests cover each limit (min-1, min, max, max+1) at API and UI levels; case-insensitive duplicate username and English category tests pass; Arabic duplicate test passes; asset name/notes/photo boundary tests pass; validation errors are localized and never include the password.

## Revisit when
Revisit if Arabic/English naming needs longer category names, usernames need Unicode/other characters, or the owner changes limits. Limits are recorded here and mirrored in both apps.

## v1 traceability
New v2 TDR (N-02); builds on v1 validation DTOs and [PRD-013](../prds/PRD-013-asset-core-data-fields.md) limits.
