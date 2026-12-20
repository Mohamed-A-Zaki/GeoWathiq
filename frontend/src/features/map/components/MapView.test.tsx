import { fireEvent, render, screen } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AssetMapPoint } from '@/features/assets'
import { i18n } from '@/shared/i18n'
import { MapView } from './MapView'

const canvasMock = vi.hoisted(() => ({
  props: null as {
    assets: readonly AssetMapPoint[]
    onSelect: (assetId: string) => void
    selectedAssetId?: string | null
  } | null,
  throwConfigError: false,
}))

vi.mock('./MapCanvas', async () => {
  const { MapLegend } = await import('./MapLegend')
  return {
    MapCanvas: (props: {
      assets: readonly AssetMapPoint[]
      onSelect: (assetId: string) => void
      selectedAssetId?: string | null
    }) => {
      if (canvasMock.throwConfigError) {
        throw new Error(
          'Map configuration error: VITE_TILE_URL is required. Set VITE_TILE_URL before loading the map.',
        )
      }

      canvasMock.props = props

      return (
        <div data-testid="map-canvas">
          <MapLegend />
          {props.assets.map((asset) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => props.onSelect(asset.id)}
              className={
                props.selectedAssetId === asset.id ? 'selected' : undefined
              }
            >
              {asset.assetNumber} — {asset.name}
            </button>
          ))}
        </div>
      )
    },
  }
})

const ASSETS: AssetMapPoint[] = [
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
]

function renderView(overrides: Partial<Parameters<typeof MapView>[0]> = {}) {
  const props: Parameters<typeof MapView>[0] = {
    assets: ASSETS,
    selectedAssetId: null,
    onSelect: vi.fn(),
    isLoading: false,
    isError: false,
    onRetry: vi.fn(),
    hasActiveFilters: false,
    onClearFilters: vi.fn(),
    ...overrides,
  }

  return {
    props,
    ...render(
      <I18nextProvider i18n={i18n}>
        <MapView {...props} />
      </I18nextProvider>,
    ),
  }
}

describe('MapView', () => {
  beforeEach(async () => {
    canvasMock.props = null
    canvasMock.throwConfigError = false
    await i18n.changeLanguage('en')
  })

  afterEach(async () => {
    await i18n.changeLanguage('en')
    vi.restoreAllMocks()
  })

  it('renders the map card with the legend, count badge, plotted assets, and the selected marker highlight', () => {
    const { props } = renderView({ selectedAssetId: 'asset-2' })

    expect(screen.getByRole('heading', { name: 'Status legend' })).toBeVisible()
    expect(screen.getByText('2 assets on the map')).toBeInTheDocument()
    expect(screen.getByTestId('map-canvas')).toBeInTheDocument()
    expect(canvasMock.props?.selectedAssetId).toBe('asset-2')

    const selected = screen.getByRole('button', { name: 'AST-002 — Pump two' })
    expect(selected).toHaveClass('selected')
    expect(
      screen.getByRole('button', { name: 'AST-001 — Pump one' }),
    ).not.toHaveClass('selected')

    fireEvent.click(selected)
    expect(props.onSelect).toHaveBeenCalledWith('asset-2')
  })

  it('shows a loading indicator over the map while keeping the legend visible', () => {
    renderView({ isLoading: true, assets: [] })

    expect(screen.getByRole('status')).toHaveTextContent('Loading assets')
    expect(screen.getByRole('heading', { name: 'Status legend' })).toBeVisible()
    expect(screen.queryByText(/assets on the map/)).not.toBeInTheDocument()
  })

  it('shows the localized empty state with a clear-filters action while the map and legend stay usable', () => {
    const { props } = renderView({
      assets: [],
      hasActiveFilters: true,
    })

    expect(
      screen.getByText('No matching assets on the map'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Adjust your search or filters to show assets.'),
    ).toBeInTheDocument()
    expect(screen.getByTestId('map-canvas')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Status legend' })).toBeVisible()
    expect(screen.getByText('0 assets on the map')).toBeInTheDocument()

    const clearButton = screen.getByRole('button', { name: 'Clear filters' })
    expect(clearButton).toHaveAttribute('data-has-active-filters', 'true')
    fireEvent.click(clearButton)
    expect(props.onClearFilters).toHaveBeenCalledTimes(1)
  })

  it('shows a localized retryable error alert and keeps the map mounted', () => {
    const { props } = renderView({ isError: true })

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Assets could not be loaded')
    expect(alert).toHaveTextContent(
      'Check your connection and try again. Applied filters are kept.',
    )
    expect(screen.getByTestId('map-canvas')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(props.onRetry).toHaveBeenCalledTimes(1)
  })

  it('shows a localized alert instead of crashing when the map tile configuration is missing', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    canvasMock.throwConfigError = true

    renderView()

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('The map is not configured.')
    expect(alert).not.toHaveTextContent('VITE_TILE_URL')
    expect(screen.queryByTestId('map-canvas')).not.toBeInTheDocument()

    consoleError.mockRestore()
  })
})
