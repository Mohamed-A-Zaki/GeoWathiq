import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { toast } from '@/shared/ui/toast'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { useCategories } from '@/features/categories'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import { useAssets } from '../api/useAssets'
import { useDeleteAsset } from '../api/useDeleteAsset'
import type { AssetListItem, AssetListParams, AssetListResult } from '../types'
import { AssetListPage } from './AssetListPage'

vi.mock('@/features/categories', () => ({
  useCategories: vi.fn(),
}))

vi.mock('../api/useAssets', () => ({
  useAssets: vi.fn(),
}))

vi.mock('../api/useDeleteAsset', () => ({
  useDeleteAsset: vi.fn(),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

const CATEGORIES = [
  { id: 'cat-light', name: 'Light poles' },
  { id: 'cat-sign', name: 'Signs' },
]

const ASSETS: AssetListItem[] = [
  {
    id: 'asset-1',
    assetNumber: 'AST-000041',
    name: 'Street light 12',
    categoryId: 'cat-light',
    categoryName: 'Light poles',
    status: 'good',
    location: { lat: 24.7136, lng: 46.6753 },
    photoPath: 'assets/asset-1/photo.jpg',
    photoUrl: '/assets/asset-1/photo',
    notes: null,
    createdByUserId: 'user-1',
    createdAt: '2026-12-11T10:00:00.000Z',
    updatedAt: '2026-12-11T10:00:00.000Z',
  },
  {
    id: 'asset-2',
    assetNumber: 'AST-000042',
    name: 'Bus stop sign',
    categoryId: 'cat-sign',
    categoryName: 'Signs',
    status: 'needs_maintenance',
    location: { lat: 24.72, lng: 46.68 },
    photoPath: 'assets/asset-2/photo.jpg',
    photoUrl: '/assets/asset-2/photo',
    notes: null,
    createdByUserId: 'user-1',
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
]

function makeAssets(count: number, start: number): AssetListItem[] {
  return Array.from({ length: count }, (_, index) => {
    const number = start + index

    return {
      ...ASSETS[0],
      id: `asset-${number}`,
      assetNumber: `AST-${String(number).padStart(6, '0')}`,
      name: `Asset ${number}`,
    }
  })
}

const deleteMutate = vi.fn(
  (_id: string, options?: { onSuccess?: () => void }) => {
    options?.onSuccess?.()
  },
)

function mockAssetsResult(
  result: Partial<AssetListResult> = {},
): AssetListResult {
  const data: AssetListResult = {
    items: [],
    total: 0,
    page: 1,
    pageSize: 10,
    ...result,
  }

  vi.mocked(useAssets).mockReturnValue({
    data,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useAssets>)

  return data
}

function mockAssetsFiltered() {
  vi.mocked(useAssets).mockImplementation((params = {}) => {
    const filtered = Boolean(
      params.search || params.categoryId || params.status,
    )
    const data: AssetListResult = {
      items: filtered ? [ASSETS[0]] : ASSETS,
      total: filtered ? 1 : 45,
      page: params.page ?? 1,
      pageSize: 10,
    }

    return {
      data,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAssets>
  })
}

function mockAssetsError(refetch = vi.fn()) {
  vi.mocked(useAssets).mockReturnValue({
    data: undefined,
    isLoading: false,
    isError: true,
    refetch,
  } as unknown as ReturnType<typeof useAssets>)
}

function mockDeleteMutation(error: unknown = null) {
  vi.mocked(useDeleteAsset).mockReturnValue({
    mutate: deleteMutate,
    isPending: false,
    error,
  } as unknown as ReturnType<typeof useDeleteAsset>)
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

function LocationDisplay() {
  const location = useLocation()
  return <div data-testid="location">{location.search}</div>
}

function renderPage(initialEntry = '/assets') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/assets" element={<AssetListPage />} />
          </Routes>
          <LocationDisplay />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

function currentParams(): URLSearchParams {
  return new URLSearchParams(screen.getByTestId('location').textContent ?? '')
}

function lastAssetsParams(): AssetListParams | undefined {
  const calls = vi.mocked(useAssets).mock.calls
  return calls.at(-1)?.[0]
}

describe('AssetListPage', () => {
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
    vi.clearAllMocks()
    deleteMutate.mockReset()
    deleteMutate.mockImplementation(
      (_id: string, options?: { onSuccess?: () => void }) => {
        options?.onSuccess?.()
      },
    )
    mockDeleteMutation()
    vi.mocked(useCategories).mockReturnValue({
      data: CATEGORIES,
    } as unknown as ReturnType<typeof useCategories>)
    setRole('system_admin')
    await i18n.changeLanguage('en')
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows 10 rows on the first page of 45 with five pages', () => {
    mockAssetsResult({ items: makeAssets(10, 1), total: 45, page: 1 })

    renderPage()

    expect(lastAssetsParams()).toEqual({
      page: 1,
      pageSize: 10,
      sort: 'createdAt',
      order: 'desc',
    })
    expect(screen.getByText('Showing 1–10 of 45')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(11)
    expect(screen.getByText('Asset 10')).toBeInTheDocument()
    expect(screen.getByText('AST-000001')).not.toHaveAttribute('dir')
    expect(screen.getAllByText('Good')).toHaveLength(10)
    expect(
      screen.getByRole('button', { name: 'Go to page 1' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      screen.getByRole('button', { name: 'Go to page 5' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled()
  })

  it('shows the remaining five rows on the last page', () => {
    mockAssetsResult({ items: makeAssets(5, 41), total: 45, page: 5 })

    renderPage('/assets?page=5')

    expect(lastAssetsParams()).toMatchObject({ page: 5, pageSize: 10 })
    expect(screen.getByText('Showing 41–45 of 45')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(6)
    expect(
      screen.getByRole('button', { name: 'Go to page 5' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
  })

  it('writes search and filters to the URL and resets to page 1', async () => {
    const user = userEvent.setup()
    mockAssetsFiltered()

    renderPage('/assets?page=2')
    expect(lastAssetsParams()).toMatchObject({ page: 2 })

    await user.type(screen.getByLabelText('Search assets'), 'pump')

    await waitFor(() => {
      expect(currentParams().get('search')).toBe('pump')
    })
    expect(currentParams().get('page')).toBeNull()
    expect(lastAssetsParams()).toMatchObject({ search: 'pump', page: 1 })

    await user.click(screen.getByRole('combobox', { name: 'Category' }))
    await user.click(await screen.findByRole('option', { name: 'Light poles' }))

    await waitFor(() => {
      expect(currentParams().get('categoryId')).toBe('cat-light')
    })

    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(await screen.findByRole('option', { name: 'Good' }))

    await waitFor(() => {
      expect(currentParams().get('status')).toBe('good')
    })
    expect(lastAssetsParams()).toMatchObject({
      page: 1,
      pageSize: 10,
      sort: 'createdAt',
      order: 'desc',
      search: 'pump',
      categoryId: 'cat-light',
      status: 'good',
    })
    expect(screen.getByText('Showing 1–1 of 1')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(2)
  })

  it('sorts from the header and marks the active column', async () => {
    const user = userEvent.setup()
    mockAssetsResult({ items: ASSETS, total: 45, page: 1 })

    renderPage()

    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'none',
    )

    await user.click(screen.getByRole('button', { name: 'Sort by Name' }))

    await waitFor(() => {
      expect(currentParams().get('sort')).toBe('name')
      expect(currentParams().get('order')).toBe('asc')
    })
    expect(lastAssetsParams()).toMatchObject({
      page: 1,
      sort: 'name',
      order: 'asc',
    })
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )

    await user.click(screen.getByRole('button', { name: 'Sort by Name' }))

    await waitFor(() => {
      expect(currentParams().get('order')).toBe('desc')
    })
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'descending',
    )
  })

  it('deletes after confirmation and closes the dialog', async () => {
    const user = userEvent.setup()
    mockAssetsResult({ items: ASSETS, total: 45, page: 1 })

    renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('Delete asset?')).toBeInTheDocument()
    expect(within(dialog).getByText(/Street light 12/)).toBeInTheDocument()
    expect(within(dialog).getByText('AST-000041')).not.toHaveAttribute('dir')

    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    expect(deleteMutate).toHaveBeenCalledWith(
      ASSETS[0].id,
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    expect(toast.success).toHaveBeenCalledWith('Asset deleted.')
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('cancels deletion without calling the API', async () => {
    const user = userEvent.setup()
    mockAssetsResult({ items: ASSETS, total: 45, page: 1 })

    renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    expect(deleteMutate).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('shows the mapped not-found message when the asset is already gone', async () => {
    mockDeleteMutation(
      new ApiError('ASSET_NOT_FOUND', 'Asset not found', undefined, 404),
    )
    deleteMutate.mockImplementation(() => {})
    const user = userEvent.setup()
    mockAssetsResult({ items: ASSETS, total: 45, page: 1 })

    renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    expect(deleteMutate).toHaveBeenCalledTimes(1)
    expect(
      within(dialog).getByText('The asset no longer exists.'),
    ).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('hides admin actions for a viewer', () => {
    setRole('viewer')
    mockAssetsResult({ items: ASSETS, total: 45, page: 1 })

    renderPage()

    expect(
      screen.queryByRole('button', { name: 'Actions' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /Add asset/ }),
    ).not.toBeInTheDocument()
    expect(screen.getByText('Street light 12')).toBeInTheDocument()
  })

  it('shows the filtered empty state and clears the filters', async () => {
    const user = userEvent.setup()
    mockAssetsResult({ items: [], total: 0, page: 1 })

    renderPage('/assets?search=pump')
    expect(
      screen.getByText('No assets match these filters.'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    await waitFor(() => {
      expect(currentParams().get('search')).toBeNull()
    })
    expect(lastAssetsParams()).toEqual({
      page: 1,
      pageSize: 10,
      sort: 'createdAt',
      order: 'desc',
    })
    expect(
      screen.getByText('No assets yet. Add the first asset to get started.'),
    ).toBeInTheDocument()
  })

  it('shows the load error and retries', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockAssetsError(refetch)

    renderPage()

    expect(screen.getByText('Could not load assets')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('shows a loading status and skeleton', () => {
    vi.mocked(useAssets).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAssets>)

    renderPage()

    expect(screen.getByText('Loading assets')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
