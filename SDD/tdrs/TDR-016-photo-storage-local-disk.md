# TDR-016: Optional asset photo storage on local disk behind a storage abstraction

- **Status:** Approved
- **Date:** 2026-12-16
- **Related:** [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-045](../prds/PRD-045-soft-deleted-asset-retention.md), [PRD-046](../prds/PRD-046-security-requirements-baseline.md)

## Context
An asset may have zero or one optional photo: JPG or PNG up to 5 MB, replaceable, and retained when the asset is soft-deleted along with the asset record. The v1 prototype stores photos on local disk through a storage abstraction.

## Options offered and your choice

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Keep local disk storage behind a storage interface, private to the API, optional photo_path column | ✅ | ✅ |
| B | Store photo bytes in PostgreSQL |  | |
| C | Use a cloud object store with external account credentials |  | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen by the technical owner on 2026-12-16 (written direction in the OpenCode session; see [APPROVALS-2026-12-16.md](../open-questions/APPROVALS-2026-12-16.md)).

## Decision
Approved: Keep a storage abstraction with a local-disk implementation writing to a configured private uploads directory outside the web root. `assets.photo_path` is nullable for the optional photo. Validate extension plus magic bytes for JPG/PNG and enforce the 5 MB size limit at the API boundary before saving. Generate non-guessable stored filenames; serve photos only through an authenticated API endpoint (or signed local route) so anonymous users cannot fetch them. Replacing a photo writes the new file before updating the row, then removes the old file; a failed update leaves the old photo intact. Soft-deleting an asset keeps its photo file; no purge occurs. The interface allows future KSA-hosted object storage without schema changes.

## Options considered
### Option A: Keep local disk storage behind a storage interface, private to the API, optional photo_path column (recommended)
- Pros: Reuses v1 storage code and local trial simplicity; keeps large binaries out of the database; future-proof via interface.
- Cons: Local disk requires backup/restore procedure and disk capacity planning; no automatic malware scanner unless added.
### Option B: Store photo bytes in PostgreSQL
- Pros: Transactional with rows.
- Cons: Bloats the database and backups; worse streaming performance; replacement churn.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option C: Use a cloud object store with external account credentials
- Pros: Scalable managed storage.
- Cons: Requires external account/credentials, possible paid service and hosting constraint approval; not needed for trial.
- Why not recommended: weaker fit with the approved PRDs, healthy v1 reuse, or trial constraints.
### Option D: Not decided yet
- Not chosen: leaving the decision open would block any task relying on this TDR.

## Consequences
Positive: simple, private, reusable. Negative: backups must include uploads directory; disk permissions must be restricted. Follow-ups: [TASK-012](../tasks/TASK-012-photo-storage-backend.md), [TASK-022](../tasks/TASK-022-backup-restore-and-log-operations.md), [DB-013](../DATABASE.md#db-013), and documented backup/restore.

## Verification
An asset saves without a photo; JPG/PNG up to 5 MB saves; other formats and oversized files are rejected; replacing leaves exactly one photo; soft-deleted asset retains its photo; anonymous photo request is denied.

## Revisit when
Revisit before production hosting if object storage, malware scanning, or multi-instance deployment is required.

## v1 traceability
v1 TDR-016; Adjust (optional photo, retained on soft delete, no hard delete).
