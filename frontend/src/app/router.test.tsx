import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { useSessionStore } from '@/shared/stores/session.store'
import { SystemAdminRoute } from './router'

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
