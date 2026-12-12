import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { forwardRef, type ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  useAsset,
  useMapAssets,
  type Asset,
  type AssetMapPoint,
} from '@/features/assets'
import { resolveAssetPhotoUrl } from '@/features/assets/lib/photo-url'
import { useCategories } from '@/features/categories'
import { i18n } from '@/shared/i18n'
import { formatDate } from '@/shared/i18n/formatters'
import { useSessionStore } from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import { MapPage } from './MapPage'

const TEST_ASSETS: AssetMapPoint[] = [
  {
    id: 'asset-1',
    assetNumber: 'AST-001',
    name: 'Pump one',
    status: 'good',
    lat: 24.71,
    lng: 46.67,
  },
  {
    id: 'asset-2',
    assetNumber: 'AST-002',
    name: 'Pump two',
    status: 'needs_maintenance',
    lat: 24.72,
    lng: 46.68,
  },
  {
    id: 'asset-3',
    assetNumber: 'AST-003',
    name: 'Pump three',
    status: 'out_of_service',
    lat: 24.73,
    lng: 46.69,
  },
]

const TEST_ASSET_DETAIL: Asset = {
  id: 'asset-2',
  assetNumber: 'AST-002',
  name: 'Pump two',
  categoryId: 'cat-1',
  status: 'needs_maintenance',
  location: { lat: 24.72, lng: 46.68 },
  photoPath: 'asset-2.jpg',
  photoUrl: '/assets/asset-2/photo',
  notes: 'Check the valve before inspection.',
  createdByUserId: 'user-1',
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-16T10:00:00.000Z',
}

vi.mock('@/features/assets', () => ({
  useMapAssets: vi.fn(),
  useAsset: vi.fn(),
}))

vi.mock('@/features/categories', () => ({
  useCategories: vi.fn(),
}))

vi.mock('react-leaflet-cluster', () => ({
  default: ({ children }: { children: ReactNode }) => (
    <div data-testid="marker-cluster-group">{children}</div>
  ),
}))

interface MarkerMockProps {
  position: [number, number]
  icon?: { options?: { className?: string } }
  title?: string
  alt?: string
  keyboard?: boolean
  eventHandlers?: { click?: () => void }
}

vi.mock('react-leaflet', () => ({
  MapContainer: ({
    children,
    className,
    center,
    zoom,
    zoomControl,
    attributionControl,
  }: {
    children?: ReactNode
    className?: string
    center?: [number, number]
    zoom?: number
    zoomControl?: boolean
    attributionControl?: boolean
  }) => (
    <div
      data-testid="map"
      data-center={JSON.stringify(center)}
      data-zoom={zoom}
      data-zoom-control={String(zoomControl)}
      data-attribution-control={String(attributionControl)}
      className={className}
    >
      {children}
    </div>
  ),
  TileLayer: ({
    url,
    attribution,
    eventHandlers,
  }: {
    url: string
    attribution: string
    eventHandlers?: {
      load?: () => void
      tileerror?: () => void
    }
  }) => (
    <div data-testid="tile-layer" data-url={url} data-attribution={attribution}>
      <button type="button" onClick={() => eventHandlers?.load?.()}>
        load tiles
      </button>
      <button type="button" onClick={() => eventHandlers?.tileerror?.()}>
        fail tiles
      </button>
    </div>
  ),
  Marker: forwardRef<HTMLButtonElement, MarkerMockProps>(function MarkerMock(
    { position, icon, title, alt, keyboard, eventHandlers },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type="button"
        data-testid="asset-marker"
        data-position={JSON.stringify(position)}
        data-icon-class={icon?.options?.className}
        data-title={title}
        data-alt={alt}
        data-keyboard={String(keyboard)}
        onClick={() => eventHandlers?.click?.()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            eventHandlers?.click?.()
          }
        }}
      >
        {title}
      </button>
    )
  }),
  ZoomControl: ({ position }: { position: string }) => (
    <div data-testid="zoom-control" data-position={position} />
  ),
  AttributionControl: ({ position }: { position: string }) => (
    <div data-testid="attribution-control" data-position={position} />
  ),
  useMap: () => ({
    getContainer: () =>
      document.querySelector('[data-testid="map"]') as HTMLElement,
  }),
}))

function mockMapAssets({
  data = TEST_ASSETS,
  isLoading = false,
  isError = false,
  refetch = vi.fn(),
}: {
  data?: AssetMapPoint[]
  isLoading?: boolean
  isError?: boolean
  refetch?: () => void
} = {}) {
  vi.mocked(useMapAssets).mockReturnValue({
    data,
    isLoading,
    isError,
    refetch,
  } as unknown as ReturnType<typeof useMapAssets>)
  return refetch
}

const ASSET_CATEGORY_NAMES: Record<string, string> = {
  'asset-1': 'Pumps',
  'asset-2': 'Valves',
  'asset-3': 'Signs',
}

/**
 * Emulates the server-side search/filter for the map feed (TASK-023) so the
 * page tests prove that a filter change produces the matching marker set.
 */
function mockMapAssetsFiltered() {
  vi.mocked(useMapAssets).mockImplementation((params = {}) => {
    const search = params.search?.trim().toLowerCase() ?? ''
    const items = TEST_ASSETS.filter((asset) => {
      const categoryName = ASSET_CATEGORY_NAMES[asset.id] ?? ''
      const matchesSearch =
        !search ||
        asset.assetNumber.toLowerCase().includes(search) ||
        asset.name.toLowerCase().includes(search) ||
        categoryName.toLowerCase().includes(search)
      const matchesCategory =
        !params.categoryId ||
        (params.categoryId === 'cat-1' && asset.id === 'asset-1') ||
        (params.categoryId === 'cat-2' && asset.id === 'asset-2')
      const matchesStatus = !params.status || asset.status === params.status

      return matchesSearch && matchesCategory && matchesStatus
    })

    return {
      data: items,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMapAssets>
  })
}

function mockAssetDetails({
  data = TEST_ASSET_DETAIL,
  isLoading = false,
  isError = false,
  error = null,
}: {
  data?: Asset
  isLoading?: boolean
  isError?: boolean
  error?: unknown
} = {}) {
  vi.mocked(useAsset).mockReturnValue({
    data,
    isLoading,
    isError,
    error,
  } as unknown as ReturnType<typeof useAsset>)
}

function mockCategories() {
  vi.mocked(useCategories).mockReturnValue({
    data: [
      { id: 'cat-1', name: 'Pumps', description: null },
      { id: 'cat-2', name: 'Valves', description: null },
    ],
  } as unknown as ReturnType<typeof useCategories>)
}

function renderPage() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MapPage />
    </I18nextProvider>,
  )
}

function setRole(role: 'system_admin' | 'viewer') {
  useSessionStore.setState({
    status: 'authenticated',
    user: {
      id: 'user-1',
      name: 'Test user',
      email: 'user@example.com',
      role,
      mustChangePassword: false,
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
    useSessionStore.setState({ user: null, status: 'loading' })
    mockMapAssets()
    mockAssetDetails()
    mockCategories()
  })

  it('renders a Riyadh-centered Leaflet map with the OSM tile layer and attribution', () => {
    renderPage()

    const map = screen.getByTestId('map')
    const tiles = screen.getByTestId('tile-layer')

    expect(JSON.parse(map.getAttribute('data-center') ?? '')).toEqual([
      24.7136, 46.6753,
    ])
    expect(map).toHaveAttribute('data-zoom', '11')
    expect(tiles).toHaveAttribute(
      'data-url',
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    )
    expect(tiles.getAttribute('data-attribution')).toContain('OpenStreetMap')
    expect(screen.getByTestId('attribution-control')).toBeInTheDocument()
  })

  it('renders one clustered marker per asset at its coordinates with its status glyph', () => {
    renderPage()

    expect(screen.getByTestId('marker-cluster-group')).toBeInTheDocument()

    const markers = screen.getAllByTestId('asset-marker')
    expect(markers).toHaveLength(3)
    expect(markers[0].getAttribute('data-position')).toBe('[24.71,46.67]')
    expect(markers[0].getAttribute('data-icon-class')).toContain(
      'geo-map-marker--good',
    )
    expect(markers[1].getAttribute('data-icon-class')).toContain(
      'geo-map-marker--maintenance',
    )
    expect(markers[2].getAttribute('data-icon-class')).toContain(
      'geo-map-marker--out',
    )
    expect(markers[0]).toHaveAttribute('data-keyboard', 'true')
    expect(markers[0]).toHaveAttribute('data-title', 'AST-001 — Pump one')
  })

  it('filters the markers by status and keeps the count and full legend', async () => {
    const user = userEvent.setup()
    mockMapAssetsFiltered()
    renderPage()

    expect(screen.getAllByTestId('asset-marker')).toHaveLength(3)
    expect(screen.getByText('Assets shown: 3')).toBeInTheDocument()

    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(await screen.findByRole('option', { name: 'Good' }))

    await waitFor(() => {
      expect(useMapAssets).toHaveBeenLastCalledWith({ status: 'good' })
    })

    const markers = screen.getAllByTestId('asset-marker')
    expect(markers).toHaveLength(1)
    expect(markers[0]).toHaveAttribute('data-title', 'AST-001 — Pump one')
    expect(screen.getByText('Assets shown: 1')).toBeInTheDocument()

    const legend = screen
      .getByRole('heading', { name: 'Status legend' })
      .closest('section')
    expect(legend?.querySelectorAll('li')).toHaveLength(3)
  })

  it('filters the markers by category', async () => {
    const user = userEvent.setup()
    mockMapAssetsFiltered()
    renderPage()

    await user.click(screen.getByRole('combobox', { name: 'Category' }))
    await user.click(await screen.findByRole('option', { name: 'Pumps' }))

    await waitFor(() => {
      expect(useMapAssets).toHaveBeenLastCalledWith({ categoryId: 'cat-1' })
    })

    const markers = screen.getAllByTestId('asset-marker')
    expect(markers).toHaveLength(1)
    expect(markers[0]).toHaveAttribute('data-title', 'AST-001 — Pump one')
    expect(screen.getByText('Assets shown: 1')).toBeInTheDocument()
  })

  it.each([
    ['AST-003', 'AST-003 — Pump three'],
    ['Pump two', 'AST-002 — Pump two'],
    ['Valves', 'AST-002 — Pump two'],
  ])('filters the markers with the search term %s', async (term, title) => {
    const user = userEvent.setup()
    mockMapAssetsFiltered()
    renderPage()

    await user.type(screen.getByLabelText('Search assets'), term)

    await waitFor(() => {
      expect(useMapAssets).toHaveBeenLastCalledWith({ search: term })
    })

    const markers = screen.getAllByTestId('asset-marker')
    expect(markers).toHaveLength(1)
    expect(markers[0]).toHaveAttribute('data-title', title)
    expect(screen.getByText('Assets shown: 1')).toBeInTheDocument()
  })

  it('shows a filtered empty message and returns all assets when cleared', async () => {
    const user = userEvent.setup()
    mockMapAssetsFiltered()
    renderPage()

    await user.type(screen.getByLabelText('Search assets'), 'no-such-asset')

    expect(
      await screen.findByText('No assets match these filters.'),
    ).toBeInTheDocument()
    expect(screen.getByTestId('map')).toBeInTheDocument()
    expect(screen.getByTestId('tile-layer')).toBeInTheDocument()
    expect(screen.queryAllByTestId('asset-marker')).toHaveLength(0)
    expect(screen.getByText('Assets shown: 0')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    await waitFor(() => {
      expect(useMapAssets).toHaveBeenLastCalledWith({})
    })
    expect(screen.getAllByTestId('asset-marker')).toHaveLength(3)
    expect(screen.getByText('Assets shown: 3')).toBeInTheDocument()
    expect(
      screen.queryByText('No assets match these filters.'),
    ).not.toBeInTheDocument()
  })

  it('restores every marker after clear-all', async () => {
    const user = userEvent.setup()
    mockMapAssetsFiltered()
    renderPage()

    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(
      await screen.findByRole('option', { name: 'Out of service' }),
    )

    await waitFor(() => {
      expect(screen.getAllByTestId('asset-marker')).toHaveLength(1)
    })

    await user.click(screen.getByRole('button', { name: 'Clear all' }))

    await waitFor(() => {
      expect(useMapAssets).toHaveBeenLastCalledWith({})
    })
    expect(screen.getAllByTestId('asset-marker')).toHaveLength(3)
    expect(screen.getByText('Assets shown: 3')).toBeInTheDocument()
  })

  it('selects a marker on click and announces its number and name', () => {
    renderPage()

    fireEvent.click(screen.getAllByTestId('asset-marker')[1])

    const selected = screen.getAllByTestId('asset-marker')[1]
    expect(selected.getAttribute('data-icon-class')).toContain(
      'geo-map-marker--selected',
    )
    expect(screen.getByText('AST-002 — Pump two selected.')).toBeInTheDocument()
  })

  it('selects a marker from the keyboard', () => {
    renderPage()

    fireEvent.keyDown(screen.getAllByTestId('asset-marker')[0], {
      key: 'Enter',
    })

    expect(screen.getByText('AST-001 — Pump one selected.')).toBeInTheDocument()
    expect(
      screen.getAllByTestId('asset-marker')[0].getAttribute('data-icon-class'),
    ).toContain('geo-map-marker--selected')
  })

  it('opens the read-only details panel when a marker is selected', () => {
    renderPage()

    fireEvent.click(screen.getAllByTestId('asset-marker')[1])

    const dialog = screen.getByRole('dialog')
    expect(
      within(dialog).getByRole('heading', { name: 'Asset details' }),
    ).toBeInTheDocument()
    expect(within(dialog).getByText('AST-002')).toBeInTheDocument()
    expect(within(dialog).getByText('Pump two')).toBeInTheDocument()
    expect(within(dialog).getByText('Pumps')).toBeInTheDocument()
    expect(within(dialog).getByText('Needs maintenance')).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        formatDate(TEST_ASSET_DETAIL.createdAt, undefined, 'en'),
      ),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('img', {
        name: 'Photo of AST-002 — Pump two',
      }),
    ).toHaveAttribute(
      'src',
      resolveAssetPhotoUrl(
        TEST_ASSET_DETAIL.photoUrl,
        TEST_ASSET_DETAIL.updatedAt,
      ),
    )
    expect(
      within(dialog).queryByRole('button', { name: /edit|delete/i }),
    ).not.toBeInTheDocument()
  })

  it('keeps the details panel open across re-renders', () => {
    const { rerender } = renderPage()

    fireEvent.click(screen.getAllByTestId('asset-marker')[1])
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    rerender(
      <I18nextProvider i18n={i18n}>
        <MapPage />
      </I18nextProvider>,
    )

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('AST-002')).toBeInTheDocument()
  })

  it('clears the selection when the details panel closes and keeps the map interactive', () => {
    renderPage()

    fireEvent.click(screen.getAllByTestId('asset-marker')[1])
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      screen.getAllByTestId('asset-marker')[1].getAttribute('data-icon-class'),
    ).not.toContain('geo-map-marker--selected')
    expect(screen.getByTestId('map')).toBeInTheDocument()

    fireEvent.click(screen.getAllByTestId('asset-marker')[0])
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('shows a not-found message for a deleted asset and closes', () => {
    mockAssetDetails({
      data: undefined,
      isError: true,
      error: new ApiError('ASSET_NOT_FOUND', 'Asset not found', undefined, 404),
    })
    renderPage()

    fireEvent.click(screen.getAllByTestId('asset-marker')[1])

    expect(screen.getByText('Asset not found')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('map')).toBeInTheDocument()
  })

  it.each(['viewer', 'system_admin'] as const)(
    'shows the same read-only details to a signed-in %s',
    (role) => {
      setRole(role)
      renderPage()

      fireEvent.click(screen.getAllByTestId('asset-marker')[1])

      const dialog = screen.getByRole('dialog')
      expect(within(dialog).getByText('AST-002')).toBeInTheDocument()
      expect(within(dialog).getByText('Pump two')).toBeInTheDocument()
      expect(
        within(dialog).queryByRole('button', { name: /edit|delete/i }),
      ).not.toBeInTheDocument()
    },
  )

  it('shows a clear empty message while keeping the map usable', () => {
    mockMapAssets({ data: [] })
    renderPage()

    expect(
      screen.getByText('No assets to show on the map.'),
    ).toBeInTheDocument()
    expect(screen.getByTestId('map')).toBeInTheDocument()
    expect(screen.getByTestId('tile-layer')).toBeInTheDocument()
    expect(screen.queryByTestId('marker-cluster-group')).not.toBeInTheDocument()
  })

  it('shows a loading message while the asset feed loads', () => {
    mockMapAssets({ data: undefined, isLoading: true })
    renderPage()

    expect(screen.getByText('Loading assets')).toBeInTheDocument()
    expect(screen.getByTestId('map')).toBeInTheDocument()
  })

  it('shows the feed error and retries when asked', () => {
    const refetch = mockMapAssets({ data: undefined, isError: true })
    renderPage()

    expect(screen.getByText('Assets could not be loaded.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('lists all three statuses in the legend with text and an icon', () => {
    renderPage()

    expect(
      screen.getByRole('heading', { name: 'Status legend' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Good')).toBeInTheDocument()
    expect(screen.getByText('Needs maintenance')).toBeInTheDocument()
    expect(screen.getByText('Out of service')).toBeInTheDocument()

    const legend = screen
      .getByRole('heading', { name: 'Status legend' })
      .closest('section')
    expect(legend?.querySelectorAll('li')).toHaveLength(3)
    expect(legend?.querySelectorAll('li svg')).toHaveLength(3)
  })

  it('makes the map container keyboard-focusable and describes it with the legend', () => {
    renderPage()

    const map = screen.getByTestId('map')

    expect(map).toHaveAttribute('role', 'application')
    expect(map).toHaveAttribute('aria-label', 'Asset map')
    expect(map).toHaveAttribute('tabindex', '0')
    expect(map).toHaveAttribute('dir', 'ltr')

    const describedBy = map.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    expect(document.getElementById(describedBy as string)).toBeInTheDocument()
  })

  it('mirrors the Leaflet controls to logical positions in Arabic without mirroring the map', async () => {
    await i18n.changeLanguage('ar')
    renderPage()

    expect(screen.getByRole('heading', { name: 'الخريطة' })).toBeInTheDocument()
    expect(screen.getByTestId('zoom-control')).toHaveAttribute(
      'data-position',
      'topright',
    )
    expect(screen.getByTestId('attribution-control')).toHaveAttribute(
      'data-position',
      'bottomleft',
    )
    expect(screen.getByTestId('map')).toHaveAttribute('dir', 'ltr')
    expect(screen.getByText('بحالة جيدة')).toBeInTheDocument()
    expect(screen.getByText('يحتاج صيانة')).toBeInTheDocument()
    expect(screen.getByText('خارج الخدمة')).toBeInTheDocument()
    expect(screen.getByLabelText('البحث في الأصول')).toHaveClass('ps-9')
    expect(screen.getByText('الأصول المعروضة: 3')).toBeInTheDocument()
  })

  it('shows a tile loading state that clears when the tiles load', () => {
    renderPage()

    expect(screen.getByText('Loading map tiles')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'load tiles' }))

    expect(screen.queryByText('Loading map tiles')).not.toBeInTheDocument()
  })

  it('shows a tile error state when a tile fails to load', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'fail tiles' }))

    expect(
      screen.getByText(/Some map tiles could not be loaded/),
    ).toBeInTheDocument()
    expect(screen.queryByText('Loading map tiles')).not.toBeInTheDocument()
  })

  it.each(['viewer', 'system_admin'] as const)(
    'renders read-only for a signed-in %s',
    (role) => {
      setRole(role)
      renderPage()

      expect(screen.getByRole('heading', { name: 'Map' })).toBeInTheDocument()
      expect(screen.getByTestId('map')).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: /add|edit|delete/i }),
      ).not.toBeInTheDocument()
    },
  )
})
