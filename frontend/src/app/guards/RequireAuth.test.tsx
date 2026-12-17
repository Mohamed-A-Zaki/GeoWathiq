import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchMe } from '@/features/auth/api/auth.api'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import { RequireAuth } from './RequireAuth'

vi.mock('@/features/auth/api/auth.api', () => ({
  fetchMe: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
}))

const SIGNED_IN_USER = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Admin User',
  username: 'admin',
  role: 'system_admin',
  status: 'active',
} as const

function LoginProbe() {
  const location = useLocation()
  const state = location.state as { from?: string } | null

  return <div>Login page from {state?.from ?? 'unknown'}</div>
}

function renderProtectedRoute(initialEntry = '/protected') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/login" element={<LoginProbe />} />
            <Route
              path="/protected"
              element={
                <RequireAuth>
                  <div>Protected content</div>
                </RequireAuth>
              }
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

describe('RequireAuth boot session', () => {
  beforeEach(async () => {
    vi.mocked(fetchMe).mockReset()
    useSessionStore.setState({ user: null, status: 'loading' })
    await i18n.changeLanguage('en')
  })

  it('shows a loading state while the session query resolves and restores the user', async () => {
    let resolveMe: (value: typeof SIGNED_IN_USER) => void = () => undefined
    vi.mocked(fetchMe).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveMe = resolve
        }),
    )
    renderProtectedRoute()

    expect(screen.getByRole('status')).toHaveTextContent(
      'Checking your session…',
    )
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument()

    resolveMe(SIGNED_IN_USER)

    expect(await screen.findByText('Protected content')).toBeInTheDocument()
    expect(useSessionStore.getState()).toMatchObject({
      user: SIGNED_IN_USER,
      status: 'authenticated',
    })
  })

  it('clears the session and redirects to /login with the requested path on a 401', async () => {
    vi.mocked(fetchMe).mockRejectedValueOnce(
      new ApiError('UNAUTHORIZED', 'Unauthorized', undefined, 401),
    )
    renderProtectedRoute('/protected?tab=1')

    expect(
      await screen.findByText('Login page from /protected?tab=1'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument()
    expect(useSessionStore.getState().status).toBe('anonymous')
  })

  it('keeps the session and offers a retry on a 500 error', async () => {
    vi.mocked(fetchMe).mockRejectedValueOnce(
      new ApiError('SERVER_ERROR', 'Internal server error', undefined, 500),
    )
    renderProtectedRoute()

    expect(
      await screen.findByText('Could not check your session. Try again.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    expect(
      screen.queryByText('Login page from unknown'),
    ).not.toBeInTheDocument()
    expect(useSessionStore.getState().status).toBe('loading')
  })

  it('keeps the session and offers a retry on a network error', async () => {
    vi.mocked(fetchMe).mockRejectedValueOnce(
      new ApiError('NETWORK_ERROR', 'The server could not be reached.'),
    )
    renderProtectedRoute()

    expect(
      await screen.findByText('Could not check your session. Try again.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    expect(
      screen.queryByText('Login page from unknown'),
    ).not.toBeInTheDocument()
  })

  it('restores the user and renders the page after Retry succeeds', async () => {
    vi.mocked(fetchMe)
      .mockRejectedValueOnce(
        new ApiError('SERVER_ERROR', 'Internal server error', undefined, 500),
      )
      .mockResolvedValueOnce(SIGNED_IN_USER)
    const user = userEvent.setup()
    renderProtectedRoute()

    await user.click(await screen.findByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Protected content')).toBeInTheDocument()
    expect(useSessionStore.getState().status).toBe('authenticated')
    expect(useSessionStore.getState().user).toEqual(SIGNED_IN_USER)
  })
})
