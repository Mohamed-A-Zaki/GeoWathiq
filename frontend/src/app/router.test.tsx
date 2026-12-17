import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchMe, signIn, signOut } from '@/features/auth/api/auth.api'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import { createAppRoutes } from './guards/app-routes'

vi.mock('@/features/auth/api/auth.api', () => ({
  fetchMe: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
}))

const ADMIN_USER = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Admin User',
  username: 'admin',
  role: 'system_admin',
  status: 'active',
} as const

const VIEWER_USER = {
  id: '22222222-2222-2222-2222-222222222222',
  name: 'Viewer User',
  username: 'viewer',
  role: 'viewer',
  status: 'active',
} as const

function renderApp(initialEntry: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(createAppRoutes(), {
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

describe('app router', () => {
  beforeEach(async () => {
    vi.mocked(fetchMe).mockReset()
    vi.mocked(signIn).mockReset()
    vi.mocked(signOut).mockReset()
    useSessionStore.setState({ user: null, status: 'loading' })
    window.localStorage.clear()
    await i18n.changeLanguage('en')
  })

  it('redirects an unauthenticated visitor to /login without rendering protected content', async () => {
    vi.mocked(fetchMe).mockRejectedValueOnce(
      new ApiError('UNAUTHORIZED', 'Unauthorized', undefined, 401),
    )
    const { router } = renderApp('/assets')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(
      screen.queryByRole('navigation', { name: 'Main navigation' }),
    ).not.toBeInTheDocument()
    expect(useSessionStore.getState().status).toBe('anonymous')
  })

  it('signs in, loads me, and routes to / inside the authenticated shell with the protected fallback', async () => {
    vi.mocked(fetchMe).mockResolvedValueOnce(ADMIN_USER)
    vi.mocked(signIn).mockResolvedValueOnce({ user: ADMIN_USER })
    const user = userEvent.setup()
    const { router, queryClient } = renderApp('/login')

    await user.type(screen.getByLabelText(/^Username/), 'admin')
    await user.type(screen.getByLabelText(/^Password/), 'secret-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Page not available yet',
      }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(
      screen.getByRole('navigation', { name: 'Main navigation' }),
    ).toBeInTheDocument()
    expect(fetchMe).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(queryClient.getQueryData(['auth', 'me'])).toEqual(ADMIN_USER)
    })
    expect(useSessionStore.getState()).toMatchObject({
      user: ADMIN_USER,
      status: 'authenticated',
    })
  })

  it('shows one generic localized error for invalid credentials and clears the password', async () => {
    vi.mocked(fetchMe).mockRejectedValueOnce(
      new ApiError('UNAUTHORIZED', 'Unauthorized', undefined, 401),
    )
    vi.mocked(signIn).mockRejectedValueOnce(
      new ApiError(
        'INVALID_CREDENTIALS',
        'Invalid username or password',
        undefined,
        401,
      ),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/login')

    await user.type(screen.getByLabelText(/^Username/), 'unknown.user')
    await user.type(screen.getByLabelText(/^Password/), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByText('Invalid username or password.'),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Invalid username or password.')).toHaveLength(1)
    expect(screen.getByLabelText(/^Password/)).toHaveValue('')
    expect(router.state.location.pathname).toBe('/login')
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument()
  })

  it.each(['/categories', '/accounts'])(
    'shows the localized not-authorized view to a Viewer on %s while staying signed in',
    async (path) => {
      vi.mocked(fetchMe).mockResolvedValueOnce(VIEWER_USER)
      const { router } = renderApp(path)

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Not authorized',
        }),
      ).toBeInTheDocument()
      expect(router.state.location.pathname).toBe(path)
      expect(useSessionStore.getState()).toMatchObject({
        user: VIEWER_USER,
        status: 'authenticated',
      })

      const navigation = screen.getByRole('navigation', {
        name: 'Main navigation',
      })
      expect(
        within(navigation)
          .getAllByRole('link')
          .map((link) => link.getAttribute('href')),
      ).toEqual(['/', '/assets', '/map'])
      expect(
        within(navigation).queryByRole('link', { name: 'Categories' }),
      ).not.toBeInTheDocument()
      expect(
        within(navigation).queryByRole('link', { name: 'Accounts' }),
      ).not.toBeInTheDocument()
    },
  )

  it('renders the localized not-authorized view on /unauthorized inside the shell', async () => {
    vi.mocked(fetchMe).mockResolvedValueOnce(VIEWER_USER)
    renderApp('/unauthorized')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Not authorized' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute(
      'href',
      '/',
    )
    expect(
      screen.getByRole('navigation', { name: 'Main navigation' }),
    ).toBeInTheDocument()
  })

  it('renders the localized protected fallback for an unknown protected path', async () => {
    vi.mocked(fetchMe).mockResolvedValueOnce(ADMIN_USER)
    const { router } = renderApp('/unknown-protected-path')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Page not available yet',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/This page is not ready yet/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/unknown-protected-path')
  })

  it('uses Arabic RTL labels for the protected fallback and sign-in page', async () => {
    await i18n.changeLanguage('ar')
    vi.mocked(fetchMe).mockResolvedValueOnce(ADMIN_USER)
    const { unmount } = renderApp('/unknown-protected-path')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'الصفحة غير متاحة بعد',
      }),
    ).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('rtl')
    unmount()

    useSessionStore.setState({ user: null, status: 'anonymous' })
    renderApp('/login')

    expect(
      screen.getByRole('heading', { level: 1, name: 'تسجيل الدخول' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^اسم المستخدم/)).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('signs out with POST /auth/sign-out, clears cached queries, and redirects to /login', async () => {
    vi.mocked(fetchMe).mockResolvedValueOnce(ADMIN_USER)
    vi.mocked(signOut).mockResolvedValueOnce(undefined)
    const user = userEvent.setup()
    const { router, queryClient } = renderApp('/')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Page not available yet',
      }),
    ).toBeInTheDocument()
    queryClient.setQueryData(['assets', 'list'], [{ id: 'asset-1' }])

    await user.click(screen.getByRole('button', { name: 'Account menu' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeInTheDocument()
    expect(signOut).toHaveBeenCalledTimes(1)
    expect(router.state.location.pathname).toBe('/login')
    expect(useSessionStore.getState().status).toBe('anonymous')
    expect(queryClient.getQueryData(['assets', 'list'])).toBeUndefined()
    expect(queryClient.getQueryData(['auth', 'me'])).toBeUndefined()
  })
})
