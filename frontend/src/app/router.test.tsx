import { render, screen } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { LandingRoute, SystemAdminRoute } from './router'

vi.mock('@/features/dashboard', () => ({
  DashboardPage: () => <div>Dashboard home</div>,
}))

function setRole(role: 'system_admin' | 'viewer') {
  useSessionStore.setState({
    user: {
      id: 'user-1',
      name: 'Test user',
      email: 'user@example.com',
      role,
      mustChangePassword: false,
    },
    status: 'authenticated',
  })
}

function renderLanding(role: 'system_admin' | 'viewer') {
  setRole(role)

  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LandingRoute />} />
          <Route path="/assets" element={<div>Assets page</div>} />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  )
}

function renderGuardedForm() {
  return render(
    <MemoryRouter initialEntries={['/assets/new']}>
      <Routes>
        <Route
          path="/assets/new"
          element={
            <SystemAdminRoute>
              <div>Asset form</div>
            </SystemAdminRoute>
          }
        />
        <Route path="/403" element={<div>Forbidden</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('SystemAdminRoute', () => {
  beforeEach(() => {
    useSessionStore.setState({ user: null, status: 'loading' })
  })

  it('sends a Viewer to the 403 page instead of the form', () => {
    setRole('viewer')
    renderGuardedForm()

    expect(screen.getByText('Forbidden')).toBeInTheDocument()
    expect(screen.queryByText('Asset form')).not.toBeInTheDocument()
  })

  it('renders the form for a System Admin', () => {
    setRole('system_admin')
    renderGuardedForm()

    expect(screen.getByText('Asset form')).toBeInTheDocument()
  })
})

describe('LandingRoute', () => {
  beforeEach(() => {
    useSessionStore.setState({ user: null, status: 'loading' })
  })

  it('renders the dashboard home for a System Admin', async () => {
    renderLanding('system_admin')

    expect(await screen.findByText('Dashboard home')).toBeInTheDocument()
  })

  it('redirects a Viewer to the assets page', () => {
    renderLanding('viewer')

    expect(screen.getByText('Assets page')).toBeInTheDocument()
    expect(screen.queryByText('Dashboard home')).not.toBeInTheDocument()
  })
})
