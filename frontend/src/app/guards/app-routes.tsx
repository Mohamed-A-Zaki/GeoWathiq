import type { ReactNode } from 'react'
import type { RouteObject } from 'react-router'
import { SignInPage } from '@/features/auth'
import type { FeatureRouteEntry } from '@/shared/types/route-manifest'
import { AppShell } from '../layouts/AppShell'
import { NotAuthorizedPage } from './NotAuthorizedPage'
import { ProtectedFallbackPage } from './ProtectedFallbackPage'
import { RequireAuth } from './RequireAuth'
import { RequireRole } from './RequireRole'
import {
  BUILTIN_ADMIN_ROUTES,
  collectFeatureRoutes,
  type FeatureRouteModuleMap,
} from './route-manifests'

function guardRouteElement(entry: FeatureRouteEntry): ReactNode {
  return (
    <RequireRole allowedRoles={entry.allowedRoles}>{entry.element}</RequireRole>
  )
}

function toRouteObject(entry: FeatureRouteEntry): RouteObject {
  const element = guardRouteElement(entry)

  if (entry.path === '/') {
    return { index: true, element }
  }

  return { path: entry.path.replace(/^\/+/, ''), element }
}

/**
 * Builds the v2 route tree (TASK-007 How steps 3-4). `/login` is public;
 * `/unauthorized` and every feature route live inside the protected shell.
 * Feature manifests override built-in admin path metadata for the same path,
 * and unmatched paths (including `/` before its manifest exists) render a
 * localized protected fallback.
 */
export function createAppRoutes(
  modules: FeatureRouteModuleMap = {},
): RouteObject[] {
  const manifestRoutes = collectFeatureRoutes(modules)
  const manifestPaths = new Set(manifestRoutes.map((route) => route.path))
  const builtInAdminRoutes: FeatureRouteEntry[] = BUILTIN_ADMIN_ROUTES.filter(
    (route) => !manifestPaths.has(route.path),
  ).map((route) => ({
    path: route.path,
    element: <ProtectedFallbackPage />,
    allowedRoles: route.allowedRoles,
  }))

  const protectedRoutes = [...manifestRoutes, ...builtInAdminRoutes]
  const hasIndexRoute = protectedRoutes.some((route) => route.path === '/')

  return [
    {
      path: '/login',
      element: <SignInPage />,
    },
    {
      path: '/',
      element: (
        <RequireAuth>
          <AppShell />
        </RequireAuth>
      ),
      children: [
        ...protectedRoutes.map(toRouteObject),
        ...(hasIndexRoute
          ? []
          : [{ index: true, element: <ProtectedFallbackPage /> }]),
        { path: 'unauthorized', element: <NotAuthorizedPage /> },
        { path: '*', element: <ProtectedFallbackPage /> },
      ],
    },
  ]
}
