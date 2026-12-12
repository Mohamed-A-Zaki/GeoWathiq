# TASK-058: Asset photo URL on the edit and details views

- **Status:** Done
- **Date:** 2026-12-12
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Kind:** Fix
- **Depends on:** None
- **Blocked by:** None
- **Sources:** [PRD-020](../prds/PRD-020-asset-photo.md), [PRD-025](../prds/PRD-025-map-asset-details.md), [ARCH-038](../ARCHITECTURE.md#arch-038)
- **Touches:** `frontend/src/features/assets/lib/photo-url.ts`, `frontend/src/features/assets/index.ts`, `frontend/src/features/assets/components/AssetForm.tsx`, `frontend/src/features/map/components/AssetDetailsPanel.tsx`
- **Thread:** None
- **Issue:** [#64](https://github.com/Mohamed-A-Zaki/GeoWathiq/issues/64)

## What
The stored asset photo renders on the edit page preview and in the map details panel by resolving the API `photoUrl` against the API base URL.

**Out of scope:** the upload flow, the photo file endpoint, and the photo validation rules.

## Why
The API returns `photoUrl: "/assets/<id>/photo"` (relative, without the `/api/v1` prefix). The frontend uses it directly as an `<img src>`, so the browser resolves it against the SPA origin (`http://localhost:5173/assets/...`) instead of the API (`http://localhost:3000/api/v1/assets/...`). The request returns the SPA shell, so the image never shows (screenshot: edit page "Asset photo" is a broken image).

## How
1. Add `frontend/src/features/assets/lib/photo-url.ts` exporting `resolveAssetPhotoUrl(photoUrl?: string | null): string | undefined`: return `undefined` for an empty value, return the value unchanged when it is already absolute (`http(s)://` or `//`), otherwise join `env.apiUrl` (which already ends with `/api/v1`) and the leading-slash path.
2. Export it from `frontend/src/features/assets/index.ts`.
3. In `AssetForm.tsx`, pass `existingPhotoUrl={asset ? resolveAssetPhotoUrl(asset.photoUrl) : undefined}` to `AssetPhotoField`.
4. In `AssetDetailsPanel.tsx`, use `src={resolveAssetPhotoUrl(asset.photoUrl)}` (guard `undefined`).
5. Update the affected tests' expected `src` to the resolved absolute URL.

## Acceptance criteria
- **Given** an asset whose `photoUrl` is `/assets/<id>/photo`, **When** the edit page renders, **Then** the preview `<img>` `src` is `${VITE_API_URL or http://localhost:3000/api/v1}/assets/<id>/photo`.
- **Given** an asset with an absolute `photoUrl`, **When** it is resolved, **Then** it is returned unchanged.
- **Given** an empty or null `photoUrl`, **When** it is resolved, **Then** no broken image is rendered.
- **Given** the map details panel, **When** it shows an asset photo, **Then** the `<img>` uses the resolved absolute URL.
- **Given** the frontend, **When** `tsc -b --noEmit` and `vitest run` execute, **Then** they pass.

## Blockers
- None.

## Open questions
- None.

## Planning decisions
**Q1:** Where should the absolute photo URL be built?

| # | Option | Recommended | Your choice |
|---|---|---|---|
| A | Frontend helper joining `env.apiUrl` with the relative `photoUrl` | ✅ | ✅ |
| B | Backend returns an absolute URL | | |
| C | Not decided yet | | |

**Outcome:** Approved: option A.

## Implementation record

### Result
Added `resolveAssetPhotoUrl` and used it in the asset form preview and the map details panel; tests now expect the resolved absolute URL.

### Verification
| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `vitest run` (frontend, 95 tests) | Pass |
| `npm run build` | Pass |

## Spec changes
None.
