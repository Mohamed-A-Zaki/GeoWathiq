import {
  Boxes,
  House,
  LayoutDashboard,
  Map as MapIcon,
  Tags,
  Users,
  type LucideIcon,
} from 'lucide-react'

/** The signed-in role that sees the admin-only navigation (PRD-001, PRD-008). */
export const SYSTEM_ADMIN_ROLE = 'system_admin'

export type NavigationKey =
  'home' | 'assets' | 'map' | 'users' | 'categories' | 'dashboard'

export interface NavigationItem {
  key: NavigationKey
  /** Canonical feature route; the feature task owns the page itself. */
  to: string
  icon: LucideIcon
  adminOnly: boolean
}

/**
 * Sidebar/nav model. Assets and Map are visible to both roles; Users,
 * Categories, and Dashboard are System Admin only (PRD-008, How step 2). Hidden
 * links are never the security boundary; server guards stay authoritative
 * (PRD-007).
 */
export const APP_NAVIGATION: readonly NavigationItem[] = [
  { key: 'home', to: '/', icon: House, adminOnly: false },
  { key: 'assets', to: '/assets', icon: Boxes, adminOnly: false },
  { key: 'map', to: '/map', icon: MapIcon, adminOnly: false },
  { key: 'users', to: '/users', icon: Users, adminOnly: true },
  { key: 'categories', to: '/categories', icon: Tags, adminOnly: true },
  {
    key: 'dashboard',
    to: '/dashboard',
    icon: LayoutDashboard,
    adminOnly: true,
  },
]

export function isSystemAdmin(role: string | undefined): boolean {
  return role === SYSTEM_ADMIN_ROLE
}

/** The navigation entries the current role may see (PRD-008). */
export function visibleNavigation(role: string | undefined): NavigationItem[] {
  return APP_NAVIGATION.filter((item) => !item.adminOnly || isSystemAdmin(role))
}

/** Localized role label key for the account menu and home page. */
export function roleLabelKey(role: string | undefined): string {
  return isSystemAdmin(role) ? 'roles.systemAdmin' : 'roles.viewer'
}
