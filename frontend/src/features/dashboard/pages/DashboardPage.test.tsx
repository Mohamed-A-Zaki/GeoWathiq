import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppRoutes } from '@/app/guards'
import { fetchMe } from '@/features/auth/api/auth.api'
import { i18n } from '@/shared/i18n'
import {
  useSessionStore,
  type SessionUser,
} from '@/shared/stores/session.store'
import { useDashboardSummary } from '../api/useDashboardSummary'
import { routes as dashboardRoutes } from '../routes'
import type { DashboardSummary } from '../types'
import { DashboardPage } from './DashboardPage'

vi.mock('../api/useDashboardSummary', () => ({
  useDashboardSummary: vi.fn(),
}))

vi.mock('@/features/auth/api/auth.api', () => ({
  fetchMe: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
}))

const ADMIN_USER: SessionUser = {
  id: 'admin-1',
  name: 'Admin User',
  username: 'admin',
  role: 'system_admin',
  status: 'active',
}

const VIEWER_USER: SessionUser = {
  id: 'viewer-1',
  name: 'Viewer User',
  username: 'viewer',
  role: 'viewer',
  status: 'active',
}

const SUMMARY: DashboardSummary = {
  total: 9,
  byStatus: [
    { status: 'good', count: 5 },
    { status: 'needs_maintenance', count: 1 },
    { status: 'out_of_service', count: 3 },
  ],
  byCategory: [
    {
      categoryId: 'cat-light',
      nameAr: 'أعمدة الإنارة',
      nameEn: 'Light poles',
      count: 5,
    },
    {
      categoryId: 'cat-sign',
      nameAr: 'لافتات إرشادية',
      nameEn: 'Guide signs',
      count: 4,
    },
    {
      categoryId: 'cat-empty',
      nameAr: 'حدائق',
      nameEn: 'Parks',
      count: 0,
    },
  ],
}

const EMPTY: DashboardSummary = {
  total: 0,
  byStatus: [
    { status: 'good', count: 0 },
    { status: 'needs_maintenance', count: 0 },
    { status: 'out_of_service', count: 0 },
  ],
  byCategory: [
    {
      categoryId: 'cat-light',
      nameAr: 'أعمدة الإنارة',
      nameEn: 'Light poles',
      count: 0,
    },
    {
      categoryId: 'cat-sign',
      nameAr: 'لافتات إرشادية',
      nameEn: 'Guide signs',
      count: 0,
    },
  ],
}

function mockSummary(data: DashboardSummary) {
  vi.mocked(useDashboardSummary).mockReturnValue({
    data,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useDashboardSummary>)
}

function mockLoading() {
  vi.mocked(useDashboardSummary).mockReturnValue({
    data: undefined,
    isLoading: true,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useDashboardSummary>)
}

function mockError(refetch = vi.fn()) {
  vi.mocked(useDashboardSummary).mockReturnValue({
    data: undefined,
    isLoading: false,
    isError: true,
    refetch,
  } as unknown as ReturnType<typeof useDashboardSummary>)
  return refetch
}

function setRole(role: 'system_admin' | 'viewer') {
  useSessionStore.setState({
    user: role === 'system_admin' ? ADMIN_USER : VIEWER_USER,
    status: 'authenticated',
  })
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

function renderPage() {
  const queryClient = createQueryClient()

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/']}>
          <DashboardPage />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

function renderAppAtRoot(role: 'system_admin' | 'viewer') {
  setRole(role)
  vi.mocked(fetchMe).mockResolvedValueOnce(
    role === 'system_admin' ? ADMIN_USER : VIEWER_USER,
  )
  const queryClient = createQueryClient()
  const router = createMemoryRouter(
    createAppRoutes({
      '../features/dashboard/routes.tsx': dashboardRoutes,
    }),
    { initialEntries: ['/'] },
  )

  render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nextProvider>,
  )

  return router
}

describe('DashboardPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    setRole('system_admin')
    await i18n.changeLanguage('en')
    mockSummary(SUMMARY)
  })

  it('exports an index route manifest open to both roles with no role redirect', () => {
    expect(dashboardRoutes).toHaveLength(1)
    expect(dashboardRoutes[0].path).toBe('/')
    expect(dashboardRoutes[0].allowedRoles).toBeUndefined()
  })

  it.each([
    ['system_admin', ADMIN_USER, 'System Admin'],
    ['viewer', VIEWER_USER, 'Viewer'],
  ] as const)(
    'renders the shared dashboard home at / inside the shell for a %s without redirecting',
    async (role, user, roleLabel) => {
      const router = renderAppAtRoot(role)

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: `Welcome, ${user.name}`,
        }),
      ).toBeInTheDocument()
      expect(
        screen.getByText('A quick view of your registered assets today'),
      ).toBeInTheDocument()
      expect(screen.getAllByText(roleLabel).length).toBeGreaterThan(0)
      expect(screen.getByTestId('dashboard-scope-chip')).toHaveTextContent(
        'Shared by System Admin and Viewer',
      )
      expect(
        screen.getByRole('navigation', { name: 'Main navigation' }),
      ).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/')
      expect(screen.queryByText('Not authorized')).not.toBeInTheDocument()
    },
  )

  it('renders the viewer quick access with only Assets and Map links', () => {
    setRole('viewer')
    renderPage()

    const quickAccess = screen.getByTestId('quick-access')
    const links = within(quickAccess).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/assets',
      '/map',
    ])
    expect(within(quickAccess).getByText('Asset registry')).toBeInTheDocument()
    expect(within(quickAccess).getByText('Open map')).toBeInTheDocument()
    expect(screen.queryByTestId('quick-categories')).not.toBeInTheDocument()
    expect(screen.queryByTestId('quick-accounts')).not.toBeInTheDocument()
    expect(screen.queryByTestId('category-view-all')).not.toBeInTheDocument()
  })

  it('renders all four System Admin quick access links with keyboard focus', async () => {
    const user = userEvent.setup()
    renderPage()

    const quickAccess = screen.getByTestId('quick-access')
    const links = within(quickAccess).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/assets',
      '/map',
      '/categories',
      '/accounts',
    ])
    expect(
      within(quickAccess).getByText('Manage categories'),
    ).toBeInTheDocument()
    expect(within(quickAccess).getByText('Manage accounts')).toBeInTheDocument()
    expect(screen.getByTestId('category-view-all')).toHaveAttribute(
      'href',
      '/categories',
    )

    await user.tab()
    expect(screen.getByTestId('quick-assets')).toHaveFocus()
    await user.tab()
    expect(screen.getByTestId('quick-map')).toHaveFocus()
    await user.tab()
    expect(screen.getByTestId('quick-categories')).toHaveFocus()
    await user.tab()
    expect(screen.getByTestId('quick-accounts')).toHaveFocus()
  })

  it('gives quick-access links accessible names that include visible titles and descriptions', () => {
    renderPage()

    expect(screen.getByTestId('quick-assets')).toHaveAccessibleName(
      /Asset registry\s+Search and filter registered assets by name, number, category, status, or registration date/,
    )
    expect(screen.getByTestId('quick-map')).toHaveAccessibleName(
      /Open map\s+Browse assets by status/,
    )
    expect(screen.getByTestId('quick-categories')).toHaveAccessibleName(
      /Manage categories\s+Arabic and English names/,
    )
    expect(screen.getByTestId('quick-accounts')).toHaveAccessibleName(
      /Manage accounts\s+Create, edit, and disable accounts/,
    )
  })

  it('shows four KPI tiles and the fixed-order status breakdown from the summary', () => {
    renderPage()

    const total = screen.getByTestId('kpi-total')
    expect(within(total).getByText('Total assets')).toBeInTheDocument()
    expect(within(total).getByText('9')).toBeInTheDocument()
    expect(
      within(total).getByText('All statuses, excluding deleted'),
    ).toBeInTheDocument()

    expect(
      within(screen.getByTestId('kpi-good')).getByText('Good'),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('kpi-good')).getByText('5'),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('kpi-needs_maintenance')).getByText(
        'Needs maintenance',
      ),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('kpi-needs_maintenance')).getByText('1'),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('kpi-out_of_service')).getByText(
        'Out of service',
      ),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('kpi-out_of_service')).getByText('3'),
    ).toBeInTheDocument()

    const statusRows = within(screen.getByTestId('status-list')).getAllByRole(
      'listitem',
    )
    expect(statusRows.map((row) => row.getAttribute('data-testid'))).toEqual([
      'status-row-good',
      'status-row-needs_maintenance',
      'status-row-out_of_service',
    ])
    for (const [row, status, label, count] of [
      [statusRows[0], 'good', 'Good', '5'],
      [statusRows[1], 'maintenance', 'Needs maintenance', '1'],
      [statusRows[2], 'out', 'Out of service', '3'],
    ] as const) {
      expect(within(row).getByText(label)).toBeInTheDocument()
      expect(within(row).getByText(count)).toBeInTheDocument()
      const badge = row.querySelector(`[data-status="${status}"]`)
      expect(badge).not.toBeNull()
      expect(badge?.querySelector('svg')).not.toBeNull()
    }
  })

  it('shows every category including zeros with active-language names and exact counts', () => {
    renderPage()

    const categoryRegion = screen.getByRole('region', {
      name: 'Assets by category',
    })
    expect(
      within(categoryRegion).getByRole('heading', {
        level: 2,
        name: 'Assets by category',
      }),
    ).toBeInTheDocument()
    expect(
      within(categoryRegion).getByText('All categories, including zero counts'),
    ).toBeInTheDocument()

    const rows = within(screen.getByTestId('category-list')).getAllByRole(
      'listitem',
    )
    expect(rows.map((row) => row.getAttribute('data-testid'))).toEqual([
      'category-row-cat-light',
      'category-row-cat-sign',
      'category-row-cat-empty',
    ])
    expect(within(rows[0]).getByText('Light poles')).toBeInTheDocument()
    expect(within(rows[0]).getByText('5')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Guide signs')).toBeInTheDocument()
    expect(within(rows[1]).getByText('4')).toBeInTheDocument()
    expect(within(rows[2]).getByText('Parks')).toBeInTheDocument()
    expect(within(rows[2]).getByText('0')).toBeInTheDocument()

    expect(screen.getByTestId('category-bar-cat-light')).toHaveStyle({
      width: '100%',
    })
    expect(screen.getByTestId('category-bar-cat-empty')).toHaveStyle({
      width: '0%',
    })
  })

  it('fills missing status entries with zero in fixed order', () => {
    mockSummary({
      ...SUMMARY,
      byStatus: [{ status: 'good', count: 5 }],
    })
    renderPage()

    const statusRows = within(screen.getByTestId('status-list')).getAllByRole(
      'listitem',
    )
    expect(statusRows.map((row) => row.getAttribute('data-testid'))).toEqual([
      'status-row-good',
      'status-row-needs_maintenance',
      'status-row-out_of_service',
    ])
    expect(
      within(statusRows[1]).getByText('Needs maintenance'),
    ).toBeInTheDocument()
    expect(within(statusRows[1]).getByText('0')).toBeInTheDocument()
    expect(
      within(statusRows[2]).getByText('Out of service'),
    ).toBeInTheDocument()
    expect(within(statusRows[2]).getByText('0')).toBeInTheDocument()
  })

  it('shows the zero-asset state while still listing every category and all three statuses with 0', () => {
    mockSummary(EMPTY)
    renderPage()

    expect(screen.getByTestId('dashboard-empty')).toHaveTextContent(
      'No assets are registered yet. Every category and status is shown with 0.',
    )
    for (const testId of [
      'kpi-total',
      'kpi-good',
      'kpi-needs_maintenance',
      'kpi-out_of_service',
    ]) {
      expect(
        within(screen.getByTestId(testId)).getByText('0'),
      ).toBeInTheDocument()
    }

    const categoryRows = within(
      screen.getByTestId('category-list'),
    ).getAllByRole('listitem')
    expect(categoryRows).toHaveLength(2)
    for (const row of categoryRows) {
      expect(within(row).getByText('0')).toBeInTheDocument()
    }
    expect(within(categoryRows[0]).getByText('Light poles')).toBeInTheDocument()
    expect(within(categoryRows[1]).getByText('Guide signs')).toBeInTheDocument()

    const statusRows = within(screen.getByTestId('status-list')).getAllByRole(
      'listitem',
    )
    expect(statusRows).toHaveLength(3)
    for (const row of statusRows) {
      expect(within(row).getByText('0')).toBeInTheDocument()
    }
    expect(within(statusRows[0]).getByText('Good')).toBeInTheDocument()
    expect(
      within(statusRows[1]).getByText('Needs maintenance'),
    ).toBeInTheDocument()
    expect(
      within(statusRows[2]).getByText('Out of service'),
    ).toBeInTheDocument()
  })

  it('provides an accessible table summary with semantic headings for both breakdowns', () => {
    renderPage()

    const categoryRegion = screen.getByRole('region', {
      name: 'Assets by category',
    })
    const statusRegion = screen.getByRole('region', {
      name: 'Assets by status',
    })
    expect(
      within(statusRegion).getByRole('heading', {
        level: 2,
        name: 'Assets by status',
      }),
    ).toBeInTheDocument()

    const categoryTable = within(categoryRegion).getByRole('table')
    expect(categoryTable).toHaveAttribute('data-testid', 'category-table')
    expect(categoryTable.closest('[data-slot="table-container"]')).toHaveClass(
      'overflow-visible',
    )
    expect(
      categoryTable.closest('[data-slot="table-container"]'),
    ).not.toHaveClass('overflow-x-auto')
    expect(
      within(categoryTable).getByText('Exact asset counts by category'),
    ).toBeInTheDocument()
    expect(
      within(categoryTable).getByRole('columnheader', { name: 'Category' }),
    ).toBeInTheDocument()
    expect(
      within(categoryTable).getByRole('columnheader', { name: 'Asset count' }),
    ).toBeInTheDocument()
    expect(within(categoryTable).getAllByRole('row')).toHaveLength(4)
    expect(within(categoryTable).getByText('Light poles')).toBeInTheDocument()
    expect(within(categoryTable).getByText('Parks')).toBeInTheDocument()

    const statusTable = within(statusRegion).getByRole('table')
    expect(statusTable).toHaveAttribute('data-testid', 'status-table')
    expect(statusTable.closest('[data-slot="table-container"]')).toHaveClass(
      'overflow-visible',
    )
    expect(
      statusTable.closest('[data-slot="table-container"]'),
    ).not.toHaveClass('overflow-x-auto')
    expect(
      within(statusTable).getByText('Exact asset counts by status'),
    ).toBeInTheDocument()
    expect(
      within(statusTable).getByRole('columnheader', { name: 'Status' }),
    ).toBeInTheDocument()
    expect(
      within(statusTable).getByRole('columnheader', { name: 'Asset count' }),
    ).toBeInTheDocument()
    expect(within(statusTable).getAllByRole('row')).toHaveLength(4)
    for (const label of ['Good', 'Needs maintenance', 'Out of service']) {
      expect(within(statusTable).getByText(label)).toBeInTheDocument()
    }
  })

  it('keeps a long category list inside the fixed-height scrollable area', () => {
    const manyCategories = Array.from({ length: 25 }, (_, index) => ({
      categoryId: `cat-${index + 1}`,
      nameAr: `تصنيف ${index + 1}`,
      nameEn: `Category ${index + 1}`,
      count: 25 - index,
    }))
    mockSummary({
      total: manyCategories.reduce((sum, category) => sum + category.count, 0),
      byStatus: SUMMARY.byStatus,
      byCategory: manyCategories,
    })
    renderPage()

    const list = screen.getByTestId('category-list')
    expect(list).toHaveClass('max-h-[260px]', 'overflow-y-auto')
    expect(list).toHaveAttribute('tabindex', '0')
    expect(list).toHaveAccessibleName('Assets by category')
    expect(within(list).getAllByRole('listitem')).toHaveLength(25)
    expect(within(list).getByText('Category 25')).toBeInTheDocument()
    expect(screen.getByTestId('category-bar-cat-1')).toHaveStyle({
      width: '100%',
    })
    expect(screen.getByTestId('category-bar-cat-25')).toHaveStyle({
      width: '4%',
    })
  })

  it('uses logical layout classes, responsive breakpoints, and no hard-coded direction', () => {
    const { container } = renderPage()

    expect(container.querySelector('[dir]')).toBeNull()
    const quickGrid = screen.getByTestId('quick-access').querySelector('div')
    expect(quickGrid).toHaveClass(
      'grid-cols-[repeat(auto-fit,minmax(210px,1fr))]',
      'gap-[10px]',
      'max-[980px]:grid-cols-1',
    )
    expect(screen.getByTestId('quick-assets')).toHaveClass('text-start')
    expect(screen.getByTestId('kpi-cards')).toHaveClass(
      'grid-cols-4',
      'gap-3',
      'max-[980px]:grid-cols-2',
    )
    expect(screen.getByTestId('dash-grid')).toHaveClass(
      'grid-cols-[1.25fr_1fr]',
      'gap-3.5',
      'max-[980px]:grid-cols-1',
    )
    expect(screen.getByTestId('category-card')).toHaveClass(
      'rounded-[var(--radius-lg)]',
    )
    expect(screen.getByTestId('category-list')).toHaveClass(
      'max-h-[260px]',
      'overflow-y-auto',
    )
  })

  it('switches headings, role label, cards, statuses, and category names between Arabic and English while counts stay unchanged', async () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Welcome, Admin User',
    )
    expect(screen.getByText('System Admin')).toBeInTheDocument()
    expect(
      within(screen.getByTestId('category-list')).getByText('Light poles'),
    ).toBeInTheDocument()
    expect(screen.getByTestId('kpi-total')).toHaveTextContent('9')

    await act(async () => {
      await i18n.changeLanguage('ar')
    })

    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'مرحباً، Admin User',
    )
    expect(screen.getByText('مدير النظام')).toBeInTheDocument()
    expect(screen.getByTestId('dashboard-scope-chip')).toHaveTextContent(
      'مشترك بين مدير النظام والمشاهد',
    )
    expect(screen.getByText('سجل الأصول')).toBeInTheDocument()
    expect(screen.getByText('فتح الخريطة')).toBeInTheDocument()
    expect(screen.getByText('إدارة التصنيفات')).toBeInTheDocument()
    expect(screen.getByText('إدارة الحسابات')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'الأصول حسب التصنيف' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'الأصول حسب الحالة' }),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('category-row-cat-light')).getByText(
        'أعمدة الإنارة',
      ),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('category-row-cat-sign')).getByText(
        'لافتات إرشادية',
      ),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('status-row-good')).getByText('بحالة جيدة'),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('status-row-needs_maintenance')).getByText(
        'يحتاج إلى صيانة',
      ),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('status-row-out_of_service')).getByText(
        'خارج الخدمة',
      ),
    ).toBeInTheDocument()
    expect(screen.getByTestId('kpi-total')).toHaveTextContent('9')
    expect(screen.getByTestId('kpi-good')).toHaveTextContent('5')
    expect(
      within(screen.getByTestId('category-row-cat-light')).getByText('5'),
    ).toBeInTheDocument()

    await act(async () => {
      await i18n.changeLanguage('en')
    })

    expect(document.documentElement.dir).toBe('ltr')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Welcome, Admin User',
    )
    expect(
      within(screen.getByTestId('category-row-cat-light')).getByText(
        'Light poles',
      ),
    ).toBeInTheDocument()
    expect(screen.getByTestId('kpi-total')).toHaveTextContent('9')
  })

  it('shows loading skeletons while the summary is pending', () => {
    mockLoading()
    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent('Loading dashboard')
    expect(screen.getByTestId('dashboard-skeleton')).toBeInTheDocument()
    expect(
      screen
        .getByTestId('dashboard-skeleton')
        .querySelectorAll('[data-slot="skeleton"]'),
    ).toHaveLength(6)
    expect(screen.queryByTestId('kpi-cards')).not.toBeInTheDocument()
    expect(screen.queryByTestId('category-card')).not.toBeInTheDocument()
    expect(screen.queryByTestId('status-card')).not.toBeInTheDocument()
  })

  it('shows a localized error alert and retries', async () => {
    const user = userEvent.setup()
    const refetch = mockError()
    renderPage()

    const alert = screen.getByRole('alert')
    expect(
      within(alert).getByText('Could not load the dashboard'),
    ).toBeInTheDocument()
    expect(
      within(alert).getByText(
        'Something went wrong while loading the indicators.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByTestId('kpi-cards')).not.toBeInTheDocument()

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
