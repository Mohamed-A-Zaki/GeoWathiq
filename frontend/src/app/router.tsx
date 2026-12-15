import { lazy, Suspense, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { AssetFormPage, AssetListPage } from '@/features/assets'
import { ChangePasswordPage, LoginPage } from '@/features/auth'
import { CategoriesPage } from '@/features/categories'
import { UsersPage } from '@/features/users'
import { isSystemAdmin } from '@/shared/lib/roles'
import { useSessionStore } from '@/shared/stores/session.store'
import { AppShell } from './layouts/AppShell'
import { ProtectedRoute } from './ProtectedRoute'
import { UnauthorizedPage } from './pages/UnauthorizedPage'

// Keep the map page out of the initial bundle and load it on demand.
const MapPage = lazy(() =>
  import('@/features/map').then((module) => ({ default: module.MapPage })),
)

// Keep the chart-heavy dashboard out of the initial bundle (DS-022).
const DashboardPage = lazy(() =>
  import('@/features/dashboard').then((module) => ({
    default: module.DashboardPage,
  })),
)

/** Suspense fallback while the lazy map route loads (How step 1). */
function MapRoute() {
  const { t } = useTranslation('map')

  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="flex min-h-[24rem] items-center justify-center text-sm text-muted-foreground"
        >
          {t('loading')}
        </div>
      }
    >
      <MapPage />
    </Suspense>
  )
}

/** Suspense fallback while the lazy dashboard route loads. */
function DashboardRoute() {
  const { t } = useTranslation('dashboard')

  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="flex min-h-[24rem] items-center justify-center text-sm text-muted-foreground"
        >
          {t('loading')}
        </div>
      }
    >
      <DashboardPage />
    </Suspense>
  )
}

/**
 * Keeps `/change-password` for must-change users only; a user without the flag
 * is sent back to the app (How step 1, PRD-035).
 */
function ChangePasswordRoute() {
  const mustChangePassword = useSessionStore(
    (state) => state.user?.mustChangePassword ?? false,
  )

  if (!mustChangePassword) {
    return <Navigate to="/" replace />
  }

  return <ChangePasswordPage />
}

/**
 * Role-based landing at `/`: a System Admin renders the lazy dashboard home and
 * a Viewer is sent to the asset registry (PRD-037, ARCH-039).
 */
export function LandingRoute() {
  const role = useSessionStore((state) => state.user?.role)

  if (isSystemAdmin(role)) {
    return <DashboardRoute />
  }

  return <Navigate to="/assets" replace />
}

/**
 * Admin-only area guard: a Viewer is sent to the 403 page (PRD-002, How step 2).
 */
export function SystemAdminRoute({ children }: { children: ReactNode }) {
  const role = useSessionStore((state) => state.user?.role)

  if (!isSystemAdmin(role)) {
    return <Navigate to="/403" replace />
  }

  return <>{children}</>
}

const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <LandingRoute /> },
      { path: 'assets', element: <AssetListPage /> },
      { path: 'map', element: <MapRoute /> },
      {
        path: 'dashboard',
        element: (
          <SystemAdminRoute>
            <Navigate to="/" replace />
          </SystemAdminRoute>
        ),
      },
      {
        path: 'assets/new',
        element: (
          <SystemAdminRoute>
            <AssetFormPage />
          </SystemAdminRoute>
        ),
      },
      {
        path: 'assets/:id/edit',
        element: (
          <SystemAdminRoute>
            <AssetFormPage />
          </SystemAdminRoute>
        ),
      },
      {
        path: 'users',
        element: (
          <SystemAdminRoute>
            <UsersPage />
          </SystemAdminRoute>
        ),
      },
      {
        path: 'categories',
        element: (
          <SystemAdminRoute>
            <CategoriesPage />
          </SystemAdminRoute>
        ),
      },
    ],
  },
  {
    path: '/403',
    element: (
      <ProtectedRoute>
        <UnauthorizedPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/change-password',
    element: (
      <ProtectedRoute allowMustChangePassword>
        <ChangePasswordRoute />
      </ProtectedRoute>
    ),
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
