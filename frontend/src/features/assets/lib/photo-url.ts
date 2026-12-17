import { env } from '@/shared/config/env'

/**
 * Turns the API `photoUrl` (a relative path such as `/assets/<id>/photo`)
 * into an absolute URL the browser can load from the API origin. Absolute
 * URLs (including `data:` and `blob:`) are returned unchanged, and an empty
 * value yields `undefined` so no broken image is rendered (PRD-020, PRD-025).
 */
export function resolveAssetPhotoUrl(
  photoUrl?: string | null,
  version?: string | null,
): string | undefined {
  if (!photoUrl) {
    return undefined
  }

  if (
    /^(?:https?:)?\/\//i.test(photoUrl) ||
    photoUrl.startsWith('data:') ||
    photoUrl.startsWith('blob:')
  ) {
    return photoUrl
  }

  const base = env.apiBaseUrl.replace(/\/+$/, '')
  const path = photoUrl.startsWith('/') ? photoUrl : `/${photoUrl}`
  const resolved = `${base}${path}`

  // The photo endpoint returns no cache headers, so a changed asset would keep
  // showing the previous image at the same URL. The version busts that cache.
  return version ? `${resolved}?v=${encodeURIComponent(version)}` : resolved
}
