# PRD-020: Asset photo

- **Status:** Approved
- **Date:** 2026-12-15
- **Baseline:** v2 (current decision; it replaces the archived v1 required-photo record)
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-013](PRD-013-asset-core-data-fields.md), [PRD-025](PRD-025-map-asset-details.md)

## Context
The business lists a photo among the asset data. The business owner made the photo optional so registration is not blocked when a photo cannot be taken, and set the accepted formats and size limit.

## Options offered and your choice
**Question (BQ-011):** Is the asset photo required or optional, and how many photos per asset?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Optional, one photo | ✅ | ✅ |
| B | Required, one photo (v1) | | |
| C | Optional, multiple photos | | |
| D | Not decided yet | | |

**Outcome:** Approved: option A chosen on 2026-12-15, with JPG/PNG up to 5 MB and optional camera capture (see [ANSWERS-2026-12-15.md](../open-questions/ANSWERS-2026-12-15.md)).

## Decision
An asset can have zero or one photo. The photo is optional; an asset can be saved without one. When a photo is provided:

- accepted formats are JPG and PNG;
- the maximum file size is 5 MB;
- replacing the photo replaces the single stored image; the asset never holds more than one photo;
- direct camera capture is an optional enhancement, not a requirement.

The photo is shown with the asset details, including when an asset is selected on the map (see [PRD-025](PRD-025-map-asset-details.md)).

## Consequences
- An asset can be created and saved without a photo.
- A file in another format or above 5 MB is rejected with a clear validation message.
- Replacing a photo does not create a second photo.
- The interface may offer a camera shortcut where the device supports it, but the flow must also work with a normal file selection.
- Photo storage and compression are Engineering Planning decisions.

## Acceptance criteria
- **Given** a System Admin registering an asset, **When** they save without a photo, **Then** the asset is created.
- **Given** a JPG or PNG file of 5 MB or less, **When** the System Admin uploads it, **Then** the photo is saved and shown with the asset.
- **Given** a file in another format, **When** the System Admin uploads it, **Then** the system rejects it with a format error.
- **Given** a file larger than 5 MB, **When** the System Admin uploads it, **Then** the system rejects it with a size error.
- **Given** an asset with a photo, **When** the System Admin replaces it, **Then** the asset has exactly one photo, the new one.
- **Given** an asset without a photo, **When** its details are viewed, **Then** the page handles the missing photo without an error.
