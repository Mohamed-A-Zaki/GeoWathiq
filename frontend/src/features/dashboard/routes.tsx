import type { FeatureRouteEntry } from '@/shared/types/route-manifest'
import { DashboardPage } from './pages/DashboardPage'

/**
 * Shared dashboard home route manifest consumed by the app router
 * (TASK-007 route manifest contract, PRD-008, PRD-037). `/` is open to both
 * authenticated roles with no role-based redirect.
 */
export const routes: FeatureRouteEntry[] = [
  {
    path: '/',
    element: <DashboardPage />,
  },
]
