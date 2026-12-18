import { createElement } from 'react'
import { SYSTEM_ADMIN_ROLE, VIEWER_ROLE } from '@/shared/lib/roles'
import type { FeatureRouteEntry } from '@/shared/types/route-manifest'
import { MapPage } from './pages/map-page'

/**
 * Interactive map route manifest consumed by the app router (TASK-007 route
 * manifest contract, TASK-019). `/map` is available to both authenticated
 * roles and stays read-only for every visitor.
 */
export const routes: FeatureRouteEntry[] = [
  {
    path: '/map',
    element: createElement(MapPage),
    allowedRoles: [SYSTEM_ADMIN_ROLE, VIEWER_ROLE],
  },
]
