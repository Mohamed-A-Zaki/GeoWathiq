import { createElement } from 'react'
import { SYSTEM_ADMIN_ROLE, VIEWER_ROLE } from '@/shared/lib/roles'
import type { FeatureRouteEntry } from '@/shared/types/route-manifest'
import { AssetDetailsPage } from './pages/asset-details-page'

/**
 * Standalone read-only asset details route manifest (TASK-055, PRD-049,
 * DS-045). `/assets/:id` is available to both authenticated roles; the
 * admin-only create/edit paths stay in `routes-form.ts`.
 */
export const routes: FeatureRouteEntry[] = [
  {
    path: '/assets/:id',
    element: createElement(AssetDetailsPage),
    allowedRoles: [SYSTEM_ADMIN_ROLE, VIEWER_ROLE],
  },
]
