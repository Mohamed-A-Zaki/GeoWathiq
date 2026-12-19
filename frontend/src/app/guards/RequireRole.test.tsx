import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { i18n } from '@/shared/i18n'
import type { SystemRole } from '@/shared/lib/roles'
import { useSessionStore } from '@/shared/stores/session.store'
import { RequireRole } from './RequireRole'

function setUser(role: SystemRole) {
  useSessionStore.setState({
    user: {
      id: 'user-1',
      name: 'Test User',
      username: 'test.user',
      role,
      status: 'active',
    },
    status: 'authenticated',
  })
}

function renderGuardedRoute(
  role: SystemRole,
  allowedRoles?: readonly SystemRole[],
) {
  setUser(role)

  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/" element={<div>Home page</div>} />
          <Route
            path="/admin"
            element={
              <RequireRole allowedRoles={allowedRoles}>
                <div>Admin content</div>
              </RequireRole>
            }
          />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  )
}

describe('RequireRole', () => {
  beforeEach(async () => {
    useSessionStore.setState({ user: null, status: 'loading' })
    await i18n.changeLanguage('en')
  })

  it('shows the localized not-authorized view to an authenticated Viewer without signing them out', () => {
    renderGuardedRoute('viewer', ['system_admin'])

    expect(screen.queryByText('Admin content')).not.toBeInTheDocument()
    expect(screen.getByText('403')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Not authorized' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/You do not have permission to access this page/),
    ).toBeInTheDocument()
    const backLink = screen.getByRole('link', { name: 'Back to home' })
    expect(backLink).toHaveAttribute('href', '/')
    expect(backLink).toHaveAttribute('data-variant', 'default')
    const unauth = screen.getByText('403').parentElement?.parentElement
    expect(unauth).toHaveClass(
      'min-h-[var(--unauth-min-height)]',
      'place-items-center',
      'p-[var(--unauth-padding)]',
      'text-center',
    )
    expect(screen.getByText('403')).toHaveClass(
      'text-[length:var(--unauth-code-size)]',
      'text-[var(--unauth-code-fg)]',
    )
    expect(useSessionStore.getState()).toMatchObject({
      status: 'authenticated',
      user: { role: 'viewer', username: 'test.user' },
    })
  })

  it('renders the route for a System Admin', () => {
    renderGuardedRoute('system_admin', ['system_admin'])

    expect(screen.getByText('Admin content')).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Not authorized' }),
    ).not.toBeInTheDocument()
  })

  it('allows every authenticated role when allowedRoles is omitted or empty', () => {
    const { unmount } = renderGuardedRoute('viewer')
    expect(screen.getByText('Admin content')).toBeInTheDocument()
    unmount()

    renderGuardedRoute('viewer', [])
    expect(screen.getByText('Admin content')).toBeInTheDocument()
  })

  it('navigates back to the allowed home page from the not-authorized view', async () => {
    const user = userEvent.setup()
    renderGuardedRoute('viewer', ['system_admin'])

    await user.click(screen.getByRole('link', { name: 'Back to home' }))

    expect(screen.getByText('Home page')).toBeInTheDocument()
  })

  it('shows the Arabic not-authorized labels and RTL direction', async () => {
    await i18n.changeLanguage('ar')
    renderGuardedRoute('viewer', ['system_admin'])

    const heading = screen.getByRole('heading', { level: 1, name: 'غير مصرح' })
    expect(heading).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('rtl')
    expect(screen.getByText('403')).toBeInTheDocument()
    expect(screen.getByText(/ليس لديك صلاحية/)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'العودة إلى الصفحة الرئيسية' }),
    ).toHaveAttribute('href', '/')
  })
})
