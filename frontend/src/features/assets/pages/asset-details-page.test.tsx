import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import { useSessionStore } from '@/shared/stores/session.store'
import { useAsset } from '../api/useAsset'
import { resolveAssetPhotoUrl } from '../lib/photo-url'
import type { Asset } from '../types'
import { AssetDetailsPage } from './asset-details-page'

vi.mock('../api/useAsset', () => ({
  useAsset: vi.fn(),
}))

vi.mock('@/features/categories', () => ({
  useCategories: () => ({
    data: [{ id: 'cat-light', name: 'Light poles' }],
  }),
}))

vi.mock('react-leaflet', () => ({
  MapContainer: ({
    children,
    center,
    zoom,
    className,
  }: {
    children?: ReactNode
    center?: [number, number]
    zoom?: number
    className?: string
  }) => (
    <div
      data-testid="asset-map"
      data-center={center ? JSON.stringify(center) : undefined}
      data-zoom={zoom === undefined ? undefined : String(zoom)}
      className={className}
    >
      {children}
    </div>
  ),
  TileLayer: () => null,
  Marker: ({
    position,
    draggable,
    icon,
  }: {
    position: [number, number]
    draggable?: boolean
    icon?: unknown
  }) => (
    <div
      data-testid="asset-map-marker"
      data-lat={String(position[0])}
      data-lng={String(position[1])}
      data-draggable={draggable ? 'true' : 'false'}
      data-has-icon={icon ? 'true' : 'false'}
    />
  ),
  useMap: () => ({
    getContainer: () => {
      const container = document.createElement('div')
      document.body.appendChild(container)
      return container
    },
  }),
}))

const ASSET: Asset = {
  id: 'asset/1',
  assetNumber: 'AST-000001',
  name: 'Street light 12',
  categoryId: 'cat-light',
  status: 'good',
  location: { lat: 24.7136, lng: 46.6753 },
  photoUrl: '/api/v1/photos/abc.png',
  notes: 'Near the main gate\nCheck the pole',
  createdByUserId: 'user-1',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T11:00:00.000Z',
}

function queryResult(
  overrides: Partial<ReturnType<typeof useAsset>> = {},
): ReturnType<typeof useAsset> {
  return {
    data: undefined,
    isPending: false,
    isLoading: false,
    isError: false,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
    ...overrides,
  } as unknown as ReturnType<typeof useAsset>
}

function errorResult(error: unknown, refetch = vi.fn()) {
  return queryResult({
    isError: true,
    isPending: false,
    error: error as NonNullable<ReturnType<typeof useAsset>['error']>,
    refetch,
  })
}

function LocationDisplay() {
  const location = useLocation()
  return (
    <div data-testid="location">
      {location.pathname}
      {location.search}
    </div>
  )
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

function renderAt(entry: string, role: 'system_admin' | 'viewer' = 'viewer') {
  setRole(role)

  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/assets" element={<div>Assets list</div>} />
          <Route path="/assets/:id" element={<AssetDetailsPage />} />
          <Route path="/map" element={<div>Map page</div>} />
          <Route path="/login" element={<LocationDisplay />} />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  )
}

const ASSET_ENTRY = `/assets/${encodeURIComponent(ASSET.id)}`

describe('AssetDetailsPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    await i18n.changeLanguage('en')
  })

  afterEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('shows a loading skeleton while the asset loads', () => {
    vi.mocked(useAsset).mockReturnValue(
      queryResult({ isPending: true, isLoading: true, isFetching: true }),
    )

    const { container } = renderAt(ASSET_ENTRY)

    expect(useAsset).toHaveBeenCalledWith(ASSET.id)
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Loading asset details')
    expect(status).toHaveAttribute('aria-busy', 'true')
    expect(
      container.querySelectorAll('.asset-details__skeleton'),
    ).not.toHaveLength(0)
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it.each(['viewer', 'system_admin'] as const)(
    'renders all fields, photo, status, location map, and links for a %s without any editing, search, filter, pagination, or cluster controls',
    (role) => {
      vi.mocked(useAsset).mockReturnValue(queryResult({ data: ASSET }))

      const { container } = renderAt(ASSET_ENTRY, role)

      expect(
        screen.getByRole('heading', {
          level: 1,
          name: 'AST-000001 — Street light 12',
        }),
      ).toBeInTheDocument()
      expect(screen.getByTestId('asset-number-readonly')).toHaveTextContent(
        'AST-000001',
      )
      expect(
        screen.getByTestId('registration-date-readonly'),
      ).toHaveTextContent('11/12/2026')
      expect(screen.getByText('Registered 11/12/2026')).toBeInTheDocument()
      expect(screen.getByTestId('asset-name-readonly')).toHaveTextContent(
        'Street light 12',
      )
      expect(screen.getByTestId('asset-category-readonly')).toHaveTextContent(
        'Light poles',
      )

      const badge = screen.getByTestId('asset-status')
      expect(badge).toHaveAttribute('data-status', 'good')
      expect(badge).toHaveTextContent('Good')
      expect(badge.querySelector('svg.lucide-circle-check')).not.toBeNull()

      const image = screen.getByRole('img', {
        name: 'Photo of AST-000001 — Street light 12',
      })
      expect(image).toHaveAttribute(
        'src',
        resolveAssetPhotoUrl(ASSET.photoUrl, ASSET.updatedAt),
      )
      expect(
        screen.getByText(/Near the main gate\s+Check the pole/),
      ).toBeInTheDocument()

      const map = screen.getByTestId('asset-map')
      expect(JSON.parse(map.getAttribute('data-center') ?? 'null')).toEqual([
        24.7136, 46.6753,
      ])
      expect(map).toHaveAttribute('data-zoom', '12')
      const marker = screen.getByTestId('asset-map-marker')
      expect(marker).toHaveAttribute('data-lat', '24.7136')
      expect(marker).toHaveAttribute('data-lng', '46.6753')
      expect(marker).toHaveAttribute('data-draggable', 'false')
      expect(marker).toHaveAttribute('data-has-icon', 'true')
      expect(screen.getByTestId('asset-latitude-readout')).toHaveTextContent(
        '24.71360',
      )
      expect(screen.getByTestId('asset-longitude-readout')).toHaveTextContent(
        '46.67530',
      )

      expect(
        screen.getByRole('link', { name: 'Back to assets' }),
      ).toHaveAttribute('href', '/assets')
      expect(screen.getByRole('link', { name: 'View on map' })).toHaveAttribute(
        'href',
        '/map?asset=asset%2F1',
      )

      expect(container.querySelector('form')).toBeNull()
      expect(container.querySelector('input, textarea, select')).toBeNull()
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      expect(container.querySelector('.geo-map-cluster')).toBeNull()
      expect(container.querySelector('[data-testid="map-cluster"]')).toBeNull()
      expect(
        screen.queryByRole('link', {
          name: /edit|save|cancel|delete|upload|remove|add asset/i,
        }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByLabelText('Search by asset name or number...'),
      ).not.toBeInTheDocument()
      expect(screen.queryByText('Add asset')).not.toBeInTheDocument()
    },
  )

  it('groups the read-only cards into balanced main and side columns', () => {
    vi.mocked(useAsset).mockReturnValue(queryResult({ data: ASSET }))

    const { container } = renderAt(ASSET_ENTRY)

    const columns = container.querySelectorAll('.asset-form__column')
    expect(columns).toHaveLength(2)

    const headingsOf = (column: Element) =>
      Array.from(column.querySelectorAll('.asset-form__section-title')).map(
        (heading) => heading.textContent?.trim(),
      )

    expect(headingsOf(columns[0])).toEqual([
      'Basic information',
      'Location on the map',
    ])
    expect(headingsOf(columns[1])).toEqual(['Status', 'Photo and notes'])
  })

  it('shows clear no-photo and no-notes states for an asset without media', () => {
    vi.mocked(useAsset).mockReturnValue(
      queryResult({ data: { ...ASSET, photoUrl: null, notes: null } }),
    )

    renderAt(ASSET_ENTRY)

    expect(screen.getByTestId('asset-photo-empty')).toHaveTextContent(
      'No photo',
    )
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByTestId('asset-notes-empty')).toHaveTextContent(
      'No notes',
    )
    expect(screen.getByText('Notes')).toBeInTheDocument()
  })

  it('falls back to the no-photo state when the photo fails to load', () => {
    vi.mocked(useAsset).mockReturnValue(queryResult({ data: ASSET }))

    renderAt(ASSET_ENTRY)

    fireEvent.error(
      screen.getByRole('img', {
        name: 'Photo of AST-000001 — Street light 12',
      }),
    )

    expect(screen.getByText('No photo')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('shows a localized not-found state with a back link for a missing or soft-deleted asset', () => {
    vi.mocked(useAsset).mockReturnValue(
      errorResult(
        new ApiError('ASSET_NOT_FOUND', 'Asset not found', undefined, 404),
      ),
    )

    renderAt(ASSET_ENTRY)

    expect(screen.getByText('Asset not found')).toBeInTheDocument()
    expect(
      screen.getByText('This asset does not exist or has been deleted.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to assets' }),
    ).toHaveAttribute('href', '/assets')
    expect(screen.queryByTestId('asset-map')).not.toBeInTheDocument()
    expect(screen.queryByText('Street light 12')).not.toBeInTheDocument()
  })

  it('shows a generic load error with a retry button', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn().mockResolvedValue(undefined)
    vi.mocked(useAsset).mockReturnValue(
      errorResult(
        new ApiError('INTERNAL_SERVER_ERROR', 'Server error', undefined, 500),
        refetch,
      ),
    )

    renderAt(ASSET_ENTRY)

    expect(screen.getByText('Could not load the asset')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('shows the localized not-authorized view for a forbidden load', () => {
    vi.mocked(useAsset).mockReturnValue(
      errorResult(new ApiError('FORBIDDEN', 'Forbidden', undefined, 403)),
    )

    renderAt(ASSET_ENTRY)

    expect(
      screen.getByRole('heading', { name: 'Not authorized' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/You do not have permission to access this page/),
    ).toBeInTheDocument()
  })

  it('redirects an unauthorized load to /login', async () => {
    vi.mocked(useAsset).mockReturnValue(
      errorResult(new ApiError('UNAUTHORIZED', 'Unauthorized', undefined, 401)),
    )

    renderAt(ASSET_ENTRY)

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/login')
    })
  })

  it('renders Arabic copy and keeps the Gregorian registration date for RTL', async () => {
    await i18n.changeLanguage('ar')
    vi.mocked(useAsset).mockReturnValue(
      queryResult({
        data: { ...ASSET, photoUrl: null, notes: null },
      }),
    )

    renderAt(ASSET_ENTRY)

    expect(screen.getByText('البيانات الأساسية')).toBeInTheDocument()
    expect(screen.getByText('تاريخ التسجيل: 11/12/2026')).toBeInTheDocument()
    expect(screen.getByTestId('registration-date-readonly')).toHaveTextContent(
      '11/12/2026',
    )
    expect(screen.getByText('لا توجد صورة')).toBeInTheDocument()
    expect(screen.getByText('لا توجد ملاحظات')).toBeInTheDocument()
    expect(screen.getByTestId('asset-status')).toHaveTextContent('بحالة جيدة')
    expect(
      screen.getByRole('link', { name: 'العودة إلى الأصول' }),
    ).toHaveAttribute('href', '/assets')
    expect(
      screen.getByRole('link', { name: 'عرض على الخريطة' }),
    ).toHaveAttribute('href', '/map?asset=asset%2F1')
  })
})
