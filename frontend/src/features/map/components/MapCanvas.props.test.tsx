import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KSA_INITIAL_BOUNDS } from '@/shared/config/map'
import { i18n } from '@/shared/i18n'
import { MapCanvas } from './MapCanvas'

const TILE_URL = 'https://tiles.example.test/{z}/{x}/{y}.png'
const TILE_ATTRIBUTION = '&copy; Example Tiles'

const captured = vi.hoisted(() => ({
  bounds: undefined as unknown,
  boundsOptions: undefined as unknown,
  center: undefined as unknown,
  zoom: undefined as unknown,
  className: undefined as string | undefined,
  dir: undefined as string | undefined,
  zoomControl: undefined as boolean | undefined,
  attributionControl: undefined as boolean | undefined,
  tileUrl: undefined as string | undefined,
  tileAttribution: undefined as string | undefined,
}))

interface MockMapContainerProps {
  children?: ReactNode
  bounds?: unknown
  boundsOptions?: unknown
  center?: unknown
  zoom?: unknown
  className?: string
  dir?: string
  zoomControl?: boolean
  attributionControl?: boolean
}

interface MockTileLayerProps {
  url: string
  attribution: string
}

vi.mock('react-leaflet', () => ({
  MapContainer: ({
    children,
    bounds,
    boundsOptions,
    center,
    zoom,
    className,
    dir,
    zoomControl,
    attributionControl,
  }: MockMapContainerProps) => {
    captured.bounds = bounds
    captured.boundsOptions = boundsOptions
    captured.center = center
    captured.zoom = zoom
    captured.className = className
    captured.dir = dir
    captured.zoomControl = zoomControl
    captured.attributionControl = attributionControl

    return (
      <div data-testid="map-container" className={className}>
        {children}
      </div>
    )
  },
  TileLayer: ({ url, attribution }: MockTileLayerProps) => {
    captured.tileUrl = url
    captured.tileAttribution = attribution
    return null
  },
  useMap: () => ({
    getContainer: () =>
      document.querySelector('[data-testid="map-container"]') as HTMLElement,
  }),
}))

vi.mock('./MarkerLayer', () => ({
  MarkerLayer: () => null,
}))

function stubTileEnv() {
  vi.stubEnv('VITE_TILE_URL', TILE_URL)
  vi.stubEnv('VITE_TILE_ATTRIBUTION', TILE_ATTRIBUTION)
}

function renderCanvas() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MapCanvas assets={[]} onSelect={vi.fn()} />
    </I18nextProvider>,
  )
}

describe('MapCanvas map configuration', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
    captured.bounds = undefined
    captured.boundsOptions = undefined
    captured.center = undefined
    captured.zoom = undefined
    captured.className = undefined
    captured.dir = undefined
    captured.zoomControl = undefined
    captured.attributionControl = undefined
    captured.tileUrl = undefined
    captured.tileAttribution = undefined
  })

  afterEach(async () => {
    await i18n.changeLanguage('en')
    vi.unstubAllEnvs()
  })

  it('opens on the KSA initial bounds with the configured tile layer and an unmirrored container', () => {
    stubTileEnv()
    renderCanvas()

    expect(captured.bounds).toEqual(KSA_INITIAL_BOUNDS)
    expect(captured.bounds).toEqual([
      [16.0, 34.4],
      [32.3, 56.0],
    ])
    expect(captured.boundsOptions).toEqual({ padding: [24, 24] })
    expect(captured.center).toBeUndefined()
    expect(captured.zoom).toBeUndefined()
    expect(captured.className).toContain('geo-map-canvas')
    expect(captured.className).toContain('geo-map-canvas--unmirrored')
    expect(captured.dir).toBeUndefined()
    expect(captured.zoomControl).toBe(true)
    expect(captured.attributionControl).toBe(true)
    expect(captured.tileUrl).toBe(TILE_URL)
    expect(captured.tileAttribution).toBe(TILE_ATTRIBUTION)

    const map = screen.getByTestId('map-container')
    expect(map).toHaveAttribute('role', 'application')
    expect(map).toHaveAttribute('aria-label', 'Asset map')
    expect(map).not.toHaveAttribute('dir')

    const describedBy = map.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    expect(document.getElementById(describedBy as string)).toHaveTextContent(
      'Status legend',
    )
  })

  it('keeps the KSA bounds, configured tiles, and unmirrored container in Arabic without a dir override', async () => {
    await i18n.changeLanguage('ar')
    stubTileEnv()
    renderCanvas()

    expect(captured.bounds).toEqual(KSA_INITIAL_BOUNDS)
    expect(captured.boundsOptions).toEqual({ padding: [24, 24] })
    expect(captured.tileUrl).toBe(TILE_URL)
    expect(captured.tileAttribution).toBe(TILE_ATTRIBUTION)
    expect(captured.className).toContain('geo-map-canvas--unmirrored')
    expect(captured.dir).toBeUndefined()

    const map = screen.getByTestId('map-container')
    expect(map).toHaveAttribute('role', 'application')
    expect(map).toHaveAttribute('aria-label', 'خريطة الأصول')
    expect(map).not.toHaveAttribute('dir')
    expect(
      screen.getByRole('heading', { name: 'مفتاح الحالات' }),
    ).toBeInTheDocument()
    expect(screen.getByText('بحالة جيدة')).toBeInTheDocument()
  })
})
