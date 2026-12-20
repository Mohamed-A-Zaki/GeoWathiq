/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { render, screen, waitFor } from '@testing-library/react'
import { Component, type ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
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
import { MapCanvas } from './MapCanvas'

const TILE_URL = 'https://tiles.example.test/{z}/{x}/{y}.png'
const TILE_ATTRIBUTION = '&copy; Example Tiles'

const mapCss = readFileSync('src/features/map/styles/map.css', 'utf8')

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

const clientWidthDescriptor = Object.getOwnPropertyDescriptor(
  Element.prototype,
  'clientWidth',
)
const clientHeightDescriptor = Object.getOwnPropertyDescriptor(
  Element.prototype,
  'clientHeight',
)

interface ErrorBoundaryState {
  message: string | null
}

class ErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { message: null }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      message: error instanceof Error ? error.message : String(error),
    }
  }

  render() {
    if (this.state.message) {
      return <p role="alert">{this.state.message}</p>
    }

    return this.props.children
  }
}

function renderCanvas(
  onSelect: (assetId: string) => void = vi.fn(),
  selectedAssetId: string | null = null,
) {
  return render(
    <I18nextProvider i18n={i18n}>
      <MapCanvas
        assets={TEST_ASSETS}
        onSelect={onSelect}
        selectedAssetId={selectedAssetId}
      />
    </I18nextProvider>,
  )
}

function stubTileEnv() {
  vi.stubEnv('VITE_TILE_URL', TILE_URL)
  vi.stubEnv('VITE_TILE_ATTRIBUTION', TILE_ATTRIBUTION)
}

describe('MapCanvas', () => {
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
    await i18n.changeLanguage('en')
  })

  afterEach(async () => {
    await i18n.changeLanguage('en')
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('loads tiles only from the configured URL template, shows the configured attribution, and keeps the legend always visible', async () => {
    stubTileEnv()
    renderCanvas()

    const map = await screen.findByRole('application', { name: 'Asset map' })

    expect(map).toHaveClass('geo-map-canvas')
    expect(map).toHaveClass('geo-map-canvas--unmirrored')
    expect(map).not.toHaveAttribute('dir')
    expect(map.getAttribute('style') ?? '').not.toMatch(/transform|scaleX/)

    await waitFor(() => {
      expect(
        document.querySelectorAll('img.leaflet-tile').length,
      ).toBeGreaterThan(0)
    })

    const tiles = Array.from(
      document.querySelectorAll<HTMLImageElement>('img.leaflet-tile'),
    )
    tiles.forEach((tile) => {
      expect(tile.src.startsWith('https://tiles.example.test/')).toBe(true)
      expect(tile.src).not.toMatch(/openstreetmap/i)
    })

    const attribution = document.querySelector('.leaflet-control-attribution')
    expect(attribution).not.toBeNull()
    expect(attribution).toHaveTextContent('© Example Tiles')
    expect(attribution?.textContent ?? '').not.toMatch(/openstreetmap/i)

    const describedBy = map.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    const legend = document.getElementById(describedBy as string)
    expect(legend).toBeInTheDocument()
    expect(legend).toHaveClass('geo-map-legend', 'geo-map-legend--overlay')
    expect(legend).toHaveTextContent('Status legend')
    expect(legend?.querySelectorAll('li')).toHaveLength(3)

    expect(
      document.querySelector('.map-attrib, .map-hint, .picker-hint'),
    ).toBeNull()
    expect(document.querySelector('.geo-map-canvas > svg')).toBeNull()

    await waitFor(() => {
      expect(document.querySelectorAll('.geo-map-cluster')).toHaveLength(1)
    })
    expect(document.querySelector('.geo-map-cluster')).toHaveTextContent('3')

    expect(
      screen.queryByRole('button', { name: /edit|delete/i }),
    ).not.toBeInTheDocument()
  })

  it('zooms to and highlights the selected asset marker when a selected asset id is provided', async () => {
    stubTileEnv()
    renderCanvas(vi.fn(), 'asset-2')

    const marker = await screen.findByRole('button', {
      name: 'AST-002 — Pump two — Needs maintenance',
    })

    await waitFor(() => {
      expect(marker).toHaveClass('geo-map-marker--selected')
    })
    expect(marker).toHaveAttribute('aria-current', 'true')
    expect(marker).toBeVisible()
    expect(document.querySelectorAll('.geo-map-marker--selected')).toHaveLength(
      1,
    )
    expect(document.querySelectorAll('.geo-map-cluster')).toHaveLength(0)
  })

  it('keeps the unmirrored map, tiles, bounds, and legend translated in Arabic RTL mode', async () => {
    await i18n.changeLanguage('ar')
    stubTileEnv()
    renderCanvas()

    const map = await screen.findByRole('application', {
      name: 'خريطة الأصول',
    })

    expect(map).toHaveClass('geo-map-canvas--unmirrored')
    expect(map).not.toHaveAttribute('dir')
    expect(map.getAttribute('style') ?? '').not.toMatch(/transform|scaleX/)

    const describedBy = map.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    const legend = document.getElementById(describedBy as string)
    expect(legend).toBeInTheDocument()
    expect(legend).toHaveTextContent('مفتاح الحالات')
    expect(legend).toHaveTextContent('بحالة جيدة')
    expect(legend).toHaveTextContent('يحتاج إلى صيانة')
    expect(legend).toHaveTextContent('خارج الخدمة')

    const items = Array.from(legend?.querySelectorAll('li') ?? [])
    expect(items).toHaveLength(3)
    expect(items[0]?.querySelector('.geo-map-legend__swatch')).toHaveClass(
      'geo-map-marker--good',
    )
    expect(items[1]?.querySelector('.geo-map-legend__swatch')).toHaveClass(
      'geo-map-marker--maintenance',
    )
    expect(items[2]?.querySelector('.geo-map-legend__swatch')).toHaveClass(
      'geo-map-marker--out',
    )
    const expectedGlyphs = ['✓', '!', '×']
    items.forEach((item, index) => {
      expect(item.querySelector('.geo-map-legend__glyph')).toHaveTextContent(
        expectedGlyphs[index],
      )
      expect(item.querySelector('svg')).toBeNull()
    })

    await waitFor(() => {
      expect(
        document.querySelectorAll('img.leaflet-tile').length,
      ).toBeGreaterThan(0)
    })
    const tiles = Array.from(
      document.querySelectorAll<HTMLImageElement>('img.leaflet-tile'),
    )
    tiles.forEach((tile) => {
      expect(tile.src.startsWith('https://tiles.example.test/')).toBe(true)
    })

    expect(mapCss).toContain('.geo-map-canvas--unmirrored')
    expect(mapCss).toContain('scale: none;')
    expect(mapCss).toContain('rotate: none;')
    expect(mapCss).toContain('translate: none;')
    expect(mapCss).toContain('direction: inherit;')
    expect(mapCss).not.toContain('dir="ltr"')
  })

  it('throws a clear non-secret error naming VITE_TILE_URL and creates no map or tile request when the tile URL is missing', () => {
    vi.stubEnv('VITE_TILE_URL', '')
    vi.stubEnv('VITE_TILE_ATTRIBUTION', TILE_ATTRIBUTION)
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <I18nextProvider i18n={i18n}>
        <ErrorBoundary>
          <MapCanvas assets={TEST_ASSETS} onSelect={vi.fn()} />
        </ErrorBoundary>
      </I18nextProvider>,
    )

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('VITE_TILE_URL')
    expect(alert).not.toHaveTextContent('https://')
    expect(alert).not.toHaveTextContent('Example Tiles')

    expect(document.querySelector('.leaflet-container')).toBeNull()
    expect(document.querySelectorAll('img')).toHaveLength(0)

    consoleError.mockRestore()
  })
})
