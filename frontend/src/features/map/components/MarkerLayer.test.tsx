import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode, useEffect } from 'react'
import { I18nextProvider } from 'react-i18next'
import { MapContainer, useMap } from 'react-leaflet'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import type { AssetMapPoint } from '@/features/assets'
import { i18n } from '@/shared/i18n'
import { L } from '../lib/leaflet'
import { MarkerLayer } from './MarkerLayer'

const TEST_ASSETS: AssetMapPoint[] = [
  {
    id: 'asset-1',
    assetNumber: 'AST-001',
    name: 'Pump one',
    status: 'good',
    lat: 24.7,
    lng: 46.655,
  },
  {
    id: 'asset-2',
    assetNumber: 'AST-002',
    name: 'Pump two',
    status: 'needs_maintenance',
    lat: 24.7,
    lng: 46.67,
  },
  {
    id: 'asset-3',
    assetNumber: 'AST-003',
    name: 'Pump three',
    status: 'out_of_service',
    lat: 24.7,
    lng: 46.685,
  },
]

const CLOSE_ASSETS: AssetMapPoint[] = [
  {
    id: 'close-1',
    assetNumber: 'AST-101',
    name: 'Close one',
    status: 'good',
    lat: 24.71,
    lng: 46.675,
  },
  {
    id: 'close-2',
    assetNumber: 'AST-102',
    name: 'Close two',
    status: 'needs_maintenance',
    lat: 24.71005,
    lng: 46.67505,
  },
  {
    id: 'close-3',
    assetNumber: 'AST-103',
    name: 'Close three',
    status: 'out_of_service',
    lat: 24.70995,
    lng: 46.67495,
  },
]

const clientWidthDescriptor = Object.getOwnPropertyDescriptor(
  Element.prototype,
  'clientWidth',
)
const clientHeightDescriptor = Object.getOwnPropertyDescriptor(
  Element.prototype,
  'clientHeight',
)

let currentMap: L.Map | null = null

/** Captures the live Leaflet map so tests can drive zoom and inspect layers. */
function MapCapture() {
  const map = useMap()

  useEffect(() => {
    currentMap = map
  }, [map])

  return null
}

interface MapHarnessProps {
  assets: readonly AssetMapPoint[]
  onSelect: (assetId: string) => void
  selectedAssetId?: string | null
}

/**
 * Real Leaflet container for the marker layer. Animations are disabled so
 * clustering and cleanup complete synchronously in jsdom (TASK-017 How step 5).
 */
function MapHarness({ assets, onSelect, selectedAssetId }: MapHarnessProps) {
  return (
    <MapContainer
      center={[24.7, 46.655]}
      zoom={6}
      minZoom={4}
      maxZoom={19}
      zoomControl={false}
      attributionControl={false}
      zoomAnimation={false}
      fadeAnimation={false}
      markerZoomAnimation={false}
      style={{ width: '800px', height: '600px' }}
    >
      <MapCapture />
      <MarkerLayer
        assets={assets}
        onSelect={onSelect}
        selectedAssetId={selectedAssetId}
      />
    </MapContainer>
  )
}

function renderLayer(
  assets: readonly AssetMapPoint[],
  onSelect: (assetId: string) => void = vi.fn(),
  selectedAssetId: string | null = null,
) {
  return render(
    <I18nextProvider i18n={i18n}>
      <MapHarness
        assets={assets}
        onSelect={onSelect}
        selectedAssetId={selectedAssetId}
      />
    </I18nextProvider>,
  )
}

function zoomTo(zoom: number) {
  if (!currentMap) {
    throw new Error('The map was not mounted')
  }

  act(() => {
    currentMap?.setZoom(zoom, { animate: false })
  })
}

describe('MarkerLayer', () => {
  beforeAll(() => {
    Object.defineProperty(Element.prototype, 'clientWidth', {
      configurable: true,
      value: 800,
    })
    Object.defineProperty(Element.prototype, 'clientHeight', {
      configurable: true,
      value: 600,
    })
  })

  afterAll(() => {
    if (clientWidthDescriptor) {
      Object.defineProperty(
        Element.prototype,
        'clientWidth',
        clientWidthDescriptor,
      )
    }
    if (clientHeightDescriptor) {
      Object.defineProperty(
        Element.prototype,
        'clientHeight',
        clientHeightDescriptor,
      )
    }
  })

  beforeEach(async () => {
    currentMap = null
    await i18n.changeLanguage('en')
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await i18n.changeLanguage('en')
  })

  it('groups nearby markers at low zoom and expands them at high zoom with distinct status classes, glyphs, and accessible labels', async () => {
    const onSelect = vi.fn()
    renderLayer(TEST_ASSETS, onSelect)

    await waitFor(() => {
      expect(document.querySelectorAll('.geo-map-cluster')).toHaveLength(1)
    })
    expect(document.querySelectorAll('.geo-map-marker')).toHaveLength(0)
    expect(
      screen.getByRole('img', { name: 'Assets in this area: 3' }),
    ).toHaveTextContent('3')

    zoomTo(14)

    await waitFor(() => {
      expect(document.querySelectorAll('.geo-map-marker')).toHaveLength(3)
    })
    expect(document.querySelectorAll('.geo-map-cluster')).toHaveLength(0)

    const expectedMarkers = [
      {
        status: 'good',
        modifier: 'geo-map-marker--good',
        glyph: '✓',
        label: 'AST-001 — Pump one — Good',
      },
      {
        status: 'needs_maintenance',
        modifier: 'geo-map-marker--maintenance',
        glyph: '!',
        label: 'AST-002 — Pump two — Needs maintenance',
      },
      {
        status: 'out_of_service',
        modifier: 'geo-map-marker--out',
        glyph: '×',
        label: 'AST-003 — Pump three — Out of service',
      },
    ] as const

    expectedMarkers.forEach((expected) => {
      const marker = screen.getByRole('button', { name: expected.label })

      expect(marker).toHaveClass('geo-map-marker')
      expect(marker).toHaveClass(expected.modifier)
      expect(marker).toHaveAttribute('aria-label', expected.label)

      const dot = marker.querySelector('.geo-map-marker__dot')
      expect(dot).toHaveAttribute('data-status', expected.status)
      expect(dot).toHaveTextContent(expected.glyph)
      expect(dot?.querySelector('svg')).toBeNull()
    })

    expect(
      screen.queryByRole('button', { name: /edit|delete/i }),
    ).not.toBeInTheDocument()
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('selects an asset by pointer and keyboard without exposing edit or delete actions', async () => {
    const onSelect = vi.fn()
    renderLayer(TEST_ASSETS, onSelect)

    zoomTo(14)

    await waitFor(() => {
      expect(document.querySelectorAll('.geo-map-marker')).toHaveLength(3)
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'AST-002 — Pump two — Needs maintenance',
      }),
    )
    expect(onSelect).toHaveBeenLastCalledWith('asset-2')

    fireEvent.keyDown(
      screen.getByRole('button', {
        name: 'AST-003 — Pump three — Out of service',
      }),
      { key: 'Enter' },
    )
    expect(onSelect).toHaveBeenLastCalledWith('asset-3')

    fireEvent.keyDown(
      screen.getByRole('button', { name: 'AST-001 — Pump one — Good' }),
      { key: ' ' },
    )
    expect(onSelect).toHaveBeenLastCalledWith('asset-1')
    expect(onSelect).toHaveBeenCalledTimes(3)

    expect(
      screen.queryByRole('button', { name: /edit|delete/i }),
    ).not.toBeInTheDocument()
  })

  it('toggles the expanded state class on the cluster element when it is spiderfied and unspiderfied', async () => {
    const groupSpy = vi.spyOn(L, 'markerClusterGroup')
    renderLayer(TEST_ASSETS)

    await waitFor(() => {
      expect(document.querySelectorAll('.geo-map-cluster')).toHaveLength(1)
    })

    const group = groupSpy.mock.results[0]?.value as L.MarkerClusterGroup
    const element = document.querySelector('.geo-map-cluster')

    expect(element).not.toBeNull()
    expect(element).toHaveClass('geo-map-cluster')
    expect(element).not.toHaveClass('geo-map-cluster--expanded')
    expect(element?.querySelector('.geo-map-cluster__count')).toHaveTextContent(
      '3',
    )

    const cluster = {
      getElement: () => element,
    } as unknown as L.MarkerCluster
    const event = {
      cluster,
      markers: [],
    } as unknown as L.MarkerClusterSpiderfyEvent

    act(() => {
      group.fire('spiderfied', event)
    })
    expect(element).toHaveClass('geo-map-cluster--expanded')
    expect(element).toHaveAttribute('aria-expanded', 'true')

    act(() => {
      group.fire('unspiderfied', event)
    })
    expect(element).not.toHaveClass('geo-map-cluster--expanded')
    expect(element).toHaveAttribute('aria-expanded', 'false')
  })

  it('localizes marker and cluster accessible labels in Arabic', async () => {
    await i18n.changeLanguage('ar')
    renderLayer(TEST_ASSETS)

    await waitFor(() => {
      expect(
        screen.getByRole('img', {
          name: 'عدد الأصول في هذه المنطقة: 3',
        }),
      ).toHaveTextContent('3')
    })

    zoomTo(14)

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'AST-001 — Pump one — بحالة جيدة',
        }),
      ).toBeInTheDocument()
    })
    expect(
      screen.getByRole('button', {
        name: 'AST-002 — Pump two — يحتاج إلى صيانة',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'AST-003 — Pump three — خارج الخدمة',
      }),
    ).toBeInTheDocument()
  })

  it('highlights only the selected marker, reveals it from its cluster, and toggles without rebuilding the group', async () => {
    const groupSpy = vi.spyOn(L, 'markerClusterGroup')
    const label = 'AST-002 — Pump two — Needs maintenance'
    const { rerender } = renderLayer(TEST_ASSETS, vi.fn(), 'asset-2')

    // Opening with a selected asset zooms past the KSA overview cluster and
    // highlights only the revealed marker.
    await waitFor(() => {
      const selected = screen.getByRole('button', { name: label })
      expect(selected).toHaveClass('geo-map-marker--selected')
      expect(selected).toHaveAttribute('aria-current', 'true')
    })
    expect(currentMap?.getZoom()).toBeGreaterThanOrEqual(18)
    expect(document.querySelectorAll('.geo-map-marker--selected')).toHaveLength(
      1,
    )

    // Zoom out while staying centered on the revealed area so all three
    // markers are visible, then change the selection without moving the map.
    zoomTo(14)
    await waitFor(() => {
      expect(document.querySelectorAll('.geo-map-marker')).toHaveLength(3)
    })
    const revealedZoom = currentMap?.getZoom()
    const revealedCenter = currentMap?.getCenter()

    rerender(
      <I18nextProvider i18n={i18n}>
        <MapHarness
          assets={TEST_ASSETS}
          onSelect={vi.fn()}
          selectedAssetId="asset-1"
        />
      </I18nextProvider>,
    )

    const selected = screen.getByRole('button', { name: label })
    const goodMarker = screen.getByRole('button', {
      name: 'AST-001 — Pump one — Good',
    })
    await waitFor(() => {
      expect(goodMarker).toHaveClass('geo-map-marker--selected')
    })
    expect(goodMarker).toHaveAttribute('aria-current', 'true')
    expect(selected).not.toHaveClass('geo-map-marker--selected')
    expect(selected).not.toHaveAttribute('aria-current')
    expect(currentMap?.getZoom()).toBe(revealedZoom)
    expect(currentMap?.getCenter().equals(revealedCenter!)).toBe(true)
    expect(groupSpy).toHaveBeenCalledTimes(1)

    rerender(
      <I18nextProvider i18n={i18n}>
        <MapHarness
          assets={TEST_ASSETS}
          onSelect={vi.fn()}
          selectedAssetId={null}
        />
      </I18nextProvider>,
    )

    await waitFor(() => {
      expect(goodMarker).not.toHaveClass('geo-map-marker--selected')
    })
    expect(goodMarker).not.toHaveAttribute('aria-current')
    expect(groupSpy).toHaveBeenCalledTimes(1)
  })

  it('reveals a clustered selected asset once per selected id across re-renders, pans, and data refreshes', async () => {
    const groupSpy = vi.spyOn(L, 'markerClusterGroup')
    const label = 'AST-002 — Pump two — Needs maintenance'
    const { rerender } = renderLayer(TEST_ASSETS, vi.fn(), 'asset-2')

    await waitFor(() => {
      expect(screen.getByRole('button', { name: label })).toHaveClass(
        'geo-map-marker--selected',
      )
    })
    expect(currentMap?.getZoom()).toBeGreaterThanOrEqual(18)
    expect(currentMap?.getCenter().lat).toBeCloseTo(24.7, 4)
    expect(currentMap?.getCenter().lng).toBeCloseTo(46.67, 4)
    const revealedZoom = currentMap?.getZoom()
    const revealedCenter = currentMap!.getCenter()

    rerender(
      <I18nextProvider i18n={i18n}>
        <MapHarness
          assets={TEST_ASSETS}
          onSelect={vi.fn()}
          selectedAssetId="asset-2"
        />
      </I18nextProvider>,
    )
    expect(currentMap?.getZoom()).toBe(revealedZoom)
    expect(currentMap!.getCenter().equals(revealedCenter)).toBe(true)

    // A data refresh with a new array reference rebuilds the group but keeps
    // the current view and selection.
    const refreshed = TEST_ASSETS.map((asset) => ({ ...asset }))
    rerender(
      <I18nextProvider i18n={i18n}>
        <MapHarness
          assets={refreshed}
          onSelect={vi.fn()}
          selectedAssetId="asset-2"
        />
      </I18nextProvider>,
    )

    await waitFor(() => {
      expect(groupSpy.mock.results).toHaveLength(2)
      expect(screen.getByRole('button', { name: label })).toHaveClass(
        'geo-map-marker--selected',
      )
    })
    expect(currentMap?.getZoom()).toBe(revealedZoom)
    expect(currentMap!.getCenter().equals(revealedCenter)).toBe(true)

    // Panning/zooming away and refreshing the data later does not jump back
    // to the selected marker.
    act(() => {
      currentMap?.setView([25.5, 47.5], 7, { animate: false })
    })
    await waitFor(() => {
      expect(
        document.querySelectorAll('.geo-map-cluster').length,
      ).toBeGreaterThan(0)
    })
    const pannedZoom = currentMap?.getZoom()
    const pannedCenter = currentMap!.getCenter()

    const refreshedAgain = TEST_ASSETS.map((asset) => ({ ...asset }))
    rerender(
      <I18nextProvider i18n={i18n}>
        <MapHarness
          assets={refreshedAgain}
          onSelect={vi.fn()}
          selectedAssetId="asset-2"
        />
      </I18nextProvider>,
    )
    await waitFor(() => {
      expect(groupSpy.mock.results).toHaveLength(3)
      expect(
        document.querySelectorAll('.geo-map-cluster').length,
      ).toBeGreaterThan(0)
    })
    expect(currentMap?.getZoom()).toBe(pannedZoom)
    expect(currentMap!.getCenter().equals(pannedCenter)).toBe(true)
    expect(
      screen.queryByRole('button', { name: label }),
    ).not.toBeInTheDocument()
  })

  it('reveals and highlights the selected asset after the StrictMode remount when assets are already loaded', async () => {
    const label = 'AST-002 — Pump two — Needs maintenance'
    render(
      <StrictMode>
        <I18nextProvider i18n={i18n}>
          <MapHarness
            assets={TEST_ASSETS}
            onSelect={vi.fn()}
            selectedAssetId="asset-2"
          />
        </I18nextProvider>
      </StrictMode>,
    )

    await waitFor(() => {
      const selected = screen.getByRole('button', { name: label })
      expect(selected).toHaveClass('geo-map-marker--selected')
      expect(selected).toHaveAttribute('aria-current', 'true')
    })
    expect(currentMap?.getZoom()).toBeGreaterThanOrEqual(18)
    expect(currentMap?.getCenter().lat).toBeCloseTo(24.7, 4)
    expect(currentMap?.getCenter().lng).toBeCloseTo(46.67, 4)
    expect(document.querySelectorAll('.geo-map-marker--selected')).toHaveLength(
      1,
    )
  })

  it('reveals a newly selected asset and re-reveals after clearing the selection', async () => {
    const { rerender } = renderLayer(TEST_ASSETS, vi.fn(), 'asset-2')
    const asset2Label = 'AST-002 — Pump two — Needs maintenance'
    const asset3Label = 'AST-003 — Pump three — Out of service'

    await waitFor(() => {
      expect(screen.getByRole('button', { name: asset2Label })).toHaveClass(
        'geo-map-marker--selected',
      )
    })
    expect(currentMap?.getZoom()).toBeGreaterThanOrEqual(18)
    expect(currentMap?.getCenter().lng).toBeCloseTo(46.67, 4)

    zoomTo(6)
    await waitFor(() => {
      expect(document.querySelectorAll('.geo-map-cluster')).toHaveLength(1)
    })

    rerender(
      <I18nextProvider i18n={i18n}>
        <MapHarness
          assets={TEST_ASSETS}
          onSelect={vi.fn()}
          selectedAssetId="asset-3"
        />
      </I18nextProvider>,
    )

    await waitFor(() => {
      const nextSelected = screen.getByRole('button', { name: asset3Label })
      expect(nextSelected).toHaveClass('geo-map-marker--selected')
      expect(nextSelected).toHaveAttribute('aria-current', 'true')
    })
    expect(currentMap?.getZoom()).toBeGreaterThanOrEqual(18)
    expect(currentMap?.getCenter().lat).toBeCloseTo(24.7, 4)
    expect(currentMap?.getCenter().lng).toBeCloseTo(46.685, 4)
    expect(
      screen.queryByRole('button', { name: asset2Label }),
    ).not.toBeInTheDocument()
    expect(document.querySelectorAll('.geo-map-marker--selected')).toHaveLength(
      1,
    )

    zoomTo(6)
    await waitFor(() => {
      expect(document.querySelectorAll('.geo-map-cluster')).toHaveLength(1)
    })

    rerender(
      <I18nextProvider i18n={i18n}>
        <MapHarness
          assets={TEST_ASSETS}
          onSelect={vi.fn()}
          selectedAssetId={null}
        />
      </I18nextProvider>,
    )
    await waitFor(() => {
      expect(
        document.querySelectorAll('.geo-map-marker--selected'),
      ).toHaveLength(0)
    })
    expect(currentMap?.getZoom()).toBe(6)

    rerender(
      <I18nextProvider i18n={i18n}>
        <MapHarness
          assets={TEST_ASSETS}
          onSelect={vi.fn()}
          selectedAssetId="asset-2"
        />
      </I18nextProvider>,
    )

    await waitFor(() => {
      const reSelected = screen.getByRole('button', { name: asset2Label })
      expect(reSelected).toHaveClass('geo-map-marker--selected')
      expect(reSelected).toHaveAttribute('aria-current', 'true')
    })
    expect(currentMap?.getZoom()).toBeGreaterThanOrEqual(18)
    expect(currentMap?.getCenter().lng).toBeCloseTo(46.67, 4)
  })

  it('expands the visible cluster at the readable zoom when the selected marker is still clustered', async () => {
    renderLayer(CLOSE_ASSETS, vi.fn(), 'close-2')

    await waitFor(() => {
      const selected = screen.getByRole('button', {
        name: 'AST-102 — Close two — Needs maintenance',
      })
      expect(selected).toHaveClass('geo-map-marker--selected')
      expect(selected).toHaveAttribute('aria-current', 'true')
    })
    expect(currentMap?.getZoom()).toBeGreaterThanOrEqual(18)
    expect(document.querySelector('.geo-map-cluster')).toHaveClass(
      'geo-map-cluster--expanded',
    )
    expect(document.querySelectorAll('.geo-map-marker')).toHaveLength(3)
    expect(document.querySelectorAll('.geo-map-marker--selected')).toHaveLength(
      1,
    )
  })

  it('leaves the map unchanged for a selected id that is not plotted', async () => {
    renderLayer(TEST_ASSETS, vi.fn(), 'missing-asset')

    await waitFor(() => {
      expect(document.querySelectorAll('.geo-map-cluster')).toHaveLength(1)
    })
    expect(currentMap?.getZoom()).toBe(6)

    zoomTo(14)
    await waitFor(() => {
      expect(document.querySelectorAll('.geo-map-marker')).toHaveLength(3)
    })
    expect(document.querySelectorAll('.geo-map-marker--selected')).toHaveLength(
      0,
    )
  })

  it('removes the previous cluster group and every marker listener when the data changes', async () => {
    const markerSpy = vi.spyOn(L, 'marker')
    const groupSpy = vi.spyOn(L, 'markerClusterGroup')
    const onSelect = vi.fn()

    const { rerender, unmount } = renderLayer(TEST_ASSETS, onSelect)

    await waitFor(() => {
      expect(document.querySelectorAll('.geo-map-cluster')).toHaveLength(1)
    })

    const firstGroup = groupSpy.mock.results[0]?.value
    const firstMarkers = markerSpy.mock.results
      .flatMap((result) => (result.type === 'return' ? [result.value] : []))
      .filter((marker) =>
        (marker.options.icon?.options.className ?? '').includes(
          'geo-map-marker',
        ),
      )
    expect(firstGroup).toBeDefined()
    expect(firstMarkers).toHaveLength(3)
    expect(currentMap?.hasLayer(firstGroup)).toBe(true)

    rerender(
      <I18nextProvider i18n={i18n}>
        <MapHarness assets={TEST_ASSETS.slice(0, 2)} onSelect={onSelect} />
      </I18nextProvider>,
    )

    await waitFor(() => {
      expect(groupSpy.mock.results).toHaveLength(2)
    })

    const secondGroup = groupSpy.mock.results[1]?.value
    expect(secondGroup).toBeDefined()
    expect(currentMap?.hasLayer(firstGroup)).toBe(false)
    expect(currentMap?.hasLayer(secondGroup)).toBe(true)

    for (const marker of firstMarkers) {
      expect(marker.listens('click')).toBe(false)
      expect(marker.listens('add')).toBe(false)
      expect(marker.listens('remove')).toBe(false)
    }

    await waitFor(() => {
      expect(document.querySelectorAll('.geo-map-cluster')).toHaveLength(1)
    })
    expect(document.querySelector('.geo-map-cluster')).toHaveTextContent('2')
    expect(document.querySelectorAll('.geo-map-marker')).toHaveLength(0)

    unmount()

    expect(currentMap?.hasLayer(secondGroup)).toBe(false)
    expect(
      document.querySelectorAll('.geo-map-marker, .geo-map-cluster'),
    ).toHaveLength(0)
  })
})
