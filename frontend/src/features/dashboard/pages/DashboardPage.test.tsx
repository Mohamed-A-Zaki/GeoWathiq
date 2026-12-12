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
import type { DashboardSummary } from '../types'
import { DashboardPage } from './DashboardPage'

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
        <DashboardPage />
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

  it('shows the total, by-status, and by-category indicators as cards, charts, and tables', () => {
    renderPage()

    expect(
      within(screen.getByTestId('kpi-total')).getByText('7'),
    ).toHaveAttribute('dir', 'ltr')
    expect(
      within(screen.getByTestId('kpi-good')).getByText('4'),
    ).toHaveAttribute('dir', 'ltr')
    expect(
      within(screen.getByTestId('kpi-out_of_service')).getByText('2'),
    ).toHaveAttribute('dir', 'ltr')

    expect(screen.getByTestId('status-chart')).toBeInTheDocument()
    expect(screen.getByTestId('category-chart')).toBeInTheDocument()

    const statusTable = screen.getByTestId('status-table')
    expect(within(statusTable).getByText('Good')).toBeInTheDocument()
    expect(
      within(statusTable).getByText('Needs maintenance'),
    ).toBeInTheDocument()
    expect(within(statusTable).getByText('Out of service')).toBeInTheDocument()
    expect(within(statusTable).getByText('4')).toHaveAttribute('dir', 'ltr')
    expect(within(statusTable).getAllByText('4')).toHaveLength(1)

    const categoryTable = screen.getByTestId('category-table')
    expect(within(categoryTable).getByText('Light poles')).toBeInTheDocument()
    expect(within(categoryTable).getByText('Signs')).toBeInTheDocument()
    expect(
      within(categoryTable).getByText('Empty category'),
    ).toBeInTheDocument()
    expect(within(categoryTable).getByText('5')).toHaveAttribute('dir', 'ltr')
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

  it('denies a Viewer the route and keeps the nav link hidden', () => {
    expect(
      visibleNavigation('viewer').some((item) => item.key === 'dashboard'),
    ).toBe(false)
    expect(
      visibleNavigation('system_admin').some(
        (item) => item.key === 'dashboard',
      ),
    ).toBe(true)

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
