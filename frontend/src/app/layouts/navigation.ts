import {
  Boxes,
  LayoutDashboard,
  Map as MapIcon,
  Sparkles,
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
  'dashboard' | 'assistant' | 'assets' | 'map' | 'categories' | 'accounts'

export interface NavigationItem {
  key: NavigationKey
  /** Canonical feature route; the feature task owns the page itself. */
  to: string
  icon: LucideIcon
  adminOnly: boolean
  /** Optional i18n namespace overriding the shell navigation labels. */
  labelNamespace?: string
  /** Optional i18n key overriding `nav.<key>`. */
  labelKey?: string
}

/**
 * Sidebar/nav model (PRD-037, ARCH-039, DS-046). Dashboard, AI assistant,
 * Assets, and Map are visible to both roles; Categories and Accounts are
 * System Admin only. Hidden links are never the security boundary; server
 * guards stay authoritative (PRD-007).
 */
export const APP_NAVIGATION: readonly NavigationItem[] = [
  { key: 'dashboard', to: '/', icon: LayoutDashboard, adminOnly: false },
  {
    key: 'assistant',
    to: '/assistant',
    icon: Sparkles,
    adminOnly: false,
    labelNamespace: 'assistant',
    labelKey: 'sidebarLabel',
  },
  { key: 'assets', to: '/assets', icon: Boxes, adminOnly: false },
  { key: 'map', to: '/map', icon: MapIcon, adminOnly: false },
  { key: 'categories', to: '/categories', icon: Tags, adminOnly: true },
  { key: 'accounts', to: '/accounts', icon: Users, adminOnly: true },
]

/** The navigation entries the current role may see (PRD-037, ARCH-039). */
export function visibleNavigation(role: string | undefined): NavigationItem[] {
  return APP_NAVIGATION.filter((item) => !item.adminOnly || isSystemAdmin(role))
}
