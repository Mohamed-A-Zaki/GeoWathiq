import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { login } from '../api/auth.api'
import { LoginPage } from './LoginPage'

vi.mock('../api/auth.api', () => ({
  fetchMe: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  changePassword: vi.fn(),
}))

function renderLoginPage() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

describe('LoginPage', () => {
  beforeEach(async () => {
    vi.mocked(login).mockReset()
    await i18n.changeLanguage('en')
  })

  it('shows the required-field messages without calling the API', async () => {
    const user = userEvent.setup()
    renderLoginPage()

    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Email is required.')).toBeInTheDocument()
    expect(screen.getByText('Password is required.')).toBeInTheDocument()
    expect(login).not.toHaveBeenCalled()
  })

  it('shows the generic error for a non-credential failure', async () => {
    vi.mocked(login).mockRejectedValueOnce(
      new ApiError('SERVER_ERROR', 'Internal server error', undefined, 500),
    )
    const user = userEvent.setup()
    renderLoginPage()

    await user.type(screen.getByLabelText(/^Email/), 'admin@example.com')
    await user.type(screen.getByLabelText(/^Password/), 'secret-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByText('Could not sign in. Try again.'),
    ).toBeInTheDocument()
  })

  it('shows the credential-specific message for a rejected sign-in', async () => {
    vi.mocked(login).mockRejectedValueOnce(
      new ApiError(
        'INVALID_CREDENTIALS',
        'Invalid credentials',
        undefined,
        401,
      ),
    )
    const user = userEvent.setup()
    renderLoginPage()

    await user.type(screen.getByLabelText(/^Email/), 'admin@example.com')
    await user.type(screen.getByLabelText(/^Password/), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByText(
        'Invalid credentials. Check your email and password.',
      ),
    ).toBeInTheDocument()
  })
})
