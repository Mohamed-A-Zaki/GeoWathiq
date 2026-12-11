# FEAT-003: Interactive map

- **Status:** Designing
- **Date:** 2026-12-11
- **Epic:** None
- **Depends on:** [FEAT-001](FEAT-001-foundation-access.md), [FEAT-002](FEAT-002-asset-registry.md)
- **Issue:** [#3](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/3)

## Summary
Provide an interactive map for locating and reviewing assets geographically. It supports capturing an asset location, visualizing assets by status, and warning about nearby assets to avoid duplicates.

## In scope
- Set an asset's geographic location when registering it.
- Show all assets on the map and distinguish them by status.
- Show asset details when selected.
- Search and filter assets on the map.
- Detect nearby assets to avoid registering the same asset more than once.

## Out of scope
- Asset and category CRUD rules (lives in [FEAT-002](FEAT-002-asset-registry.md)).
- Access control and roles (lives in [FEAT-001](FEAT-001-foundation-access.md)).
