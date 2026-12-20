import type { ReactNode } from 'react'
import type { SystemRole } from '../lib/roles'

/**
 * Route manifest contract for feature-owned routes (TASK-007, ARCH-031).
 *
 * A feature exports its dashboard/route entries from a file matching
 * `frontend/src/features/<feature>/routes*.{ts,tsx}` as a named `routes`
 * export, a default export, or `{ routes }`. The app router discovers those
 * files with `import.meta.glob` and registers each entry below the protected
 * layout, wrapped by the role guard.
 */
export interface FeatureRouteEntry {
  /** Absolute route path, e.g. `/`, `/assets`, or `/assets/:id/edit`. */
  path: string
  /** Page element rendered inside the authenticated shell. */
  element: ReactNode
  /**
   * Roles allowed to open the route. Omitted or empty means every
   * authenticated role; a mismatch renders the localized not-authorized view.
   */
  allowedRoles?: readonly SystemRole[]
}

/** Shape accepted from a discovered feature route module. */
export type FeatureRouteManifest =
  | readonly FeatureRouteEntry[]
  | { readonly routes: readonly FeatureRouteEntry[] }
