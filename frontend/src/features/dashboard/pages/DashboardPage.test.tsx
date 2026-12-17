import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { visibleNavigation } from '@/app/layouts/navigation'
import { SystemAdminRoute } from '@/app/router'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { useDashboardSummary } from '../api/useDashboardSummary'
import type { DashboardCategoryCount, DashboardSummary } from '../types'
import { DashboardPage, buildCategoryChartData } from './DashboardPage'

vi.mock('../api/useDashboardSummary', () => ({
  useDashboardSummary: vi.fn(),
}))

const SUMMARY: DashboardSummary = {
  total: 7,
  byStatus: [
    { status: 'good', count: 4 },
    { status: 'needs_maintenance', count: 1 },
    { status: 'out_of_service', count: 2 },
  ],
  byCategory: [
    { id: 'cat-light', name: 'Light poles', count: 5 },
    { id: 'cat-sign', name: 'Signs', count: 2 },
    { id: 'cat-empty', name: 'Empty category', count: 0 },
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
    { id: 'cat-light', name: 'Light poles', count: 0 },
    { id: 'cat-sign', name: 'Signs', count: 0 },
  ],
}

// Ten categories in the API's name order, so the exact table must keep all ten
// while the chart only charts the eight largest and aggregates the rest.
const MANY: DashboardSummary = {
  total: 55,
  byStatus: SUMMARY.byStatus,
  byCategory: Array.from({ length: 10 }, (_, index) => ({
    id: `cat-${index + 1}`,
    name: `Category ${index + 1}`,
    count: 10 - index,
  })),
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

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

function renderDashboardRoute(role: 'system_admin' | 'viewer') {
  setRole(role)
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route
              path="/dashboard"
              element={
                <SystemAdminRoute>
                  <DashboardPage />
                </SystemAdminRoute>
              }
            />
            <Route path="/403" element={<div>Forbidden</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

describe('DashboardPage', () => {
  beforeAll(() => {
    if (!window.ResizeObserver) {
      class ResizeObserverMock {
        observe() {}
        unobserve() {}
        disconnect() {}
      }

      window.ResizeObserver =
        ResizeObserverMock as unknown as typeof ResizeObserver
    }
  })

  beforeEach(async () => {
    vi.clearAllMocks()
    setRole('system_admin')
    await i18n.changeLanguage('en')
    mockSummary(SUMMARY)
  })

  it('shows the welcome header, role badge, and quick-access cards before the indicators', () => {
    renderPage()

    const heading = screen.getByRole('heading', {
      level: 1,
      name: 'Dashboard',
    })
    const header = heading.closest('header')

    expect(header).not.toBeNull()
    expect(within(header!).getByText('Welcome, Test user.')).toBeInTheDocument()
    const roleBadge = within(header!).getByText('System Admin')
    expect(roleBadge).toBeInTheDocument()
    expect(roleBadge).toHaveAttribute('data-slot', 'badge')

    const quickLinks = screen.getByRole('region', { name: 'Quick access' })
    const links = within(quickLinks).getAllByRole('link')
    expect(
      links.map((link) => ({
        name: link.textContent,
        href: link.getAttribute('href'),
      })),
    ).toEqual([
      { name: 'Assets', href: '/assets' },
      { name: 'Map', href: '/map' },
      { name: 'Users', href: '/users' },
      { name: 'Categories', href: '/categories' },
    ])
    expect(
      within(quickLinks).queryByRole('link', { name: 'Dashboard' }),
    ).not.toBeInTheDocument()

    const kpiCards = screen.getByTestId('kpi-cards')
    const statusChart = screen.getByTestId('status-chart')
    const categoryChart = screen.getByTestId('category-chart')

    function appearsBefore(first: Node, second: Node) {
      expect(
        first.compareDocumentPosition(second) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    }

    appearsBefore(header!, quickLinks)
    appearsBefore(quickLinks, kpiCards)
    appearsBefore(kpiCards, statusChart)
    appearsBefore(statusChart, categoryChart)
  })

  it('follows the active locale and mirrors the quick-access arrows in Arabic', async () => {
    await i18n.changeLanguage('ar')
    renderPage()

    const heading = screen.getByRole('heading', {
      level: 1,
      name: 'لوحة المؤشرات',
    })
    const header = heading.closest('header')
    expect(within(header!).getByText('مرحبًا، Test user.')).toBeInTheDocument()
    expect(within(header!).getByText('مدير النظام')).toBeInTheDocument()

    const quickLinks = screen.getByRole('region', { name: 'وصول سريع' })
    expect(
      within(quickLinks)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['الأصول', 'الخريطة', 'المستخدمون', 'التصنيفات'])
    for (const link of within(quickLinks).getAllByRole('link')) {
      expect(
        link.querySelector('svg.lucide-arrow-right')?.getAttribute('class'),
      ).toContain('rtl:-scale-x-100')
    }
  })

  it('shows the total, by-status, and by-category indicators as cards, charts, and tables', () => {
    renderPage()

    expect(
      within(screen.getByTestId('kpi-total')).getByText('7'),
    ).not.toHaveAttribute('dir')
    expect(
      within(screen.getByTestId('kpi-good')).getByText('4'),
    ).not.toHaveAttribute('dir')
    expect(
      within(screen.getByTestId('kpi-out_of_service')).getByText('2'),
    ).not.toHaveAttribute('dir')

    expect(screen.getByTestId('status-chart')).toBeInTheDocument()
    expect(screen.getByTestId('category-chart')).toBeInTheDocument()

    const statusTable = screen.getByTestId('status-table')
    expect(within(statusTable).getByText('Good')).toBeInTheDocument()
    expect(
      within(statusTable).getByText('Needs maintenance'),
    ).toBeInTheDocument()
    expect(within(statusTable).getByText('Out of service')).toBeInTheDocument()
    expect(within(statusTable).getByText('4')).not.toHaveAttribute('dir')
    expect(within(statusTable).getAllByText('4')).toHaveLength(1)

    const categoryTable = screen.getByTestId('category-table')
    expect(within(categoryTable).getByText('Light poles')).toBeInTheDocument()
    expect(within(categoryTable).getByText('Signs')).toBeInTheDocument()
    expect(
      within(categoryTable).getByText('Empty category'),
    ).toBeInTheDocument()
    expect(within(categoryTable).getByText('5')).not.toHaveAttribute('dir')
  })

  it('shows 0 for the total and for every status and category on an empty registry', () => {
    mockSummary(EMPTY)
    renderPage()

    expect(
      within(screen.getByTestId('kpi-total')).getByText('0'),
    ).toBeInTheDocument()
    for (const status of ['good', 'needs_maintenance', 'out_of_service']) {
      expect(
        within(screen.getByTestId(`kpi-${status}`)).getByText('0'),
      ).toBeInTheDocument()
    }

    const statusTable = screen.getByTestId('status-table')
    expect(within(statusTable).getAllByText('0')).toHaveLength(3)

    const categoryTable = screen.getByTestId('category-table')
    expect(within(categoryTable).getByText('Light poles')).toBeInTheDocument()
    expect(within(categoryTable).getByText('Signs')).toBeInTheDocument()
    expect(within(categoryTable).getAllByText('0')).toHaveLength(2)

    expect(screen.getByText(/No assets are registered yet/)).toBeInTheDocument()
  })

  it('includes out-of-service assets in the total and the out-of-service count', () => {
    renderPage()

    const total = screen.getByTestId('kpi-total')
    const outOfService = screen.getByTestId('kpi-out_of_service')
    const statusTable = screen.getByTestId('status-table')

    expect(within(total).getByText('7')).toBeInTheDocument()
    expect(within(outOfService).getByText('2')).toBeInTheDocument()
    expect(within(statusTable).getByText('Out of service')).toBeInTheDocument()
    expect(within(statusTable).getByText('2')).toBeInTheDocument()
  })

  it('denies a Viewer the admin route and exposes the v2 role-filtered navigation', () => {
    expect(visibleNavigation('viewer').map((item) => item.key)).toEqual([
      'dashboard',
      'assets',
      'map',
    ])
    expect(visibleNavigation('system_admin').map((item) => item.key)).toEqual([
      'dashboard',
      'assets',
      'map',
      'categories',
      'accounts',
    ])
    expect(
      visibleNavigation('system_admin').find((item) => item.key === 'dashboard')
        ?.to,
    ).toBe('/')

    renderDashboardRoute('viewer')

    expect(screen.getByText('Forbidden')).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Dashboard' }),
    ).not.toBeInTheDocument()
  })

  it('exposes the exact numbers in a table alternative for every chart', () => {
    renderPage()

    const statusTable = screen.getByTestId('status-table')
    expect(
      within(statusTable).getByText('Exact asset counts by status'),
    ).toBeInTheDocument()

    const categoryTable = screen.getByTestId('category-table')
    expect(
      within(categoryTable).getByText('Exact asset counts by category'),
    ).toBeInTheDocument()

    // Every status and category is named in the table, so the data is never
    // conveyed by the chart colours alone.
    for (const label of [
      'Good',
      'Needs maintenance',
      'Out of service',
      'Light poles',
      'Signs',
      'Empty category',
    ]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0)
    }
  })

  it('lists every category and toggles the exact table', async () => {
    mockSummary(MANY)
    const user = userEvent.setup()
    renderPage()

    const table = screen.getByTestId('category-table')
    expect(table).toBeVisible()
    expect(within(table).getByText('Category 10')).toBeInTheDocument()

    const hide = screen.getByRole('button', { name: 'Hide exact counts' })
    const region = document.getElementById('category-count-table')

    expect(hide).toHaveAttribute('aria-expanded', 'true')
    expect(hide).toHaveAttribute('aria-controls', 'category-count-table')
    expect(region?.contains(table)).toBe(true)

    await user.click(hide)

    const show = screen.getByRole('button', { name: 'Show exact counts' })
    expect(show).toHaveAttribute('aria-expanded', 'false')
    expect(table).not.toBeVisible()

    await user.click(show)

    expect(
      screen.getByRole('button', { name: 'Hide exact counts' }),
    ).toHaveAttribute('aria-expanded', 'true')
    expect(table).toBeVisible()
  })

  it('shows a loading status while the summary is pending', () => {
    mockLoading()
    renderPage()

    expect(screen.getByText('Loading dashboard')).toBeInTheDocument()
    expect(screen.queryByTestId('kpi-cards')).not.toBeInTheDocument()
  })

  it('shows the load error and retries', async () => {
    const user = userEvent.setup()
    const refetch = mockError()
    renderPage()

    expect(screen.getByText('Could not load the dashboard')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })
})

describe('buildCategoryChartData', () => {
  const TEN_CATEGORIES: DashboardCategoryCount[] = [
    { id: 'c1', name: 'Alpha', count: 90 },
    { id: 'c2', name: 'Bravo', count: 80 },
    { id: 'c3', name: 'Charlie', count: 70 },
    { id: 'c4', name: 'Delta', count: 60 },
    { id: 'c5', name: 'Echo', count: 50 },
    { id: 'c6', name: 'Foxtrot', count: 40 },
    { id: 'c7', name: 'Golf', count: 30 },
    { id: 'c8', name: 'Hotel', count: 20 },
    { id: 'c9', name: 'India', count: 7 },
    { id: 'c10', name: 'Juliett', count: 3 },
  ]

  it('charts the top eight and aggregates the rest into one Other bar', () => {
    const data = buildCategoryChartData(TEN_CATEGORIES, 'Other')

    expect(data).toHaveLength(9)
    expect(data.slice(0, 8).map((datum) => datum.label)).toEqual([
      'Alpha',
      'Bravo',
      'Charlie',
      'Delta',
      'Echo',
      'Foxtrot',
      'Golf',
      'Hotel',
    ])
    expect(data.at(-1)).toMatchObject({
      key: 'other',
      label: 'Other',
      value: 10,
      color: 'var(--color-chart-3)',
    })
  })

  it('does not add Other when there are eight or fewer categories', () => {
    const data = buildCategoryChartData(TEN_CATEGORIES.slice(0, 8), 'Other')

    expect(data).toHaveLength(8)
    expect(data.some((datum) => datum.key === 'other')).toBe(false)
  })

  it('breaks count ties by name ascending', () => {
    const data = buildCategoryChartData(
      [
        { id: 'beta', name: 'Beta', count: 5 },
        { id: 'alpha', name: 'Alpha', count: 5 },
        { id: 'gamma', name: 'Gamma', count: 9 },
      ],
      'Other',
    )

    expect(data.map((datum) => datum.label)).toEqual(['Gamma', 'Alpha', 'Beta'])
  })
})
