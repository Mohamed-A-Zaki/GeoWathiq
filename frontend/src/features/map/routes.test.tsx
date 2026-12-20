import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchMe } from '@/features/auth/api/auth.api'
import { createAppRoutes } from '@/app/guards/app-routes'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { routes } from './routes'

vi.mock('@/features/auth/api/auth.api', () => ({
  fetchMe: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock('./pages/map-page', () => ({
  MapPage: () => <h1>Map route</h1>,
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

function renderMapRoute() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(
    createAppRoutes({
      '../features/map/routes.ts': { routes },
    }),
    { initialEntries: ['/map'] },
  )

  render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nextProvider>,
  )

  return router
}

describe('map route manifest', () => {
  beforeEach(async () => {
    vi.mocked(fetchMe).mockReset()
    useSessionStore.setState({ user: null, status: 'loading' })
    await i18n.changeLanguage('en')
  })

  it('registers /map for both authenticated roles', () => {
    expect(routes).toHaveLength(1)
    expect(routes[0]?.path).toBe('/map')
    expect([...(routes[0]?.allowedRoles ?? [])].sort()).toEqual([
      'system_admin',
      'viewer',
    ])
  })

  it.each(['viewer', 'system_admin'] as const)(
    'renders the map route inside the authenticated shell for a %s',
    async (role) => {
      const user = USERS[role]
      vi.mocked(fetchMe).mockResolvedValue(user)
      useSessionStore.setState({ user, status: 'authenticated' })

      renderMapRoute()

      expect(
        await screen.findByRole('heading', { name: 'Map route' }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('navigation', { name: 'Main navigation' }),
      ).toBeInTheDocument()
    },
  )

  it('redirects an unauthenticated visitor from /map to /login', async () => {
    vi.mocked(fetchMe).mockRejectedValue(new Error('unauthenticated'))
    useSessionStore.setState({ user: null, status: 'anonymous' })

    const router = renderMapRoute()

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/login')
    })
    expect(
      screen.queryByRole('heading', { name: 'Map route' }),
    ).not.toBeInTheDocument()
  })
})
