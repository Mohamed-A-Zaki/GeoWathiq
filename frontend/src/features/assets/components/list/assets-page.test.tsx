import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Direction } from 'radix-ui'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { i18n } from '@/shared/i18n'
import { apiClient } from '@/shared/lib/api/client'
import { useSessionStore } from '@/shared/stores/session.store'
import { toast } from '@/shared/ui/toast'
import { TooltipProvider } from '@/shared/ui/tooltip'
import type {
  AssetRegistryItem,
  AssetRegistryListResult,
} from '../../api/asset-queries'
import { AssetsPage } from '../../pages/assets-page'

vi.mock('@/shared/lib/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@/features/categories', () => ({
  useCategories: () => ({
    data: [
      { id: 'cat-light', name: 'Light poles' },
      { id: 'cat-sign', name: 'Signs' },
    ],
  }),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

const CATEGORY = {
  id: 'cat-light',
  nameAr: 'إنارة',
  nameEn: 'Light poles',
}

function makeAsset(index: number): AssetRegistryItem {
  return {
    id: `asset-${index}`,
    assetNumber: `AST-${String(index).padStart(6, '0')}`,
    name: `Street light ${index}`,
    category: CATEGORY,
    status: index % 3 === 0 ? 'needs_maintenance' : 'good',
    location: { latitude: 24.7136, longitude: 46.6753 },
    photoUrl: index % 2 === 0 ? `/assets/asset-${index}/photo` : null,
    notes: index === 1 ? 'Near the main gate' : null,
    createdByUserId: 'user-1',
    createdAt: '2026-12-11T10:00:00.000Z',
    updatedAt: '2026-12-11T10:00:00.000Z',
  }
}

function makePage(
  params: Record<string, unknown>,
  overrides: Partial<AssetRegistryListResult['meta']> = {},
): AssetRegistryListResult {
  const requestedPage =
    typeof params.page === 'number' && params.page > 0 ? params.page : 1
  const total = 45
  const totalPages = 5
  const page = Math.min(requestedPage, totalPages)
  const start = (page - 1) * 10 + 1
  const items = Array.from({ length: 10 }, (_, offset) =>
    makeAsset(start + offset),
  )

  return {
    items,
    meta: {
      page,
      pageSize: 10,
      total,
      totalPages,
      ...overrides,
    },
  }
}

type ListResponder = (
  params: Record<string, unknown>,
) => Promise<unknown> | unknown

let listCalls: Array<{ url: string; params: Record<string, unknown> }> = []
let listResponder: ListResponder = (params) => makePage(params)

function setListResponder(responder: ListResponder) {
  listResponder = responder
}

function setRole(role: 'system_admin' | 'viewer') {
  useSessionStore.setState({
    user: {
      id: 'user-1',
      name: 'Test user',
      username: 'test.user',
      role,
      status: 'active',
    },
    status: 'authenticated',
  })
}

function LocationDisplay() {
  const location = useLocation()
  return (
    <>
      <div data-testid="location">{location.search}</div>
      <div data-testid="pathname">{location.pathname}</div>
    </>
  )
}

function renderPage(
  initialEntry = '/assets',
  role: 'system_admin' | 'viewer' = 'system_admin',
) {
  setRole(role)
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

  const dir = i18n.language === 'ar' ? 'rtl' : 'ltr'

  const view = render(
    <I18nextProvider i18n={i18n}>
      <Direction.DirectionProvider dir={dir}>
        <TooltipProvider delayDuration={0}>
          <QueryClientProvider client={queryClient}>
            <MemoryRouter initialEntries={[initialEntry]}>
              <Routes>
                <Route path="/assets" element={<AssetsPage />} />
                <Route
                  path="/assets/:id"
                  element={<div>Asset details page</div>}
                />
                <Route path="/map" element={<div>Map page</div>} />
              </Routes>
              <LocationDisplay />
            </MemoryRouter>
          </QueryClientProvider>
        </TooltipProvider>
      </Direction.DirectionProvider>
    </I18nextProvider>,
  )

  return { ...view, queryClient, invalidateSpy }
}

function currentParams(): URLSearchParams {
  return new URLSearchParams(screen.getByTestId('location').textContent ?? '')
}

function lastListParams(): Record<string, unknown> | undefined {
  return listCalls.at(-1)?.params
}

describe('AssetsPage', () => {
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

    if (!window.matchMedia) {
      window.matchMedia = vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as typeof window.matchMedia
    }

    Element.prototype.hasPointerCapture = vi.fn(() => false)
    Element.prototype.releasePointerCapture = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
  })

  beforeEach(async () => {
    await i18n.changeLanguage('en')
    listCalls = []
    listResponder = (params) => makePage(params)
    vi.mocked(apiClient.get).mockReset()
    vi.mocked(apiClient.get).mockImplementation(async (url, config) => {
      listCalls.push({
        url,
        params: (config?.params ?? {}) as Record<string, unknown>,
      })
      const data = await listResponder(listCalls.at(-1)?.params ?? {})
      return { data } as never
    })
    vi.mocked(apiClient.delete).mockReset()
    vi.mocked(apiClient.delete).mockResolvedValue({ data: undefined } as never)
    vi.mocked(toast.success).mockReset()
  })

  afterEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('loads newest-first with no sort/order, 10 rows, and visible pagination for one non-empty page', async () => {
    setListResponder((params) =>
      makePage(params, { total: 10, totalPages: 1, page: 1 }),
    )
    renderPage('/assets')

    expect(await screen.findByText('AST-000001')).toBeInTheDocument()
    expect(listCalls[0]).toEqual({ url: '/assets', params: {} })
    expect(screen.getByText('Street light 1')).toBeInTheDocument()
    expect(screen.getAllByText('Light poles').length).toBeGreaterThan(0)
    expect(screen.getAllByText('11/12/2026').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Photo').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Notes').length).toBeGreaterThan(0)
    expect(
      screen.getByRole('columnheader', { name: 'Asset number' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: 'Asset name' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: 'Registration date' }),
    ).toBeInTheDocument()

    const pagination = screen.getByRole('navigation', {
      name: 'Asset list pages',
    })
    expect(
      within(pagination).getByRole('button', { name: 'Previous' }),
    ).toBeDisabled()
    expect(
      within(pagination).getByRole('button', { name: 'Next' }),
    ).toBeDisabled()
    expect(screen.getByText('Showing 1–10 of 10')).toBeInTheDocument()
  })

  it('sends sort=relevance with no order after the search debounce and resets page to 1', async () => {
    const { queryClient } = renderPage('/assets?page=2')
    await screen.findByText('AST-000011')
    expect(lastListParams()).toEqual({ page: 2 })

    const input = screen.getByLabelText('Search by asset name or number...')
    fireEvent.change(input, { target: { value: 'light' } })

    await waitFor(
      () => {
        expect(lastListParams()).toEqual({
          search: 'light',
          sort: 'relevance',
        })
      },
      { timeout: 2000 },
    )
    expect(input).toHaveValue('light')
    expect(currentParams().get('search')).toBe('light')
    expect(currentParams().get('page')).toBeNull()
    expect(currentParams().get('sort')).toBeNull()

    expect(
      queryClient.getQueryCache().find({
        queryKey: ['assets', 'list', { search: 'light', sort: 'relevance' }],
      }),
    ).toBeDefined()
  })

  it('drops relevance and returns to newest-first when the search is cleared with no column chosen', async () => {
    renderPage('/assets?search=light')
    await waitFor(() =>
      expect(lastListParams()).toEqual({ search: 'light', sort: 'relevance' }),
    )

    const input = screen.getByLabelText('Search by asset name or number...')
    fireEvent.change(input, { target: { value: '' } })

    await waitFor(() => expect(lastListParams()).toEqual({}), {
      timeout: 2000,
    })
    expect(currentParams().get('search')).toBeNull()
    expect(currentParams().get('sort')).toBeNull()
    expect(currentParams().get('order')).toBeNull()
  })

  it('uses explicit column sort/order while searching and clears relevance', async () => {
    renderPage('/assets?search=light&sort=name&order=desc&page=2')
    await screen.findByText('AST-000011')
    expect(lastListParams()).toEqual({
      search: 'light',
      sort: 'name',
      order: 'desc',
      page: 2,
    })
    expect(
      screen.getByRole('columnheader', { name: 'Asset name' }),
    ).toHaveAttribute('aria-sort', 'descending')

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Sort by Asset name' }))

    await waitFor(() =>
      expect(lastListParams()).toEqual({
        search: 'light',
        sort: 'name',
        order: 'asc',
      }),
    )
    expect(currentParams().get('order')).toBe('asc')
    expect(currentParams().get('page')).toBeNull()
  })

  it('choosing a column overrides relevance and toggles order with page reset', async () => {
    const user = userEvent.setup()
    renderPage('/assets?search=light&page=2')
    await screen.findByText('AST-000011')

    await user.click(
      screen.getByRole('button', { name: 'Sort by Asset number' }),
    )
    await waitFor(() =>
      expect(lastListParams()).toEqual({
        search: 'light',
        sort: 'asset_number',
        order: 'asc',
      }),
    )
    expect(currentParams().get('sort')).toBe('asset_number')
    expect(currentParams().get('order')).toBe('asc')
    expect(currentParams().get('page')).toBeNull()

    await user.click(
      screen.getByRole('button', { name: 'Sort by Asset number' }),
    )
    await waitFor(() =>
      expect(lastListParams()).toEqual({
        search: 'light',
        sort: 'asset_number',
        order: 'desc',
      }),
    )
  })

  it('combines search, category, status, date range, explicit sort, and page', async () => {
    renderPage(
      '/assets?search=light&categoryId=cat-light&status=needs_maintenance&from=2026-12-01&to=2026-12-31&sort=created_at&order=asc&page=2',
    )
    await screen.findByText('AST-000011')

    expect(lastListParams()).toEqual({
      search: 'light',
      categoryId: 'cat-light',
      status: 'needs_maintenance',
      from: '2026-12-01',
      to: '2026-12-31',
      sort: 'created_at',
      order: 'asc',
      page: 2,
    })
  })

  it('blocks the request client-side for an invalid date range', async () => {
    renderPage('/assets?from=2026-12-31&to=2026-12-01')

    expect(
      await screen.findByText(
        'Registration from must be on or before registration to.',
      ),
    ).toBeInTheDocument()
    expect(listCalls).toHaveLength(0)
    expect(screen.getByLabelText('Registration from')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('clamps a page beyond the last page using server meta.page', async () => {
    setListResponder((params) => {
      const result = makePage({ ...params, page: 2 })
      return result
    })
    renderPage('/assets?page=99')

    await waitFor(() => {
      expect(currentParams().get('page')).toBe('2')
    })
    await waitFor(() => expect(lastListParams()).toEqual({ page: 2 }))
    expect(listCalls[0]?.params).toEqual({ page: 99 })
  })

  it('navigates pages through URL parameters and resets to page 1', async () => {
    const user = userEvent.setup()
    renderPage('/assets')
    await screen.findByText('AST-000001')

    const pagination = screen.getByRole('navigation', {
      name: 'Asset list pages',
    })
    await user.click(within(pagination).getByRole('button', { name: 'Next' }))

    await waitFor(() => expect(lastListParams()).toEqual({ page: 2 }))
    expect(currentParams().get('page')).toBe('2')

    await user.click(
      within(
        screen.getByRole('navigation', { name: 'Asset list pages' }),
      ).getByRole('button', { name: 'Go to page 1' }),
    )
    await waitFor(() => {
      expect(lastListParams()).toEqual({})
      expect(currentParams().get('page')).toBeNull()
    })
  })

  it('shows a localized empty state with clear-filters and no pagination when zero assets match', async () => {
    setListResponder(() => ({
      items: [],
      meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
    }))
    const user = userEvent.setup()
    renderPage('/assets?search=zzz&categoryId=cat-light')

    expect(await screen.findByText('No matching assets')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Try adjusting your search or filters, or clear them to see all assets.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Asset list pages' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()

    const emptyRegion = screen
      .getByText('No matching assets')
      .closest('[role="status"]') as HTMLElement
    await user.click(
      within(emptyRegion).getByRole('button', { name: 'Clear filters' }),
    )

    await waitFor(() => expect(lastListParams()).toEqual({}))
    expect(currentParams().get('search')).toBeNull()
    expect(currentParams().get('categoryId')).toBeNull()
    expect(await screen.findByText('No assets yet')).toBeInTheDocument()
  })

  it('renders skeleton rows while loading', async () => {
    setListResponder(() => new Promise(() => {}))
    renderPage('/assets')

    expect(screen.getByText('Loading assets')).toBeInTheDocument()
  })

  it('shows a retryable error alert that preserves filters', async () => {
    let attempts = 0
    setListResponder((params) => {
      attempts += 1
      if (attempts === 1) {
        return Promise.reject(new Error('network'))
      }
      return makePage(params)
    })
    const user = userEvent.setup()
    renderPage('/assets?categoryId=cat-light&status=good')

    expect(await screen.findByText('Could not load assets')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('AST-000001')).toBeInTheDocument()
    expect(lastListParams()).toEqual({
      categoryId: 'cat-light',
      status: 'good',
    })
  })

  it('renders Viewers read-only with no add, edit, or delete controls and opens details', async () => {
    const user = userEvent.setup()
    renderPage('/assets', 'viewer')
    await screen.findByText('AST-000001')

    expect(
      screen.getByText(
        'Read-only mode: adding, editing, and deleting assets is disabled.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Add asset' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'View details' })[0])
    expect(screen.getByTestId('pathname')).toHaveTextContent('/assets/asset-1')
    expect(screen.getByTestId('location')).toHaveTextContent('')
    expect(screen.getByText('Asset details page')).toBeInTheDocument()
    expect(screen.queryByText('Map page')).not.toBeInTheDocument()
  })

  it('gives System Admins add, edit, and delete actions and cancels delete without a request', async () => {
    const user = userEvent.setup()
    renderPage('/assets')
    await screen.findByText('AST-000001')

    expect(screen.getByRole('link', { name: 'Add asset' })).toHaveAttribute(
      'href',
      '/assets/new',
    )
    expect(screen.getAllByRole('link', { name: 'Edit' })[0]).toHaveAttribute(
      'href',
      '/assets/asset-1/edit',
    )

    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0])

    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('Delete asset?')).toBeInTheDocument()
    expect(
      within(dialog).getByText('Street light 1 (AST-000001)'),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        'The asset will disappear from the registry, search, map, and dashboard. It is retained in the database with its photo and is not auto-purged; no restore function exists.',
      ),
    ).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(apiClient.delete).not.toHaveBeenCalled()
  })

  it('confirms soft delete, shows the toast, invalidates views, and clamps an out-of-range page', async () => {
    let deleted = false
    setListResponder((params) => {
      if (deleted) {
        return {
          items: [makeAsset(1)],
          meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 },
        }
      }
      return makePage(params)
    })
    vi.mocked(apiClient.delete).mockImplementation(async () => {
      deleted = true
      return { data: undefined } as never
    })
    const user = userEvent.setup()
    const { invalidateSpy } = renderPage('/assets?page=2')
    await screen.findByText('AST-000011')

    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0])
    const dialog = await screen.findByRole('alertdialog')
    await user.click(
      within(dialog).getByRole('button', { name: 'Delete asset' }),
    )

    await waitFor(() => {
      expect(apiClient.delete).toHaveBeenCalledWith('/assets/asset-11')
    })
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        'Asset deleted (retained, no restore)',
      )
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['assets'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['assets', 'map'] })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['assets', 'detail'],
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['dashboard'] })

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(currentParams().get('page')).toBeNull()
    })
    await screen.findByText('AST-000001')
  })

  it('shows a localized error when delete fails', async () => {
    vi.mocked(apiClient.delete).mockRejectedValueOnce(new Error('boom'))
    const user = userEvent.setup()
    renderPage('/assets')
    await screen.findByText('AST-000001')

    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0])
    const dialog = await screen.findByRole('alertdialog')
    await user.click(
      within(dialog).getByRole('button', { name: 'Delete asset' }),
    )

    expect(
      await within(dialog).findByText('Could not delete the asset'),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText('Something went wrong. Try again.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('renders Arabic RTL labels, localized category, dates, and mirrored pagination', async () => {
    await i18n.changeLanguage('ar')
    renderPage('/assets')
    await screen.findByText('AST-000001')

    expect(document.documentElement.dir).toBe('rtl')
    expect(
      screen.getByRole('heading', { level: 1, name: 'سجل الأصول' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('إنارة').length).toBeGreaterThan(0)
    expect(screen.getAllByText('11/12/2026').length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: 'إضافة أصل' })).toHaveAttribute(
      'href',
      '/assets/new',
    )

    const nav = screen.getByRole('navigation', {
      name: 'صفحات قائمة الأصول',
    })
    const buttons = within(nav).getAllByRole('button')
    const previous = buttons[0]
    const next = buttons[buttons.length - 1]
    expect(previous).toHaveAccessibleName('السابق')
    expect(next).toHaveAccessibleName('التالي')
    expect(previous.querySelector('.lucide-chevron-right')).not.toBeNull()
    expect(next.querySelector('.lucide-chevron-left')).not.toBeNull()
    expect(screen.getByText('عرض 1–10 من 45')).toBeInTheDocument()
  })

  it('shows styled localized tooltips on admin row actions instead of native titles', async () => {
    const user = userEvent.setup()
    renderPage('/assets')
    await screen.findByText('AST-000001')

    const editLink = screen.getAllByRole('link', { name: 'Edit' })[0]
    const deleteButton = screen.getAllByRole('button', { name: 'Delete' })[0]
    expect(editLink).not.toHaveAttribute('title')
    expect(deleteButton).not.toHaveAttribute('title')

    await user.hover(editLink)
    const editTooltip = await screen.findByRole('tooltip')
    expect(editTooltip).toHaveTextContent('Edit')
    expect(editTooltip).toHaveAttribute('data-side', 'top')
    expect(editTooltip).toHaveClass(
      'bg-[var(--color-neutral-900)]',
      'text-[var(--color-neutral-0)]',
      'rounded-[var(--radius-md)]',
      'shadow-[var(--shadow-md)]',
    )
    expect(editLink).toHaveAttribute('aria-describedby', editTooltip.id)
    await user.unhover(editLink)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    await user.hover(deleteButton)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Delete')
    await user.unhover(deleteButton)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })

  it('shows the view-details tooltip for Viewers on hover and keyboard focus', async () => {
    renderPage('/assets', 'viewer')
    await screen.findByText('AST-000001')

    const viewButton = screen.getAllByRole('button', {
      name: 'View details',
    })[0]
    expect(viewButton).not.toHaveAttribute('title')

    act(() => {
      viewButton.focus()
    })
    const tooltip = await screen.findByRole('tooltip')
    expect(tooltip).toHaveTextContent('View details')
    expect(viewButton).toHaveAttribute('aria-describedby', tooltip.id)

    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: 'Escape',
      code: 'Escape',
    })
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })

  it('shows right-to-left Arabic tooltips on admin row actions', async () => {
    await i18n.changeLanguage('ar')
    const user = userEvent.setup()
    renderPage('/assets')
    await screen.findByText('AST-000001')

    const editLink = screen.getAllByRole('link', { name: 'تعديل' })[0]
    const deleteButton = screen.getAllByRole('button', { name: 'حذف' })[0]
    expect(editLink).not.toHaveAttribute('title')
    expect(deleteButton).not.toHaveAttribute('title')

    await user.hover(editLink)
    const editTooltip = await screen.findByRole('tooltip')
    expect(editTooltip).toHaveTextContent('تعديل')
    expect(editTooltip).toHaveAttribute('dir', 'rtl')
    expect(editTooltip).toHaveAttribute('data-side', 'top')
    await user.unhover(editLink)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    await user.hover(deleteButton)
    const deleteTooltip = await screen.findByRole('tooltip')
    expect(deleteTooltip).toHaveTextContent('حذف')
    expect(deleteTooltip).toHaveAttribute('dir', 'rtl')
  })
})
