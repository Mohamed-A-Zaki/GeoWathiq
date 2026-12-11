# TDR-016: Asset photo storage on local disk with a storage abstraction

- **Status:** Approved
- **Date:** 2026-12-11
- **Related:** [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-013](../prds/PRD-013-asset-core-data-fields.md)

## Context
Every asset requires exactly one photo ([PRD-020](../prds/PRD-020-asset-photo.md)). The system runs locally for now and is an internal deployment for about 10,000 assets. Photo files must be stored durably and served back to the app.

## Options offered and your choice
**Question:** Where are the required asset photos stored?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Local disk + storage abstraction | Yes | Yes |
| B | S3-compatible object storage |  |  |
| C | Not decided yet |  |  |

**Outcome:** Approved: option A chosen.

## Decision
Asset photos are stored on the server's local filesystem in a configured uploads directory. The backend accesses storage through a small abstraction (interface) so the implementation can be swapped to object storage later without changing business logic. The database stores the photo reference/path, not the binary.

## Options considered
### Option A: Local disk + storage abstraction (chosen)
- Pros: no extra service, simple for local/internal use, easy backup with the filesystem.
- Cons: tied to one server's disk; scaling and redundancy are limited.
### Option B: S3-compatible object storage
- Pros: durable, scalable, easy to back up and serve.
- Cons: adds a service (MinIO or cloud S3) and credentials to operate.
- Why not: unnecessary for local-only, 10,000-asset internal use.

## Consequences
- Positive: simplest working storage with a clear migration path.
- Negative / trade-offs we accept: not redundant; disk capacity must be monitored.
- Follow-ups: max file size, allowed types, and the storage path convention are defined in `SDD/ARCHITECTURE.md` and the database design.

## Verification
Uploading a photo for an asset stores a file on disk, the asset record references it, and the photo is displayed in asset details ([PRD-025](../prds/PRD-025-map-asset-details.md)).

## Revisit when
The system moves to multi-instance deployment or needs durable off-host storage.
