import type { FeatureRouteEntry } from '@/shared/types/route-manifest'
import { MyAccountPage } from './pages/MyAccountPage'

export const routes: FeatureRouteEntry[] = [
  { path: '/account', element: <MyAccountPage /> },
]
