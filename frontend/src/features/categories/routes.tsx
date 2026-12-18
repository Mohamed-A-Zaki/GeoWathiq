import { SYSTEM_ADMIN_ROLE } from '@/shared/lib/roles'
import type { FeatureRouteEntry } from '@/shared/types/route-manifest'
import { CategoriesPage } from './pages/CategoriesPage'

/**
 * System Admin-only categories route manifest consumed by the app router
 * (TASK-007 route manifest contract, PRD-001, PRD-007). A Viewer sees the
 * shared localized not-authorized view from the route role guard.
 */
export const routes: FeatureRouteEntry[] = [
  {
    path: '/categories',
    element: <CategoriesPage />,
    allowedRoles: [SYSTEM_ADMIN_ROLE],
  },
]
