import { env } from '@/shared/config/env'

function isAbsoluteUrl(value: string): boolean {
  return (
    /^(?:https?:)?\/\//i.test(value) ||
    value.startsWith('data:') ||
    value.startsWith('blob:')
  )
}

/**
 * Turns the API `photoUrl` into a URL the browser can load. The backend
 * returns an app-absolute API path such as `/api/v1/photos/<key>`, while
 * `env.apiBaseUrl` may be either the same-origin path (`/api/v1`) or a full
 * origin (`http://localhost:3000/api/v1`). The API path must not be prefixed
 * twice; relative paths (for example `/assets/<id>/photo`) still get the
 * configured API base. Absolute URLs (including `data:` and `blob:`) are
 * returned unchanged, and an empty value yields `undefined` so no broken
 * image is rendered (PRD-020, PRD-025, TDR-016).
 */
export function resolveAssetPhotoUrl(
  photoUrl?: string | null,
  version?: string | null,
  baseUrl: string = env.apiBaseUrl,
): string | undefined {
  if (!photoUrl) {
    return undefined
  }

  if (isAbsoluteUrl(photoUrl)) {
    return photoUrl
  }

  const base = baseUrl.replace(/\/+$/, '')
  const absoluteBase = /^(https?:\/\/[^/]+)(\/.*)?$/i.exec(base)
  const origin = absoluteBase?.[1] ?? ''
  const basePath = (absoluteBase ? (absoluteBase[2] ?? '') : base).replace(
    /\/+$/,
    '',
  )
  const path = photoUrl.startsWith('/') ? photoUrl : `/${photoUrl}`

  let resolvedPath: string
  if (!basePath || basePath === '/') {
    resolvedPath = `${origin}${path}`
  } else if (path === basePath || path.startsWith(`${basePath}/`)) {
    resolvedPath = `${origin}${path}`
  } else {
    resolvedPath = `${origin}${basePath}${path}`
  }

  if (!version) {
    return resolvedPath
  }

  // The photo endpoint returns no cache headers, so a changed asset would keep
  // showing the previous image at the same URL. The version busts that cache.
  const separator = resolvedPath.includes('?') ? '&' : '?'
  return `${resolvedPath}${separator}v=${encodeURIComponent(version)}`
}
