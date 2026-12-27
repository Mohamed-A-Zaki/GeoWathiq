import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchMe } from '@/features/auth/api/auth.api'
import { i18n } from '@/shared/i18n'
import type { SystemRole } from '@/shared/lib/roles'
import { useSessionStore } from '@/shared/stores/session.store'
import { createAppRoutes } from './app-routes'
import {
  collectFeatureRoutes,
  type FeatureRouteModuleMap,
} from './route-manifests'
import { routes as assetFormRoutes } from '@/features/assets/routes-form'
import { routes as assetViewRoutes } from '@/features/assets/routes-view'

vi.mock('@/features/auth/api/auth.api', () => ({
  fetchMe: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock('@/features/assets/pages/asset-details-page', () => ({
  AssetDetailsPage: () => <h1>Asset details route</h1>,
}))

vi.mock('@/features/assets/pages/asset-form-page', () => ({
  AssetFormPage: () => <h1>Asset form route</h1>,
}))

const USERS = {
  viewer: {
    id: 'viewer-1',
    name: 'Test Viewer',
    username: 'test.viewer',
    role: 'viewer',
    status: 'active',
  },
  system_admin: {
    id: 'admin-1',
    name: 'Test Admin',
    username: 'test.admin',
    role: 'system_admin',
    status: 'active',
  },
} as const

function renderApp(
  modules: FeatureRouteModuleMap,
  initialEntry: string,
  role: SystemRole = 'viewer',
) {
  vi.mocked(fetchMe).mockResolvedValueOnce(USERS[role])
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(createAppRoutes(modules), {
    initialEntries: [initialEntry],
  })

  const view = render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nextProvider>,
  )

  return { ...view, router, queryClient }
}

describe('collectFeatureRoutes', () => {
  it('accepts named routes, default arrays, { routes } objects, and direct arrays', () => {
    const namedEntry = {
      path: '/assets',
      element: <div>Assets</div>,
    }
    const defaultEntry = {
      path: '/map',
      element: <div>Map</div>,
      allowedRoles: ['viewer'] as const,
    }
    const objectEntry = {
      path: '/accounts',
      element: <div>Accounts</div>,
      allowedRoles: ['system_admin'] as const,
    }
    const directEntry = {
      path: '/direct',
      element: <div>Direct</div>,
    }
    const modules: FeatureRouteModuleMap = {
      '../features/map/routes.ts': { default: [defaultEntry] },
      '../features/accounts/routes.ts': { default: { routes: [objectEntry] } },
      '../features/assets/routes-list.ts': { routes: [namedEntry] },
      '../features/direct/routes.ts': [directEntry],
    }

    const routes = collectFeatureRoutes(modules)

    expect(routes.map((route) => route.path).sort()).toEqual([
      '/accounts',
      '/assets',
      '/direct',
      '/map',
    ])
    const adminRoute = routes.find((route) => route.path === '/accounts')
    expect(adminRoute?.allowedRoles).toEqual(['system_admin'])
    const viewerRoute = routes.find((route) => route.path === '/map')
    expect(viewerRoute?.allowedRoles).toEqual(['viewer'])
  })

  it('ignores malformed entries and keeps one entry per path deterministically', () => {
    const first = { path: '/duplicate', element: <div>First</div> }
    const second = { path: '/duplicate', element: <div>Second</div> }
    const modules: FeatureRouteModuleMap = {
      '../features/z-bad/routes.ts': {
        routes: [
          { path: 'no-leading-slash', element: <div>Bad path</div> },
          { path: '/no-element' },
          {
            path: '/bad-role',
            element: <div>Bad role</div>,
            allowedRoles: ['owner'],
          },
        ],
      },
      '../features/a-first/routes.ts': { routes: [first] },
      '../features/b-second/routes.ts': { default: { routes: [second] } },
    }

    const routes = collectFeatureRoutes(modules)

    expect(routes).toHaveLength(1)
    expect(routes[0].path).toBe('/duplicate')
    expect(routes[0].element).toBe(second.element)
  })
})

describe('feature-manifest router', () => {
  beforeEach(async () => {
    vi.mocked(fetchMe).mockReset()
    useSessionStore.setState({ user: null, status: 'loading' })
    await i18n.changeLanguage('en')
  })

  it('discovers and registers manifest routes for both roles inside the shell', async () => {
    const modules: FeatureRouteModuleMap = {
      '../features/assets/routes-list.ts': {
        routes: [{ path: '/assets', element: <h1>Assets route</h1> }],
      },
    }
    renderApp(modules, '/assets', 'viewer')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Assets route' }),
    ).toBeInTheDocument()
    const navigation = screen.getByRole('navigation', {
      name: 'Main navigation',
    })
    expect(
      within(navigation)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/', '/assistant', '/assets', '/map'])
    expect(
      within(navigation).queryByRole('link', { name: 'Categories' }),
    ).not.toBeInTheDocument()
    expect(
      within(navigation).queryByRole('link', { name: 'Accounts' }),
    ).not.toBeInTheDocument()
  })

  it('enforces manifest role metadata and keeps the Viewer signed in', async () => {
    const modules: FeatureRouteModuleMap = {
      '../features/admin/routes.ts': {
        default: {
          routes: [
            {
              path: '/admin-only',
              element: <h1>Admin-only route</h1>,
              allowedRoles: ['system_admin'],
            },
          ],
        },
      },
    }
    renderApp(modules, '/admin-only', 'viewer')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Not authorized' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Admin-only route' }),
    ).not.toBeInTheDocument()
    expect(useSessionStore.getState().status).toBe('authenticated')
    expect(useSessionStore.getState().user?.role).toBe('viewer')
  })

  it('allows a System Admin to open an admin manifest route', async () => {
    const modules: FeatureRouteModuleMap = {
      '../features/admin/routes.ts': {
        routes: [
          {
            path: '/admin-only',
            element: <h1>Admin-only route</h1>,
            allowedRoles: ['system_admin'],
          },
        ],
      },
    }
    renderApp(modules, '/admin-only', 'system_admin')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Admin-only route',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Not authorized' }),
    ).not.toBeInTheDocument()
  })

  it('lets a feature manifest override built-in admin path metadata', async () => {
    const modules: FeatureRouteModuleMap = {
      '../features/categories/routes.ts': {
        routes: [
          {
            path: '/categories',
            element: <h1>Categories route</h1>,
            allowedRoles: ['system_admin'],
          },
        ],
      },
    }
    const { unmount } = renderApp(modules, '/categories', 'viewer')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Not authorized' }),
    ).toBeInTheDocument()
    unmount()

    renderApp(modules, '/categories', 'system_admin')
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Categories route',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Page not available yet' }),
    ).not.toBeInTheDocument()
  })

  it('registers the dashboard index manifest at / when present', async () => {
    const modules: FeatureRouteModuleMap = {
      '../features/dashboard/routes.ts': {
        routes: [{ path: '/', element: <h1>Dashboard route</h1> }],
      },
    }
    renderApp(modules, '/', 'viewer')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Dashboard route' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Page not available yet' }),
    ).not.toBeInTheDocument()
  })

  it('shows the localized protected fallback on / and unknown paths without manifests', async () => {
    const { unmount } = renderApp({}, '/', 'viewer')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Page not available yet',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/This page is not ready yet/)).toBeInTheDocument()
    expect(
      screen.getByRole('navigation', { name: 'Main navigation' }),
    ).toBeInTheDocument()
    unmount()

    renderApp({}, '/not-a-real-page', 'viewer')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Page not available yet',
      }),
    ).toBeInTheDocument()
  })

  it('shows Not authorized to a Viewer on built-in admin paths before manifests exist', async () => {
    const { unmount } = renderApp({}, '/categories', 'viewer')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Not authorized' }),
    ).toBeInTheDocument()
    expect(useSessionStore.getState().status).toBe('authenticated')
    unmount()

    renderApp({}, '/accounts', 'viewer')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Not authorized' }),
    ).toBeInTheDocument()
  })

  it('shows the protected fallback to a System Admin on built-in admin paths before manifests exist', async () => {
    renderApp({}, '/categories', 'system_admin')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Page not available yet',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Not authorized' }),
    ).not.toBeInTheDocument()
  })

  it.each(['viewer', 'system_admin'] as const)(
    'matches /assets/:id to the details manifest for a %s',
    async (role) => {
      const modules: FeatureRouteModuleMap = {
        '../features/assets/routes-view.ts': { routes: assetViewRoutes },
        '../features/assets/routes-form.ts': { routes: assetFormRoutes },
      }
      renderApp(modules, '/assets/asset-1', role)

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Asset details route',
        }),
      ).toBeInTheDocument()
    },
  )

  it('keeps /assets/:id/edit admin-only and matches it ahead of /assets/:id', async () => {
    const modules: FeatureRouteModuleMap = {
      '../features/assets/routes-view.ts': { routes: assetViewRoutes },
      '../features/assets/routes-form.ts': { routes: assetFormRoutes },
    }

    const viewerView = renderApp(modules, '/assets/asset-1/edit', 'viewer')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Not authorized' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Asset form route' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Asset details route' }),
    ).not.toBeInTheDocument()
    viewerView.unmount()

    renderApp(modules, '/assets/asset-1/edit', 'system_admin')
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Asset form route',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Asset details route' }),
    ).not.toBeInTheDocument()
  })
})
