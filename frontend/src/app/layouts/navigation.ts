import {
  Boxes,
  LayoutDashboard,
  Map as MapIcon,
  Tags,
  Users,
  type LucideIcon,
} from 'lucide-react'
import {
  isSystemAdmin,
  roleLabelKey,
  SYSTEM_ADMIN_ROLE,
} from '@/shared/lib/roles'

export { isSystemAdmin, roleLabelKey, SYSTEM_ADMIN_ROLE }

export type NavigationKey =
  'assets' | 'map' | 'users' | 'categories' | 'dashboard'

export interface NavigationItem {
  key: NavigationKey
  /** Canonical feature route; the feature task owns the page itself. */
  to: string
  icon: LucideIcon
  adminOnly: boolean
}

/**
 * Sidebar/nav model. Assets and Map are visible to both roles; Dashboard,
 * Users, and Categories are System Admin only (PRD-008, PRD-037). Hidden links
 * are never the security boundary; server guards stay authoritative (PRD-007).
 * `/` is the admin Dashboard home (PRD-037).
 */
export const APP_NAVIGATION: readonly NavigationItem[] = [
  {
    key: 'dashboard',
    to: '/',
    icon: LayoutDashboard,
    adminOnly: true,
  },
  { key: 'assets', to: '/assets', icon: Boxes, adminOnly: false },
  { key: 'map', to: '/map', icon: MapIcon, adminOnly: false },
  { key: 'users', to: '/users', icon: Users, adminOnly: true },
  { key: 'categories', to: '/categories', icon: Tags, adminOnly: true },
]

/** The navigation entries the current role may see (PRD-008). */
export function visibleNavigation(role: string | undefined): NavigationItem[] {
  return APP_NAVIGATION.filter((item) => !item.adminOnly || isSystemAdmin(role))
}
