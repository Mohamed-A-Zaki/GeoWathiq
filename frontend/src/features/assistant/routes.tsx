import { SYSTEM_ADMIN_ROLE, VIEWER_ROLE } from '@/shared/lib/roles'
import type { FeatureRouteEntry } from '@/shared/types/route-manifest'
import { AssistantChatsPage } from './pages/AssistantChatsPage'

/**
 * AI assistant chats page route manifest consumed by the app router (TASK-080,
 * PRD-050, ARCH-031, ARCH-056). `/assistant` is available to both authenticated
 * roles inside the shared shell; the backend scopes conversations by session.
 */
export const routes: FeatureRouteEntry[] = [
  {
    path: '/assistant',
    element: <AssistantChatsPage />,
    allowedRoles: [SYSTEM_ADMIN_ROLE, VIEWER_ROLE],
  },
]
