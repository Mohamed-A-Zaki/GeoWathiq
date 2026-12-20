import { createElement } from 'react'
import { SYSTEM_ADMIN_ROLE } from '@/shared/lib/roles'
import type { FeatureRouteEntry } from '@/shared/types/route-manifest'
import { AssetFormPage } from './pages/asset-form-page'

/**
 * System Admin asset create/edit route manifest consumed by the app router
 * (TASK-016, TASK-007 route manifest contract, PRD-013). Viewers see the
 * shared localized not-authorized view from the route role guard.
 */
export const routes: FeatureRouteEntry[] = [
  {
    path: '/assets/new',
    element: createElement(AssetFormPage),
    allowedRoles: [SYSTEM_ADMIN_ROLE],
  },
  {
    path: '/assets/:id/edit',
    element: createElement(AssetFormPage),
    allowedRoles: [SYSTEM_ADMIN_ROLE],
  },
]
