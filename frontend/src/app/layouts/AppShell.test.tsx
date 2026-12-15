import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { AppShell } from './AppShell'

function renderShell() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AppShell />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

describe('AppShell', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
    useSessionStore.setState({
      user: {
        id: 'user-1',
        name: 'Test Admin',
        email: 'admin@example.com',
        role: 'system_admin',
        mustChangePassword: false,
      },
      status: 'authenticated',
    })
  })

  it('keeps the main region as the only scroll container and containing block', () => {
    renderShell()

    const main = screen.getByRole('main')

    expect(main).toHaveAttribute('id', 'main-content')
    expect(main).toHaveAttribute('tabindex', '0')
    expect(main).toHaveClass('overflow-y-auto', 'custom-scrollbar', 'relative')
  })

  it('keeps the header a non-sticky flex child', () => {
    renderShell()

    const header = screen.getByRole('banner')

    expect(header).not.toHaveClass('sticky')
    expect(header).toHaveClass('shrink-0')
  })

  it('shows Dashboard at / plus the other admin sections and no Home item', () => {
    renderShell()

    const navigation = screen.getByRole('navigation', {
      name: 'Main navigation',
    })
    const links = within(navigation).getAllByRole('link')

    expect(
      links.map((link) => ({
        name: link.textContent,
        href: link.getAttribute('href'),
      })),
    ).toEqual([
      { name: 'Dashboard', href: '/' },
      { name: 'Assets', href: '/assets' },
      { name: 'Map', href: '/map' },
      { name: 'Users', href: '/users' },
      { name: 'Categories', href: '/categories' },
    ])
    expect(
      within(navigation).queryByRole('link', { name: 'Home' }),
    ).not.toBeInTheDocument()
  })

  it('shows only Assets and Map for a Viewer', () => {
    useSessionStore.setState({
      user: {
        id: 'user-1',
        name: 'Test Viewer',
        email: 'viewer@example.com',
        role: 'viewer',
        mustChangePassword: false,
      },
      status: 'authenticated',
    })
    renderShell()

    const navigation = screen.getByRole('navigation', {
      name: 'Main navigation',
    })
    const links = within(navigation).getAllByRole('link')

    expect(
      links.map((link) => ({
        name: link.textContent,
        href: link.getAttribute('href'),
      })),
    ).toEqual([
      { name: 'Assets', href: '/assets' },
      { name: 'Map', href: '/map' },
    ])
  })
})
