import { createElement } from 'react'
import { SYSTEM_ADMIN_ROLE, VIEWER_ROLE } from '@/shared/lib/roles'
import type { FeatureRouteEntry } from '@/shared/types/route-manifest'
import { AssetsPage } from './pages/assets-page'

/**
 * Asset registry route manifest consumed by the app router (TASK-007 route
 * manifest contract, TASK-025). `/assets` is available to both authenticated
 * roles; the page itself hides management controls from Viewers.
 */
export const routes: FeatureRouteEntry[] = [
  {
    path: '/assets',
    element: createElement(AssetsPage),
    allowedRoles: [SYSTEM_ADMIN_ROLE, VIEWER_ROLE],
  },
]
