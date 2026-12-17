import { SYSTEM_ADMIN_ROLE, type SystemRole } from '@/shared/lib/roles'
import type { FeatureRouteEntry } from '@/shared/types/route-manifest'

/** Result of Vite's eager `import.meta.glob` over feature route files. */
export type FeatureRouteModuleMap = Record<string, unknown>

/** Built-in admin-only path metadata enforced before a feature manifest exists. */
export interface BuiltInRouteRole {
  readonly path: string
  readonly allowedRoles: readonly SystemRole[]
}

export const BUILTIN_ADMIN_ROUTES: readonly BuiltInRouteRole[] = [
  { path: '/categories', allowedRoles: [SYSTEM_ADMIN_ROLE] },
  { path: '/accounts', allowedRoles: [SYSTEM_ADMIN_ROLE] },
  { path: '/assets/new', allowedRoles: [SYSTEM_ADMIN_ROLE] },
  { path: '/assets/:id/edit', allowedRoles: [SYSTEM_ADMIN_ROLE] },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isSystemRole(value: unknown): value is SystemRole {
  return value === 'system_admin' || value === 'viewer'
}

function isFeatureRouteEntry(value: unknown): value is FeatureRouteEntry {
  if (!isRecord(value)) {
    return false
  }

  if (typeof value.path !== 'string' || !value.path.startsWith('/')) {
    return false
  }

  if (value.element === undefined || value.element === null) {
    return false
  }

  if (
    value.allowedRoles !== undefined &&
    (!Array.isArray(value.allowedRoles) ||
      !value.allowedRoles.every(isSystemRole))
  ) {
    return false
  }

  return true
}

function extractEntries(value: unknown): readonly FeatureRouteEntry[] {
  if (Array.isArray(value)) {
    return value.filter(isFeatureRouteEntry)
  }

  if (!isRecord(value)) {
    return []
  }

  if (Array.isArray(value.routes)) {
    return value.routes.filter(isFeatureRouteEntry)
  }

  if ('default' in value) {
    return extractEntries(value.default)
  }

  return []
}

/**
 * Normalizes the eager glob result into unique route entries. Feature modules
 * may export an array as `routes`, a default array, or `{ routes }`; entries
 * with invalid paths/roles are ignored so one bad module cannot crash the app.
 */
export function collectFeatureRoutes(
  modules: FeatureRouteModuleMap,
): FeatureRouteEntry[] {
  const routesByPath = new Map<string, FeatureRouteEntry>()

  for (const moduleKey of Object.keys(modules).sort()) {
    for (const entry of extractEntries(modules[moduleKey])) {
      routesByPath.set(entry.path, entry)
    }
  }

  return [...routesByPath.values()]
}
