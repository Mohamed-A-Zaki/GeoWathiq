import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n, LANGUAGE_STORAGE_KEY } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import { signIn } from '../api/auth.api'
import { SignInPage } from './SignInPage'

vi.mock('../api/auth.api', () => ({
  fetchMe: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
}))

const SIGNED_IN_USER = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Field Inspector',
  username: 'field.inspector',
  role: 'viewer',
  status: 'active',
} as const

function renderSignInPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<SignInPage />} />
            <Route path="/" element={<div>Home route</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

async function submitCredentials(
  user: ReturnType<typeof userEvent.setup>,
  username: string,
  password: string,
) {
  await user.type(screen.getByLabelText(/^Username/), username)
  await user.type(screen.getByLabelText(/^Password/), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('SignInPage', () => {
  beforeEach(async () => {
    vi.mocked(signIn).mockReset()
    useSessionStore.setState({ user: null, status: 'anonymous' })
    window.localStorage.clear()
    await i18n.changeLanguage('en')
  })

  it('shows username and password validation messages without calling the API', async () => {
    const user = userEvent.setup()
    renderSignInPage()

    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Username is required.')).toBeInTheDocument()
    expect(screen.getByText('Password is required.')).toBeInTheDocument()
    expect(signIn).not.toHaveBeenCalled()
  })

  it('enforces the username and password limits before submitting', async () => {
    const user = userEvent.setup()
    renderSignInPage()

    await submitCredentials(user, 'ab', 'short')

    expect(
      await screen.findByText(/Username must be 3–50 characters\./),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Password must be 8–128 characters\./),
    ).toBeInTheDocument()
    expect(signIn).not.toHaveBeenCalled()
  })

  it('shows one generic localized error for unknown username or wrong password and clears the password', async () => {
    vi.mocked(signIn)
      .mockRejectedValueOnce(
        new ApiError(
          'INVALID_CREDENTIALS',
          'Invalid username or password',
          undefined,
          401,
        ),
      )
      .mockRejectedValueOnce(
        new ApiError(
          'INVALID_CREDENTIALS',
          'Invalid username or password',
          undefined,
          401,
        ),
      )
    const user = userEvent.setup()
    renderSignInPage()

    await submitCredentials(user, 'unknown.user', 'secret-password')

    expect(
      await screen.findByText('Invalid username or password.'),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Invalid username or password.')).toHaveLength(1)
    expect(screen.getByLabelText(/^Password/)).toHaveValue('')
    expect(vi.mocked(signIn).mock.calls.at(-1)?.[0]).toEqual({
      username: 'unknown.user',
      password: 'secret-password',
    })

    await user.type(screen.getByLabelText(/^Password/), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => {
      expect(signIn).toHaveBeenCalledTimes(2)
    })
    expect(
      await screen.findByText('Invalid username or password.'),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Invalid username or password.')).toHaveLength(1)
    expect(screen.getByLabelText(/^Password/)).toHaveValue('')
    expect(screen.getByLabelText(/^Username/)).toHaveValue('unknown.user')
  })

  it('shows a generic error for a non-credential failure and clears the password', async () => {
    vi.mocked(signIn).mockRejectedValueOnce(
      new ApiError('SERVER_ERROR', 'Internal server error', undefined, 500),
    )
    const user = userEvent.setup()
    renderSignInPage()

    await submitCredentials(user, 'field.inspector', 'secret-password')

    expect(
      await screen.findByText('Could not sign in. Try again.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^Password/)).toHaveValue('')
    expect(useSessionStore.getState().status).toBe('anonymous')
  })

  it('shows a localized rate-limit message for too many attempts', async () => {
    vi.mocked(signIn).mockRejectedValueOnce(
      new ApiError('TOO_MANY_ATTEMPTS', 'Too many attempts', undefined, 429),
    )
    const user = userEvent.setup()
    renderSignInPage()

    await submitCredentials(user, 'field.inspector', 'secret-password')

    expect(
      await screen.findByText('Too many attempts. Try again later.'),
    ).toBeInTheDocument()
  })

  it('signs in, stores the session user, and redirects to /', async () => {
    vi.mocked(signIn).mockResolvedValueOnce({ user: SIGNED_IN_USER })
    const user = userEvent.setup()
    renderSignInPage()

    await user.type(screen.getByLabelText(/^Username/), ' field.inspector ')
    await user.type(screen.getByLabelText(/^Password/), 'secret-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Home route')).toBeInTheDocument()
    expect(vi.mocked(signIn).mock.calls[0]?.[0]).toEqual({
      username: 'field.inspector',
      password: 'secret-password',
    })
    expect(useSessionStore.getState()).toMatchObject({
      user: SIGNED_IN_USER,
      status: 'authenticated',
    })
  })

  it('marks the submit button busy while sign-in is pending', async () => {
    let resolveSignIn: (value: { user: typeof SIGNED_IN_USER }) => void = () =>
      undefined
    vi.mocked(signIn).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSignIn = resolve
        }),
    )
    const user = userEvent.setup()
    renderSignInPage()

    await submitCredentials(user, 'field.inspector', 'secret-password')

    const submit = screen.getByRole('button', { name: 'Sign in' })
    expect(submit).toBeDisabled()
    expect(submit).toHaveAttribute('aria-busy', 'true')

    resolveSignIn({ user: SIGNED_IN_USER })

    expect(await screen.findByText('Home route')).toBeInTheDocument()
  })

  it('uses Arabic RTL by default and switches to English with persistence', async () => {
    await i18n.changeLanguage('ar')
    window.localStorage.clear()
    const user = userEvent.setup()
    const { unmount } = renderSignInPage()

    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(
      screen.getByRole('heading', { level: 1, name: 'تسجيل الدخول' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^اسم المستخدم/)).toBeInTheDocument()
    expect(screen.getByLabelText(/^كلمة المرور/)).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'التبديل إلى الإنجليزية English' }),
    )

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en')
    })
    expect(document.documentElement.dir).toBe('ltr')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeInTheDocument()

    unmount()
    renderSignInPage()

    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeInTheDocument()
  })

  it('applies a saved English preference and LTR direction on load', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en')
    await i18n.changeLanguage('en')
    renderSignInPage()

    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^Username/)).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'تسجيل الدخول' }),
    ).not.toBeInTheDocument()
  })

  it('renders the two-column prototype layout with brand panel, points, and card tokens', () => {
    renderSignInPage()

    const main = screen.getByRole('main')
    expect(main).toHaveClass(
      'grid',
      'min-h-dvh',
      'grid-cols-[var(--auth-layout-columns)]',
      'bg-[var(--color-surface-subtle)]',
      'max-compact:grid-cols-1',
    )

    const brandPanel = main.querySelector('section')
    expect(brandPanel).not.toBeNull()
    expect(brandPanel).toHaveClass(
      'p-[var(--auth-brand-padding)]',
      '[background-image:var(--auth-brand-gradient)]',
      'max-compact:hidden',
    )
    expect(
      screen.getByText('One registry for your field assets on the map'),
    ).toHaveClass(
      'max-w-[var(--auth-brand-title-max-width)]',
      'text-[length:var(--auth-brand-title-size)]',
      'font-bold',
    )
    expect(
      screen.getByText(
        'Manage field assets, categories, and accounts in one trusted registry.',
      ),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(
      screen.getByText('Account and role management with clear permissions'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Asset registry with Arabic search and filters'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Interactive map with nearby-asset warning'),
    ).toBeInTheDocument()

    const card = main.querySelector('[data-slot="card"]')
    expect(card).not.toBeNull()
    expect(card).toHaveClass(
      'max-w-[var(--auth-card-max-width)]',
      'p-[var(--auth-card-padding)]',
      'rounded-[var(--auth-card-radius)]',
      'shadow-[var(--auth-card-shadow)]',
    )
    expect(
      screen.getByRole('heading', { level: 1, name: 'Sign in' }),
    ).toHaveClass('text-[length:var(--auth-card-title-size)]')
    expect(
      screen.getByText('Enter your username and password to continue.'),
    ).toBeInTheDocument()

    const submit = screen.getByRole('button', { name: 'Sign in' })
    expect(submit).toHaveClass('w-full', 'touch-hit-area')
    expect(submit).toHaveAttribute('data-variant', 'default')
  })

  it('keeps demo-only sign-in elements out and leaves credentials empty', () => {
    renderSignInPage()

    expect(screen.getByLabelText(/^Username/)).toHaveValue('')
    expect(screen.getByLabelText(/^Password/)).toHaveValue('')
    expect(screen.queryByText(/Visual prototype/i)).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Enter as System Admin/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Enter as Viewer/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Show generic error demo/i }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/visual review only/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/demo/i)).not.toBeInTheDocument()
  })

  it('places the language switch in the card topline before sign-in', async () => {
    await i18n.changeLanguage('ar')
    const user = userEvent.setup()
    renderSignInPage()

    const card = screen
      .getByRole('heading', { level: 1, name: 'تسجيل الدخول' })
      .closest('[data-slot="card"]')
    expect(card).not.toBeNull()
    expect(
      screen.getByText('سجل موحد لأصولك الميدانية على الخريطة'),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(
      screen.getByText('إدارة الحسابات والأدوار بصلاحيات واضحة'),
    ).toBeInTheDocument()

    const languageButton = screen.getByRole('button', {
      name: 'التبديل إلى الإنجليزية English',
    })
    expect(card).toContainElement(languageButton)
    expect(languageButton).toHaveClass('touch-hit-area')

    await user.click(languageButton)

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en')
    })
    expect(document.documentElement.dir).toBe('ltr')
  })

  it('keeps input direction with the page and associates hints with the fields', () => {
    renderSignInPage()

    const username = screen.getByLabelText(/^Username/)
    const password = screen.getByLabelText(/^Password/)
    expect(username).not.toHaveAttribute('dir')
    expect(password).not.toHaveAttribute('dir')

    const usernameHint = screen.getByText('3–50 characters: A-Z a-z 0-9 . _ -')
    const passwordHint = screen.getByText('8–128 characters, case-sensitive')
    expect(username.getAttribute('aria-describedby')).toContain(usernameHint.id)
    expect(password.getAttribute('aria-describedby')).toContain(passwordHint.id)
  })

  it('renders failed sign-in as an alert with the generic message', async () => {
    vi.mocked(signIn).mockRejectedValueOnce(
      new ApiError(
        'INVALID_CREDENTIALS',
        'Invalid username or password',
        undefined,
        401,
      ),
    )
    const user = userEvent.setup()
    renderSignInPage()

    await submitCredentials(user, 'unknown.user', 'secret-password')

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Sign-in failed')
    expect(alert).toHaveTextContent('Invalid username or password.')
    expect(alert).not.toHaveTextContent(
      /username exists|wrong password|unknown/i,
    )
  })
})
