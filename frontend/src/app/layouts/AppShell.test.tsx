import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import type { SystemRole } from '@/shared/lib/roles'
import { i18n, LANGUAGE_STORAGE_KEY } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { Button } from '@/shared/ui/button'
import { AppShell, type AppShellProps } from './AppShell'

interface RenderShellOptions {
  role?: string
  initialEntries?: string[]
  children?: ReactNode
  pageHeader?: AppShellProps['pageHeader']
}

function renderShell({
  role,
  initialEntries = ['/'],
  children,
  pageHeader,
}: RenderShellOptions = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route
              element={
                <AppShell role={role} pageHeader={pageHeader}>
                  {children}
                </AppShell>
              }
            >
              <Route path="/" element={<div>Dashboard content</div>} />
              <Route path="/assets" element={<div>Assets content</div>} />
              <Route
                path="/assets/new"
                element={<div>New asset content</div>}
              />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

function setUser(role: SystemRole, name = 'Test User', username = 'test.user') {
  useSessionStore.setState({
    user: {
      id: 'user-1',
      name,
      username,
      role,
      status: 'active',
    },
    status: 'authenticated',
  })
}

describe('AppShell', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    await i18n.changeLanguage('en')
    setUser('system_admin', 'Test Admin')
  })

  it('renders Arabic RTL by default with no saved language and persists an English switch after remount', async () => {
    await i18n.changeLanguage('ar')
    window.localStorage.clear()
    const user = userEvent.setup()

    const { unmount } = renderShell()

    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.title).toBe('جيو واثق')
    expect(
      screen.getByRole('navigation', { name: 'التنقل الرئيسي' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'لوحة المؤشرات' })).toHaveAttribute(
      'href',
      '/',
    )
    expect(screen.getByRole('link', { name: 'الحسابات' })).toHaveAttribute(
      'href',
      '/accounts',
    )

    await user.click(
      screen.getByRole('button', { name: 'التبديل إلى الإنجليزية' }),
    )

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en')
    })
    expect(document.documentElement.dir).toBe('ltr')
    expect(document.title).toBe('GeoWathiq')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
    expect(
      screen.getByRole('navigation', { name: 'Main navigation' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'href',
      '/',
    )

    unmount()
    renderShell()

    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(document.title).toBe('GeoWathiq')
    expect(
      screen.getByRole('navigation', { name: 'Main navigation' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Switch to Arabic' }),
    ).toBeInTheDocument()
  })

  it('shows all five navigation entries with localized labels for a System Admin', async () => {
    renderShell()

    const navigation = screen.getByRole('navigation', {
      name: 'Main navigation',
    })
    const linkSummary = () =>
      within(navigation)
        .getAllByRole('link')
        .map((link) => ({
          name: link.textContent,
          href: link.getAttribute('href'),
        }))

    expect(linkSummary()).toEqual([
      { name: 'Dashboard', href: '/' },
      { name: 'Assets', href: '/assets' },
      { name: 'Map', href: '/map' },
      { name: 'Categories', href: '/categories' },
      { name: 'Accounts', href: '/accounts' },
    ])
    expect(
      within(navigation).getByRole('link', { name: 'Dashboard' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      within(navigation).queryByRole('link', { name: 'Users' }),
    ).not.toBeInTheDocument()

    await i18n.changeLanguage('ar')

    await waitFor(() => {
      expect(
        within(
          screen.getByRole('navigation', { name: 'التنقل الرئيسي' }),
        ).getAllByRole('link'),
      ).toHaveLength(5)
    })
    expect(linkSummary()).toEqual([
      { name: 'لوحة المؤشرات', href: '/' },
      { name: 'الأصول', href: '/assets' },
      { name: 'الخريطة', href: '/map' },
      { name: 'التصنيفات', href: '/categories' },
      { name: 'الحسابات', href: '/accounts' },
    ])

    await i18n.changeLanguage('en')
  })

  it('shows only Dashboard, Assets, and Map for an authenticated Viewer', () => {
    setUser('viewer', 'Test Viewer')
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
    ])
    expect(
      within(navigation).queryByRole('link', { name: 'Categories' }),
    ).not.toBeInTheDocument()
    expect(
      within(navigation).queryByRole('link', { name: 'Accounts' }),
    ).not.toBeInTheDocument()
  })

  it('accepts an explicit role prop and keeps Assets active on nested routes', () => {
    renderShell({ role: 'viewer', initialEntries: ['/assets/new'] })

    const navigation = screen.getByRole('navigation', {
      name: 'Main navigation',
    })

    expect(within(navigation).getAllByRole('link')).toHaveLength(3)
    expect(
      within(navigation).getByRole('link', { name: 'Assets' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      within(navigation).getByRole('link', { name: 'Dashboard' }),
    ).not.toHaveAttribute('aria-current')
  })

  it('keeps the main region as the only scroll and clipping container', () => {
    const { container } = renderShell({
      children: <div style={{ minHeight: '3000px' }}>Long page content</div>,
    })

    const main = screen.getByRole('main')
    const root = container.firstElementChild
    const header = screen.getByRole('banner')
    const aside = container.querySelector('aside')
    const skipLink = screen.getByRole('link', {
      name: 'Skip to main content',
    })

    expect(skipLink).toHaveAttribute('href', '#main-content')
    expect(main).toHaveAttribute('id', 'main-content')
    expect(main).toHaveAttribute('tabindex', '0')
    expect(main).toHaveClass('overflow-y-auto', 'custom-scrollbar', 'relative')
    expect(root).toHaveClass('flex', 'h-dvh', 'flex-col', 'overflow-hidden')
    expect(header).not.toHaveClass('sticky')
    expect(header).toHaveClass('shrink-0')
    expect(aside).toHaveClass('hidden', 'shrink-0', 'border-e')
    expect(main.parentElement).toBe(aside?.parentElement)
    expect(main.parentElement).toHaveClass('flex', 'min-h-0', 'flex-1')
    expect(root?.querySelectorAll('.custom-scrollbar')).toHaveLength(1)
    expect(root?.querySelectorAll('.overflow-y-auto')).toHaveLength(1)
  })

  it('renders the page header slots above page content', () => {
    renderShell({
      pageHeader: {
        title: 'Add asset',
        subtitle: 'Register a new asset with its photo and location.',
        backTo: '/assets',
        action: <Button type="button">Save</Button>,
      },
      children: <p>Page body</p>,
    })

    expect(
      screen.getByRole('heading', { level: 1, name: 'Add asset' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Register a new asset with its photo and location.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/assets',
    )
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()

    const heading = screen.getByRole('heading', { level: 1, name: 'Add asset' })
    const body = screen.getByText('Page body')

    expect(
      heading.compareDocumentPosition(body) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('opens an accessible drawer with 44px controls and returns focus when closed', async () => {
    const user = userEvent.setup()
    renderShell()

    const openButton = screen.getByRole('button', {
      name: 'Open navigation menu',
    })
    expect(openButton).toHaveClass('min-h-[var(--layout-touch-target-min)]')
    expect(openButton).toHaveClass('min-w-[var(--layout-touch-target-min)]')

    await user.click(openButton)

    const dialog = await screen.findByRole('dialog', { name: 'Navigation' })
    const drawerNavigation = within(dialog).getByRole('navigation', {
      name: 'Main navigation',
    })
    const links = within(drawerNavigation).getAllByRole('link')

    expect(links.map((link) => link.textContent)).toEqual([
      'Dashboard',
      'Assets',
      'Map',
      'Categories',
      'Accounts',
    ])
    for (const link of links) {
      expect(link).toHaveClass('min-h-[var(--layout-touch-target-min)]')
      expect(link).not.toHaveClass('lg:min-h-0')
    }

    const closeButton = within(dialog).getByRole('button', {
      name: 'Close navigation menu',
    })
    expect(closeButton).toHaveClass('min-h-[var(--layout-touch-target-min)]')
    expect(closeButton).toHaveClass('min-w-[var(--layout-touch-target-min)]')

    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(openButton).toHaveFocus()

    await user.click(openButton)
    const reopened = await screen.findByRole('dialog', { name: 'Navigation' })
    await user.click(
      within(reopened).getByRole('button', { name: 'Close navigation menu' }),
    )

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(openButton).toHaveFocus()
  })

  it('isolates Latin usernames inside Arabic text without changing page direction', async () => {
    const user = userEvent.setup()
    await i18n.changeLanguage('ar')
    setUser('system_admin', 'Field Inspector 12', 'field.inspector12')
    renderShell()

    const accountButton = screen.getByRole('button', {
      name: 'قائمة الحساب',
    })
    const name = within(accountButton).getByText('Field Inspector 12')

    expect(name.tagName).toBe('BDI')
    expect(name).toHaveClass('[unicode-bidi:isolate]')
    expect(accountButton).toHaveTextContent('Field Inspector 12')
    expect(document.documentElement.dir).toBe('rtl')

    await user.click(accountButton)

    const username = await screen.findByText('field.inspector12')
    expect(username.tagName).toBe('BDI')
    expect(username).toHaveClass('[unicode-bidi:isolate]')
    expect(
      screen.getByText(i18n.t('roles.systemAdmin', { ns: 'common' })),
    ).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('renders routed content through the Outlet fallback', () => {
    renderShell({ initialEntries: ['/assets'] })

    expect(screen.getByText('Assets content')).toBeInTheDocument()
  })
})
