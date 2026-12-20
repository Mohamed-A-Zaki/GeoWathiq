import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from 'react-router'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import type { Asset } from '@/features/assets'
import { useCategories } from '@/features/categories'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import {
  useAssetDetail,
  useMapAssets,
  type MapAssetPoint,
} from '../api/map-queries'
import { MapPage } from './map-page'

const TEST_ASSETS: MapAssetPoint[] = [
  {
    id: 'asset-1',
    assetNumber: 'AST-001',
    name: 'Pump one',
    status: 'good',
    categoryId: 'cat-1',
    lat: 24.71,
    lng: 46.67,
  },
  {
    id: 'asset-2',
    assetNumber: 'AST-002',
    name: 'Pump two',
    status: 'needs_maintenance',
    categoryId: 'cat-2',
    lat: 24.72,
    lng: 46.68,
  },
  {
    id: 'asset-3',
    assetNumber: 'AST-003',
    name: 'Pump three',
    status: 'out_of_service',
    categoryId: 'cat-3',
    lat: 24.73,
    lng: 46.69,
  },
]

const TEST_DETAIL: Asset = {
  id: 'asset-2',
  assetNumber: 'AST-002',
  name: 'Pump two',
  categoryId: 'cat-2',
  status: 'needs_maintenance',
  location: { lat: 24.72, lng: 46.68 },
  photoUrl: '/assets/asset-2/photo',
  notes: 'Check the valve before inspection.',
  createdByUserId: 'user-1',
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-16T10:00:00.000Z',
}

vi.mock('../api/map-queries', () => ({
  useMapAssets: vi.fn(),
  useAssetDetail: vi.fn(),
}))

vi.mock('../components/MapCanvas', async () => {
  const { MapLegend } = await import('../components/MapLegend')
  return {
    MapCanvas: ({
      assets,
      onSelect,
      selectedAssetId,
    }: {
      assets: readonly {
        id: string
        assetNumber: string
        name: string
      }[]
      onSelect: (assetId: string) => void
      selectedAssetId?: string | null
    }) => (
      <div data-testid="map-canvas">
        <MapLegend />
        {assets.map((asset) => (
          <button
            key={asset.id}
            type="button"
            aria-label={`${asset.assetNumber} — ${asset.name}`}
            className={
              selectedAssetId === asset.id
                ? 'geo-map-marker geo-map-marker--selected'
                : 'geo-map-marker'
            }
            onClick={() => onSelect(asset.id)}
          >
            {asset.assetNumber}
          </button>
        ))}
      </div>
    ),
  }
})

vi.mock('@/features/categories', () => ({
  useCategories: vi.fn(),
}))

interface MapQueryMockOptions {
  data?: MapAssetPoint[]
  isLoading?: boolean
  isError?: boolean
  refetch?: () => void
}

let mapQueryOptions: MapQueryMockOptions = {}

function mockCategories() {
  vi.mocked(useCategories).mockImplementation(
    () =>
      ({
        data: [
          {
            id: 'cat-1',
            name: i18n.language === 'ar' ? 'المضخات' : 'Pumps',
          },
          {
            id: 'cat-2',
            name: i18n.language === 'ar' ? 'الصمامات' : 'Valves',
          },
          {
            id: 'cat-3',
            name: i18n.language === 'ar' ? 'اللوحات' : 'Signs',
          },
        ],
      }) as unknown as ReturnType<typeof useCategories>,
  )
}

function LocationDisplay() {
  const location = useLocation()
  return <div data-testid="location">{location.search}</div>
}

function currentParams(): URLSearchParams {
  return new URLSearchParams(screen.getByTestId('location').textContent ?? '')
}

/** Day in the current Riyadh month, matching the shared DatePicker (DS-041). */
function currentMonthDay(day: number) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Riyadh',
  }).formatToParts(new Date())
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''

  return {
    iso: `${read('year')}-${read('month')}-${String(day).padStart(2, '0')}`,
    display: `${String(day).padStart(2, '0')}/${read('month')}/${read('year')}`,
  }
}

function ClearAssetParamButton() {
  const [searchParams, setSearchParams] = useSearchParams()

  return (
    <button
      type="button"
      onClick={() => {
        const next = new URLSearchParams(searchParams)
        next.delete('asset')
        setSearchParams(next, { replace: true })
      }}
    >
      Clear asset parameter
    </button>
  )
}

function renderPage(initialEntry = '/map', extra?: ReactNode) {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/map" element={<MapPage />} />
        </Routes>
        {extra}
        <LocationDisplay />
      </MemoryRouter>
    </I18nextProvider>,
  )
}

function setRole(role: 'system_admin' | 'viewer') {
  useSessionStore.setState({
    status: 'authenticated',
    user: {
      id: 'user-1',
      name: 'Test user',
      username: 'test.user',
      role,
      status: 'active',
    },
  })
}

describe('MapPage', () => {
  beforeAll(() => {
    Element.prototype.hasPointerCapture = vi.fn(() => false)
    Element.prototype.releasePointerCapture = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
  })

  beforeEach(async () => {
    await i18n.changeLanguage('en')
    mapQueryOptions = { data: TEST_ASSETS }
    vi.mocked(useMapAssets).mockImplementation(() => {
      const refetch = mapQueryOptions.refetch ?? vi.fn()
      return {
        data: mapQueryOptions.isLoading ? undefined : mapQueryOptions.data,
        isLoading: mapQueryOptions.isLoading ?? false,
        isError: mapQueryOptions.isError ?? false,
        refetch,
      } as unknown as ReturnType<typeof useMapAssets>
    })
    vi.mocked(useAssetDetail).mockImplementation(
      (assetId) =>
        ({
          data: assetId === 'asset-2' ? TEST_DETAIL : undefined,
          isLoading: false,
          isError: false,
          error: null,
        }) as unknown as ReturnType<typeof useAssetDetail>,
    )
    mockCategories()
    setRole('viewer')
  })

  afterEach(async () => {
    useSessionStore.setState({ user: null, status: 'loading' })
    await i18n.changeLanguage('en')
    vi.clearAllMocks()
  })

  it.each(['viewer', 'system_admin'] as const)(
    'renders the read-only map page inside the shell layout for a signed-in %s with no management controls',
    (role) => {
      setRole(role)
      renderPage()

      expect(
        screen.getByRole('heading', { level: 1, name: 'Asset map' }),
      ).toBeInTheDocument()
      expect(
        screen.getByText(
          'All non-deleted assets distinguished by color and glyph by status. Select a marker to view details.',
        ),
      ).toBeInTheDocument()
      expect(
        screen.getByText('Shared by System Admin and Viewer'),
      ).toBeInTheDocument()
      expect(screen.getByRole('search')).toBeInTheDocument()
      expect(screen.getByTestId('map-canvas')).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { name: 'Status legend' }),
      ).toBeVisible()
      expect(screen.getByText('3 assets on the map')).toBeInTheDocument()
      expect(screen.getByText('Select an asset on the map')).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: /create|add|edit|delete/i }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: /create|add|edit|delete/i }),
      ).not.toBeInTheDocument()
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    },
  )

  it('initializes shared filters and the selected asset from URL parameters, forwards every normalized filter, and renders no pagination controls', () => {
    renderPage(
      '/map?search=Pump&categoryId=cat-2&status=needs_maintenance&from=2026-01-01&to=2026-01-31&asset=asset-2',
    )

    expect(useMapAssets).toHaveBeenLastCalledWith(
      {
        search: 'Pump',
        categoryId: 'cat-2',
        status: 'needs_maintenance',
        from: '2026-01-01',
        to: '2026-01-31',
      },
      { enabled: true },
    )
    expect(
      screen.getByLabelText('Search by asset name or number...'),
    ).toHaveValue('Pump')
    expect(
      screen.getByRole('button', { name: 'AST-002 — Pump two' }),
    ).toHaveClass('geo-map-marker--selected')
    expect(useAssetDetail).toHaveBeenLastCalledWith('asset-2')

    const panel = screen.getByRole('complementary', { name: 'Asset details' })
    expect(within(panel).getByText('AST-002')).toBeInTheDocument()
    expect(within(panel).getByText('Pump two')).toBeInTheDocument()
    expect(within(panel).getByText('Valves')).toBeInTheDocument()
    expect(
      within(panel).getByRole('heading', { name: 'Asset details' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /previous|next|page/i }),
    ).not.toBeInTheDocument()
  })

  it('keeps the selected asset from the URL when the filtered feed excludes it without adding it to the map', () => {
    mapQueryOptions = { data: [TEST_ASSETS[0]!, TEST_ASSETS[2]!] }
    renderPage('/map?search=Pump&asset=asset-2')

    expect(useAssetDetail).toHaveBeenLastCalledWith('asset-2')
    const panel = screen.getByRole('complementary', { name: 'Asset details' })
    expect(within(panel).getByText('AST-002')).toBeInTheDocument()
    expect(within(panel).getByText('Pump two')).toBeInTheDocument()
    expect(within(panel).getByText('Valves')).toBeInTheDocument()

    expect(
      screen.queryByRole('button', { name: 'AST-002 — Pump two' }),
    ).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /AST-00/ })).toHaveLength(2)
    expect(document.querySelectorAll('.geo-map-marker--selected')).toHaveLength(
      0,
    )
    expect(
      document.querySelector('p.sr-only[role="status"]')?.textContent,
    ).toBe('')
  })

  it('clears the selected asset when the asset parameter is removed from the URL', async () => {
    const user = userEvent.setup()
    renderPage('/map?asset=asset-2', <ClearAssetParamButton />)

    expect(useAssetDetail).toHaveBeenLastCalledWith('asset-2')
    expect(
      screen.getByRole('button', { name: 'AST-002 — Pump two' }),
    ).toHaveClass('geo-map-marker--selected')
    expect(
      screen.getByRole('complementary', { name: 'Asset details' }),
    ).toHaveTextContent('Pump two')

    await user.click(
      screen.getByRole('button', { name: 'Clear asset parameter' }),
    )

    await waitFor(() => {
      expect(currentParams().get('asset')).toBeNull()
    })
    expect(useAssetDetail).toHaveBeenLastCalledWith(null)
    expect(screen.getByText('Select an asset on the map')).toBeInTheDocument()
    expect(document.querySelectorAll('.geo-map-marker--selected')).toHaveLength(
      0,
    )
  })

  it('writes filter changes to the URL and requests the map feed with the complete filter state', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(await screen.findByRole('option', { name: 'Good' }))

    await waitFor(() => {
      expect(currentParams().get('status')).toBe('good')
    })
    expect(useMapAssets).toHaveBeenLastCalledWith(
      {
        search: '',
        categoryId: '',
        status: 'good',
        from: '',
        to: '',
      },
      { enabled: true },
    )

    await user.click(screen.getByRole('combobox', { name: 'Category' }))
    await user.click(await screen.findByRole('option', { name: 'Pumps' }))
    await waitFor(() => {
      expect(currentParams().get('categoryId')).toBe('cat-1')
    })

    const fromDate = currentMonthDay(1)
    const toDate = currentMonthDay(28)

    await user.click(screen.getByLabelText('Registration from'))
    await user.click(
      within(screen.getByRole('dialog', { name: 'Choose a date' })).getByRole(
        'button',
        { name: fromDate.display },
      ),
    )
    await waitFor(() => {
      expect(currentParams().get('from')).toBe(fromDate.iso)
    })

    await user.click(screen.getByLabelText('Registration to'))
    await user.click(
      within(screen.getByRole('dialog', { name: 'Choose a date' })).getByRole(
        'button',
        { name: toDate.display },
      ),
    )
    await waitFor(() => {
      expect(currentParams().get('to')).toBe(toDate.iso)
    })

    await user.type(
      screen.getByLabelText('Search by asset name or number...'),
      'Pump two',
    )
    await waitFor(
      () => {
        expect(currentParams().get('search')).toBe('Pump two')
      },
      { timeout: 2000 },
    )
    expect(useMapAssets).toHaveBeenLastCalledWith(
      {
        search: 'Pump two',
        categoryId: 'cat-1',
        status: 'good',
        from: fromDate.iso,
        to: toDate.iso,
      },
      { enabled: true },
    )
  })

  it('blocks the map request while the registration date range is invalid', async () => {
    renderPage('/map?from=2026-02-01&to=2026-01-01')

    expect(
      await screen.findByText(
        'Registration from must be on or before registration to.',
      ),
    ).toBeInTheDocument()
    expect(useMapAssets).toHaveBeenLastCalledWith(
      {
        search: '',
        categoryId: '',
        status: '',
        from: '2026-02-01',
        to: '2026-01-01',
      },
      { enabled: false },
    )
  })

  it('clears all shared filters while preserving the selected asset parameter', async () => {
    const user = userEvent.setup()
    renderPage(
      '/map?search=Pump&categoryId=cat-1&status=needs_maintenance&from=2026-01-01&to=2026-01-31&asset=asset-2',
    )

    const filterBar = screen.getByRole('search')
    await user.click(
      within(filterBar).getByRole('button', { name: 'Clear filters' }),
    )

    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe('?asset=asset-2')
    })
    expect(useMapAssets).toHaveBeenLastCalledWith(
      {
        search: '',
        categoryId: '',
        status: '',
        from: '',
        to: '',
      },
      { enabled: true },
    )
  })

  it('shows the empty state with a clear-filters action and requests all assets again when cleared', async () => {
    const user = userEvent.setup()
    vi.mocked(useMapAssets).mockImplementation((filters = {}) => {
      const list = filters.status === 'out_of_service' ? [] : TEST_ASSETS
      return {
        data: list,
        isLoading: false,
        isError: false,
        refetch: vi.fn(),
      } as unknown as ReturnType<typeof useMapAssets>
    })
    renderPage('/map?status=out_of_service')

    const emptyState = await screen.findByText('No matching assets on the map')
    const overlay = emptyState.closest('[role="status"]') as HTMLElement
    expect(
      within(overlay).getByText(
        'Adjust your search or filters to show assets.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByTestId('map-canvas')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Status legend' })).toBeVisible()

    await user.click(
      within(overlay).getByRole('button', { name: 'Clear filters' }),
    )

    await waitFor(() => {
      expect(currentParams().get('status')).toBeNull()
    })
    expect(screen.getAllByTestId('map-canvas')).toHaveLength(1)
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /AST-00/ })).toHaveLength(3)
    })
    expect(screen.getByText('3 assets on the map')).toBeInTheDocument()
  })

  it('selects a marker, highlights it, opens details, and clears selection and highlight on close', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'AST-002 — Pump two' }))

    expect(currentParams().get('asset')).toBe('asset-2')
    expect(
      screen.getByRole('button', { name: 'AST-002 — Pump two' }),
    ).toHaveClass('geo-map-marker--selected')
    expect(
      screen.getByRole('button', { name: 'AST-001 — Pump one' }),
    ).not.toHaveClass('geo-map-marker--selected')

    const panel = screen.getByRole('complementary', { name: 'Asset details' })
    expect(within(panel).getByText('AST-002')).toBeInTheDocument()
    expect(within(panel).getByText('Pump two')).toBeInTheDocument()
    expect(within(panel).getByText('Valves')).toBeInTheDocument()
    expect(within(panel).getByText('Needs maintenance')).toBeInTheDocument()
    expect(within(panel).getByText('15/01/2026')).toBeInTheDocument()
    expect(
      within(panel).getByRole('img', { name: 'Photo of AST-002 — Pump two' }),
    ).toHaveAttribute('src', expect.stringContaining('/assets/asset-2/photo'))
    expect(
      within(panel).getByText('Check the valve before inspection.'),
    ).toBeInTheDocument()
    expect(
      within(panel).queryByRole('button', { name: /create|add|edit|delete/i }),
    ).not.toBeInTheDocument()

    await user.click(within(panel).getByRole('button', { name: 'Close' }))

    expect(currentParams().get('asset')).toBeNull()
    expect(
      screen.getByRole('button', { name: 'AST-002 — Pump two' }),
    ).not.toHaveClass('geo-map-marker--selected')
    expect(screen.getByText('Select an asset on the map')).toBeInTheDocument()
    expect(useAssetDetail).toHaveBeenLastCalledWith(null)
  })

  it('shows a loading indicator over the map while the feed is pending and keeps the legend visible', () => {
    mapQueryOptions = { isLoading: true }
    renderPage()

    expect(screen.getByText('Loading assets')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Status legend' })).toBeVisible()
    expect(screen.getByTestId('map-canvas')).toBeInTheDocument()
  })

  it('shows a localized retryable error alert and preserves the applied filters when retrying', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mapQueryOptions = { isError: true, data: [], refetch }
    renderPage('/map?search=Pump&categoryId=cat-2&status=needs_maintenance')

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Assets could not be loaded')
    expect(alert).toHaveTextContent(
      'Check your connection and try again. Applied filters are kept.',
    )

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(refetch).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('location').textContent).toBe(
      '?search=Pump&categoryId=cat-2&status=needs_maintenance',
    )
    expect(useMapAssets).toHaveBeenLastCalledWith(
      {
        search: 'Pump',
        categoryId: 'cat-2',
        status: 'needs_maintenance',
        from: '',
        to: '',
      },
      { enabled: true },
    )
  })

  it('renders Arabic labels and the localized category in RTL while keeping the map canvas unmirrored', async () => {
    renderPage('/map?asset=asset-2')
    expect(screen.getByText('Valves')).toBeInTheDocument()

    await act(async () => {
      await i18n.changeLanguage('ar')
    })

    expect(document.documentElement.dir).toBe('rtl')
    expect(
      screen.getByRole('heading', { level: 1, name: 'خريطة الأصول' }),
    ).toBeInTheDocument()
    expect(screen.getByText('الصمامات')).toBeInTheDocument()
    expect(screen.getByText('15/01/2026')).toBeInTheDocument()
    expect(screen.getByTestId('map-canvas')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'مفتاح الحالات' })).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'AST-002 — Pump two' }),
    ).toHaveClass('geo-map-marker--selected')
  })
})
