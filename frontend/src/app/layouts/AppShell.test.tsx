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

function getNavigation() {
  return screen.getByRole('navigation', { name: 'Main navigation' })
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
    expect(
      screen.getByRole('button', { name: 'تسجيل الخروج' }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'التبديل إلى الإنجليزية English' }),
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
      screen.getByRole('button', { name: 'Switch to Arabic العربية' }),
    ).toBeInTheDocument()
  })

  it('restyles the desktop topbar, sidebar, and main limits with prototype order and tokens', () => {
    const { container } = renderShell()

    const header = screen.getByRole('banner')
    const main = screen.getByRole('main')
    const aside = container.querySelector('aside')
    const brand = screen.getByRole('link', { name: /GeoWathiq/ })
    const languageButton = screen.getByRole('button', {
      name: 'Switch to Arabic العربية',
    })
    const userChip = container.querySelector('[data-slot="user-chip"]')
    const logoutButton = screen.getByRole('button', { name: 'Sign out' })

    expect(header).toHaveClass(
      'h-[var(--shell-topbar-height)]',
      'gap-[var(--shell-topbar-gap)]',
      'border-b',
      'border-[var(--shell-topbar-border)]',
      'bg-[var(--shell-topbar-bg)]',
      'px-[var(--shell-topbar-padding-inline)]',
      'max-mobile:px-[10px]',
      'z-[var(--shell-topbar-z)]',
      'shrink-0',
    )
    expect(header).not.toHaveClass('sticky')
    expect(brand).toHaveClass(
      'gap-[var(--shell-brand-gap)]',
      'text-[length:var(--shell-brand-size)]',
      'font-bold',
    )
    expect(within(brand).getByText('Field Asset Registry')).toHaveClass(
      'text-[length:var(--shell-brand-sublabel-size)]',
      'text-[var(--shell-brand-sublabel-fg)]',
      'max-mobile:hidden',
    )

    expect(languageButton).toBeInTheDocument()
    expect(userChip).not.toBeNull()
    expect(logoutButton).toBeInTheDocument()

    const order = [brand, languageButton, userChip!, logoutButton]
    for (let index = 0; index < order.length - 1; index += 1) {
      expect(
        order[index]!.compareDocumentPosition(order[index + 1]!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    }

    expect(aside).toHaveClass(
      'w-[var(--shell-sidebar-width)]',
      'border-e',
      'border-[var(--shell-sidebar-border)]',
      'bg-[var(--shell-sidebar-bg)]',
      'p-[var(--shell-sidebar-padding)]',
      'gap-[var(--shell-sidebar-gap)]',
      'flex-col',
      'max-compact:w-[var(--shell-sidebar-width-compact)]',
      'max-compact:p-[var(--shell-sidebar-padding-compact)]',
      'shrink-0',
    )
    expect(main).toHaveClass(
      'flex',
      'flex-col',
      'p-[var(--shell-main-padding)]',
      'max-mobile:p-[var(--shell-main-padding-mobile)]',
    )
    expect(main.firstElementChild).toHaveClass(
      'mx-auto',
      'flex',
      'w-full',
      'min-w-0',
      'max-w-[var(--shell-main-inner-max)]',
      'flex-1',
      'flex-col',
      'gap-6',
    )
  })

  it('shows all six navigation entries with localized labels for a System Admin and active styling', async () => {
    renderShell()

    const navigation = getNavigation()
    const linkSummary = () =>
      within(navigation)
        .getAllByRole('link')
        .map((link) => ({
          name: link.textContent,
          href: link.getAttribute('href'),
        }))

    expect(linkSummary()).toEqual([
      { name: 'Dashboard', href: '/' },
      { name: 'AI assistant', href: '/assistant' },
      { name: 'Assets', href: '/assets' },
      { name: 'Map', href: '/map' },
      { name: 'Categories', href: '/categories' },
      { name: 'Accounts', href: '/accounts' },
    ])

    const dashboard = within(navigation).getByRole('link', {
      name: 'Dashboard',
    })
    const assets = within(navigation).getByRole('link', { name: 'Assets' })

    expect(dashboard).toHaveAttribute('aria-current', 'page')
    expect(dashboard).toHaveClass(
      'border-[var(--shell-nav-item-active-border)]',
      'bg-[var(--shell-nav-item-active-bg)]',
      'text-[var(--shell-nav-item-active-fg)]',
      'font-semibold',
    )
    expect(assets).not.toHaveAttribute('aria-current')
    expect(assets).toHaveClass(
      'border-transparent',
      'font-medium',
      'text-[var(--shell-nav-item-fg)]',
      'hover:bg-[var(--shell-nav-item-hover-bg)]',
    )
    expect(
      within(navigation).queryByRole('link', { name: 'Users' }),
    ).not.toBeInTheDocument()

    await i18n.changeLanguage('ar')

    await waitFor(() => {
      expect(
        within(
          screen.getByRole('navigation', { name: 'التنقل الرئيسي' }),
        ).getAllByRole('link'),
      ).toHaveLength(6)
    })
    expect(linkSummary()).toEqual([
      { name: 'لوحة المؤشرات', href: '/' },
      { name: 'المساعد الذكي', href: '/assistant' },
      { name: 'الأصول', href: '/assets' },
      { name: 'الخريطة', href: '/map' },
      { name: 'التصنيفات', href: '/categories' },
      { name: 'الحسابات', href: '/accounts' },
    ])

    await i18n.changeLanguage('en')
  })

  it('shows only Dashboard, AI assistant, Assets, and Map for an authenticated Viewer but keeps account controls', () => {
    setUser('viewer', 'Test Viewer')
    const { container } = renderShell()

    const navigation = getNavigation()
    const links = within(navigation).getAllByRole('link')

    expect(
      links.map((link) => ({
        name: link.textContent,
        href: link.getAttribute('href'),
      })),
    ).toEqual([
      { name: 'Dashboard', href: '/' },
      { name: 'AI assistant', href: '/assistant' },
      { name: 'Assets', href: '/assets' },
      { name: 'Map', href: '/map' },
    ])
    expect(
      within(navigation).queryByRole('link', { name: 'Categories' }),
    ).not.toBeInTheDocument()
    expect(
      within(navigation).queryByRole('link', { name: 'Accounts' }),
    ).not.toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Switch to Arabic العربية' }),
    ).toBeInTheDocument()
    expect(
      container.querySelector('[data-slot="user-chip"]'),
    ).toHaveTextContent('Test Viewer')
    expect(
      container.querySelector('[data-slot="user-chip"]'),
    ).toHaveTextContent('Viewer')
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
  })

  it('accepts an explicit role prop and keeps Assets active on nested routes', () => {
    renderShell({ role: 'viewer', initialEntries: ['/assets/new'] })

    const navigation = getNavigation()

    expect(within(navigation).getAllByRole('link')).toHaveLength(4)
    expect(
      within(navigation).getByRole('link', { name: 'Assets' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      within(navigation).getByRole('link', { name: 'Dashboard' }),
    ).not.toHaveAttribute('aria-current')
  })

  it('renders a compact icon rail with hidden labels, localized names, and tooltips', async () => {
    renderShell()

    const navigation = getNavigation()
    const navLabel = within(navigation).getByText('Main navigation')
    const links = within(navigation).getAllByRole('link')

    expect(navLabel).toHaveClass('max-compact:hidden')
    expect(navLabel).toHaveClass(
      'text-[length:var(--shell-nav-label-size)]',
      'text-[var(--shell-nav-label-fg)]',
      'tracking-[var(--shell-nav-label-tracking)]',
      'p-[var(--shell-nav-label-padding)]',
    )

    for (const link of links) {
      expect(link).toHaveClass(
        'touch-hit-area',
        'relative',
        'gap-[var(--shell-nav-item-gap)]',
        'rounded-[var(--shell-nav-item-radius)]',
        'p-[var(--shell-nav-item-padding)]',
        'max-compact:justify-center',
        'max-compact:p-[10px]',
      )
      expect(link).toHaveAttribute('aria-label')
      expect(link).toHaveAttribute('title', link.getAttribute('aria-label'))
      expect(link.querySelector('span')).toHaveClass('max-compact:hidden')
      expect(link.querySelector('svg')).toHaveClass(
        'size-[var(--icon-size-md)]',
      )
      expect(link.tabIndex).toBe(0)
    }

    await i18n.changeLanguage('ar')

    await waitFor(() => {
      expect(
        screen.getByRole('link', { name: 'لوحة المؤشرات' }),
      ).toHaveAttribute('title', 'لوحة المؤشرات')
    })
    expect(screen.getByRole('link', { name: 'الحسابات' })).toHaveAttribute(
      'title',
      'الحسابات',
    )

    await i18n.changeLanguage('en')
  })

  it('hides the whole user chip on mobile while keeping language switch and logout available', () => {
    const { container } = renderShell()
    const userChip = container.querySelector<HTMLElement>(
      '[data-slot="user-chip"]',
    )!
    const avatar = within(userChip).getByText('Te')
    const chipText = within(userChip).getByText('Test Admin').parentElement
    const languageButton = screen.getByRole('button', {
      name: 'Switch to Arabic العربية',
    })
    const logoutButton = screen.getByRole('button', { name: 'Sign out' })

    expect(screen.getByText('Field Asset Registry')).toHaveClass(
      'max-mobile:hidden',
    )
    expect(userChip).toHaveClass('max-mobile:hidden')
    expect(userChip).not.toHaveClass('hidden', 'max-compact:hidden')
    expect(userChip).toHaveTextContent('Te')
    expect(within(userChip).getByText('Test Admin')).toBeInTheDocument()
    expect(within(userChip).getByText('System Admin')).toBeInTheDocument()
    expect(chipText).not.toHaveClass('max-mobile:hidden')
    expect(avatar).not.toHaveClass('max-mobile:hidden')
    expect(avatar).toHaveClass(
      'size-[var(--shell-avatar-size)]',
      'bg-[var(--shell-avatar-bg)]',
      'text-[var(--shell-avatar-fg)]',
    )
    expect(languageButton).not.toHaveClass('max-mobile:hidden')
    expect(logoutButton).not.toHaveClass('max-mobile:hidden')

    const header = screen.getByRole('banner')
    const main = screen.getByRole('main')
    const root = container.firstElementChild

    expect(header).toHaveClass('max-mobile:px-[10px]')
    expect(main).toHaveClass(
      'p-[var(--shell-main-padding)]',
      'max-mobile:p-[var(--shell-main-padding-mobile)]',
      'min-w-0',
    )
    expect(root).toHaveClass('overflow-hidden')
    expect(main.firstElementChild).toHaveClass('w-full', 'min-w-0')
  })

  it('keeps the main region as the content scroll container and lets the sidebar scroll vertically', () => {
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
    expect(main).toHaveClass(
      'flex',
      'flex-col',
      'overflow-y-auto',
      'overscroll-contain',
      'custom-scrollbar',
      'relative',
      'flex-1',
      'min-w-0',
      'p-[var(--shell-main-padding)]',
      'max-mobile:p-[var(--shell-main-padding-mobile)]',
    )
    expect(main.firstElementChild).toHaveClass(
      'flex',
      'flex-1',
      'min-h-fit',
      'has-[[data-slot=assistant-page]]:min-h-0',
      'min-w-0',
      'flex-col',
    )
    expect(main.firstElementChild).not.toHaveClass('min-h-0')
    expect(root).toHaveClass('flex', 'h-dvh', 'flex-col', 'overflow-hidden')
    expect(header).not.toHaveClass('sticky')
    expect(header).toHaveClass('shrink-0')
    expect(aside).toHaveClass(
      'overflow-y-auto',
      'overscroll-contain',
      'shrink-0',
      'border-e',
    )
    expect(aside).not.toHaveClass('hidden')
    expect(main.parentElement).toBe(aside?.parentElement)
    expect(main.parentElement).toHaveClass(
      'flex',
      'min-h-0',
      'min-w-0',
      'flex-1',
    )
    expect(root?.querySelectorAll('.custom-scrollbar')).toHaveLength(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the assistant-scoped min-height override for the main inner wrapper', () => {
    renderShell({
      children: (
        <div data-slot="assistant-page" style={{ minHeight: '2000px' }}>
          Assistant content
        </div>
      ),
    })

    const main = screen.getByRole('main')

    expect(main.firstElementChild).toHaveClass(
      'min-h-fit',
      'has-[[data-slot=assistant-page]]:min-h-0',
    )
    expect(main.firstElementChild).not.toHaveClass('min-h-0')
    expect(main).toHaveClass(
      'overflow-y-auto',
      'custom-scrollbar',
      'p-[var(--shell-main-padding)]',
      'max-mobile:p-[var(--shell-main-padding-mobile)]',
    )
    expect(
      document.querySelectorAll('[data-slot="assistant-page"]'),
    ).toHaveLength(1)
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

  it('isolates Latin usernames inside Arabic text without forcing element direction', async () => {
    await i18n.changeLanguage('ar')
    setUser('system_admin', 'Field Inspector 12', 'field.inspector12')
    const { container } = renderShell()

    const userChip = container.querySelector<HTMLElement>(
      '[data-slot="user-chip"]',
    )!
    const name = within(userChip).getByText('Field Inspector 12')
    const role = within(userChip).getByText('مدير النظام')

    expect(name.tagName).toBe('BDI')
    expect(name).toHaveClass('[unicode-bidi:isolate]')
    expect(name).not.toHaveAttribute('dir')
    expect(role).toBeInTheDocument()
    expect(userChip).not.toHaveAttribute('dir')
    expect(document.documentElement.dir).toBe('rtl')

    expect(screen.getByText('منصة إدارة الأصول الميدانية')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'تسجيل الخروج' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'التبديل إلى الإنجليزية English' }),
    ).toBeInTheDocument()
    expect(container.firstElementChild).not.toHaveAttribute('dir')
    expect(screen.getByRole('main')).not.toHaveAttribute('dir')

    await i18n.changeLanguage('en')
  })

  it('renders routed content through the Outlet fallback', () => {
    renderShell({ initialEntries: ['/assets'] })

    expect(screen.getByText('Assets content')).toBeInTheDocument()
  })
})
