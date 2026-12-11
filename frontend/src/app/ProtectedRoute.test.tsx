import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import { fetchMe } from '@/features/auth/api/auth.api'
import { ProtectedRoute } from './ProtectedRoute'

vi.mock('@/features/auth/api/auth.api', () => ({
  fetchMe: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  changePassword: vi.fn(),
}))

const SIGNED_IN_USER = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Admin User',
  email: 'admin@example.com',
  role: 'system_admin',
  mustChangePassword: false,
}

function renderProtectedRoute() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route path="/login" element={<div>Login page</div>} />
            <Route
              path="/change-password"
              element={<div>Change password</div>}
            />
            <Route
              path="/protected"
              element={
                <ProtectedRoute>
                  <div>Protected content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

describe('ProtectedRoute boot session', () => {
  beforeEach(async () => {
    vi.mocked(fetchMe).mockReset()
    useSessionStore.setState({ user: null, status: 'loading' })
    await i18n.changeLanguage('en')
  })

  it('clears the session and redirects to /login on a 401', async () => {
    vi.mocked(fetchMe).mockRejectedValueOnce(
      new ApiError('UNAUTHORIZED', 'Unauthorized', undefined, 401),
    )
    renderProtectedRoute()

    expect(await screen.findByText('Login page')).toBeInTheDocument()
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
    expect(screen.queryByText('Login page')).not.toBeInTheDocument()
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
    expect(screen.queryByText('Login page')).not.toBeInTheDocument()
  })

  it('restores the user and renders the page after Retry succeeds', async () => {
    vi.mocked(fetchMe)
      .mockRejectedValueOnce(
        new ApiError('SERVER_ERROR', 'Internal server error', undefined, 500),
      )
      .mockResolvedValueOnce({ user: SIGNED_IN_USER })
    const user = userEvent.setup()
    renderProtectedRoute()

    await user.click(await screen.findByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Protected content')).toBeInTheDocument()
    expect(useSessionStore.getState().status).toBe('authenticated')
    expect(useSessionStore.getState().user).toEqual(SIGNED_IN_USER)
  })
})
