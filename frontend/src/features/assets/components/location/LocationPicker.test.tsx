import { readFileSync } from 'node:fs'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KSA_INITIAL_BOUNDS } from '@/shared/config/map'
import { i18n } from '@/shared/i18n'
import { getAssetLocationError } from '@/shared/validation'
import type { AssetLocation } from '../../types'
import { LocationPicker } from './LocationPicker'

const locationCss = readFileSync(
  'src/features/assets/components/location/location-picker.css',
  'utf8',
)

const leafletMock = vi.hoisted(() => ({
  clickHandler: undefined as
    ((event: { latlng: { lat: number; lng: number } }) => void) | undefined,
  container: null as HTMLDivElement | null,
  dragTarget: { lat: 25.1, lng: 47.2 },
}))

vi.mock('react-leaflet', () => ({
  MapContainer: ({
    children,
    className,
    center,
    bounds,
  }: {
    children?: ReactNode
    className?: string
    center?: [number, number]
    bounds?: [[number, number], [number, number]]
  }) => (
    <div
      ref={(node) => {
        leafletMock.container = node
      }}
      data-testid="map"
      data-center={center ? JSON.stringify(center) : undefined}
      data-bounds={bounds ? JSON.stringify(bounds) : undefined}
      className={className}
    >
      {children}
    </div>
  ),
  TileLayer: () => null,
  Marker: ({
    position,
    eventHandlers,
    draggable,
  }: {
    position: [number, number]
    eventHandlers?: { dragend?: (event: unknown) => void }
    draggable?: boolean
  }) => (
    <button
      type="button"
      data-testid="marker"
      data-lat={position[0]}
      data-lng={position[1]}
      data-draggable={draggable ? 'true' : 'false'}
      onClick={() =>
        eventHandlers?.dragend?.({
          target: {
            getLatLng: () => ({ ...leafletMock.dragTarget }),
          },
        })
      }
    >
      marker
    </button>
  ),
  useMapEvents: (handlers: {
    click?: (event: { latlng: { lat: number; lng: number } }) => void
  }) => {
    leafletMock.clickHandler = handlers.click
    return null
  },
  useMap: () => ({
    getContainer: () => {
      if (!leafletMock.container) {
        throw new Error('Map container is not mounted')
      }

      return leafletMock.container
    },
  }),
}))

const HINT_EN = 'Click the map to set the asset location inside Saudi Arabia'
const INSIDE: AssetLocation = { lat: 24.7136, lng: 46.6753 }
const OUTSIDE: AssetLocation = { lat: 40, lng: 2 }

interface PickerHarnessProps {
  initialValue?: AssetLocation | null
  onEmit?: (value: AssetLocation | null) => void
}

function PickerHarness({ initialValue = null, onEmit }: PickerHarnessProps) {
  const [value, setValue] = useState<AssetLocation | null>(initialValue)

  function handleChange(nextValue: AssetLocation | null) {
    setValue(nextValue)
    onEmit?.(nextValue)
  }

  return (
    <I18nextProvider i18n={i18n}>
      <LocationPicker value={value} onChange={handleChange} />
    </I18nextProvider>
  )
}

function renderPicker(props: PickerHarnessProps = {}) {
  return render(<PickerHarness {...props} />)
}

function locationErrorValue(value: AssetLocation | null) {
  return {
    latitude: value?.lat,
    longitude: value?.lng,
  }
}

function RequiredFormHarness({ onSave }: { onSave: () => void }) {
  const [value, setValue] = useState<AssetLocation | null>(null)
  const [error, setError] = useState<string>()

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const code = getAssetLocationError(locationErrorValue(value))

        if (code !== null) {
          setError(i18n.t(`location.errors.${code}`, { ns: 'assets-location' }))
          return
        }

        setError(undefined)
        onSave()
      }}
    >
      <LocationPicker
        value={value}
        onChange={(nextValue) => {
          setValue(nextValue)

          if (getAssetLocationError(locationErrorValue(nextValue)) === null) {
            setError(undefined)
          }
        }}
        error={error}
      />
      <button type="submit">Save</button>
    </form>
  )
}

function clickMap(point: AssetLocation) {
  act(() => {
    leafletMock.clickHandler?.({ latlng: point })
  })
}

function setGeolocation(
  getCurrentPosition:
    | ((
        success: (position: {
          coords: { latitude: number; longitude: number }
        }) => void,
        error: (error: { code: number }) => void,
        options: {
          enableHighAccuracy: boolean
          timeout: number
          maximumAge: number
        },
      ) => void)
    | undefined,
) {
  Object.defineProperty(navigator, 'geolocation', {
    value: getCurrentPosition ? { getCurrentPosition } : undefined,
    configurable: true,
  })
}

function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = locationCss.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`))

  if (!match) {
    throw new Error(`Missing CSS rule: ${selector}`)
  }

  return match[1]
}

describe('LocationPicker', () => {
  beforeEach(async () => {
    leafletMock.clickHandler = undefined
    leafletMock.container = null
    leafletMock.dragTarget = { lat: 25.1, lng: 47.2 }
    setGeolocation(vi.fn())
    await i18n.changeLanguage('en')
  })

  afterEach(async () => {
    setGeolocation(undefined)
    await i18n.changeLanguage('en')
  })

  it('renders an empty KSA map picker with accessible and DS-040 controls', () => {
    renderPicker()

    const map = screen.getByTestId('map')
    expect(JSON.parse(map.getAttribute('data-bounds') ?? 'null')).toEqual(
      KSA_INITIAL_BOUNDS,
    )
    expect(map).not.toHaveAttribute('data-center')
    expect(map).toHaveClass(
      'map-picker__canvas',
      'map-picker__canvas--unmirrored',
    )
    expect(map).not.toHaveAttribute('dir')

    const application = screen.getByRole('application', {
      name: 'Asset location map',
    })
    expect(application).toBe(map)
    expect(application).toHaveAttribute('tabindex', '0')
    const describedBy = application.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    expect(document.getElementById(describedBy ?? '')).toHaveTextContent(
      HINT_EN,
    )

    expect(screen.queryByTestId('marker')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/^Latitude/)).toHaveValue(null)
    expect(screen.getByLabelText(/^Longitude/)).toHaveValue(null)
    expect(screen.getByTestId('latitude-readout')).toHaveTextContent('—')
    expect(screen.getByTestId('longitude-readout')).toHaveTextContent('—')
    expect(
      screen.getByRole('button', { name: 'Use current location (GPS)' }),
    ).toBeEnabled()
    expect(screen.getAllByText(HINT_EN)).toHaveLength(2)
  })

  it('updates the pin, inputs, readouts, and emits full-precision coordinates when the map is clicked', () => {
    const onEmit = vi.fn()
    renderPicker({ onEmit })
    const point = { lat: 24.123456789, lng: 46.987654321 }

    clickMap(point)

    const marker = screen.getByTestId('marker')
    expect(marker).toHaveAttribute('data-lat', '24.123456789')
    expect(marker).toHaveAttribute('data-lng', '46.987654321')
    expect(marker).toHaveAttribute('data-draggable', 'true')
    expect(screen.getByLabelText(/^Latitude/)).toHaveValue(point.lat)
    expect(screen.getByLabelText(/^Longitude/)).toHaveValue(point.lng)
    expect(screen.getByTestId('latitude-readout')).toHaveTextContent('24.12346')
    expect(screen.getByTestId('longitude-readout')).toHaveTextContent(
      '46.98765',
    )
    expect(onEmit).toHaveBeenLastCalledWith(point)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('updates the pin and inputs when the marker is dragged', () => {
    const onEmit = vi.fn()
    renderPicker({ initialValue: INSIDE, onEmit })
    leafletMock.dragTarget = { lat: 25.25, lng: 47.5 }

    fireEvent.click(screen.getByTestId('marker'))

    expect(screen.getByTestId('marker')).toHaveAttribute('data-lat', '25.25')
    expect(screen.getByTestId('marker')).toHaveAttribute('data-lng', '47.5')
    expect(screen.getByLabelText(/^Latitude/)).toHaveValue(25.25)
    expect(screen.getByLabelText(/^Longitude/)).toHaveValue(47.5)
    expect(onEmit).toHaveBeenLastCalledWith({ lat: 25.25, lng: 47.5 })
  })

  it('moves the pin when valid latitude and longitude are typed', () => {
    const onEmit = vi.fn()
    renderPicker({ onEmit })
    const latitude = screen.getByLabelText(/^Latitude/)
    const longitude = screen.getByLabelText(/^Longitude/)

    fireEvent.change(latitude, { target: { value: '24.8' } })
    expect(screen.queryByTestId('marker')).not.toBeInTheDocument()

    fireEvent.change(longitude, { target: { value: '46.7' } })

    expect(screen.getByTestId('marker')).toHaveAttribute('data-lat', '24.8')
    expect(screen.getByTestId('marker')).toHaveAttribute('data-lng', '46.7')
    expect(latitude).toHaveValue(24.8)
    expect(longitude).toHaveValue(46.7)
    expect(onEmit).toHaveBeenLastCalledWith({ lat: 24.8, lng: 46.7 })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(latitude).not.toHaveAttribute('aria-invalid')
    expect(longitude).not.toHaveAttribute('aria-invalid')
  })

  it('shows a localized outside-KSA error and emits no valid change when typed out of bounds', () => {
    const onEmit = vi.fn()
    renderPicker({ initialValue: INSIDE, onEmit })
    const latitude = screen.getByLabelText(/^Latitude/)
    const longitude = screen.getByLabelText(/^Longitude/)

    fireEvent.change(latitude, { target: { value: '40' } })

    expect(onEmit).toHaveBeenLastCalledWith(null)
    expect(screen.queryByTestId('marker')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Location must be inside Saudi Arabia.',
    )
    expect(latitude).toHaveAttribute('aria-invalid', 'true')
    expect(longitude).toHaveAttribute('aria-invalid', 'true')

    fireEvent.change(latitude, { target: { value: String(INSIDE.lat) } })
    expect(screen.getByTestId('marker')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows a localized required error when a number input cannot hold a non-finite value', () => {
    const onEmit = vi.fn()
    renderPicker({ initialValue: INSIDE, onEmit })
    const longitude = screen.getByLabelText(/^Longitude/)

    // Number inputs sanitize non-finite text to empty, which must still show a
    // localized error and emit no valid change.
    fireEvent.change(longitude, { target: { value: '1e309' } })

    expect(onEmit).toHaveBeenLastCalledWith(null)
    expect(screen.queryByTestId('marker')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Location is required.')
    expect(longitude).toHaveAttribute('aria-invalid', 'true')
  })

  it('rejects a non-finite controlled point with the localized outside-KSA message', () => {
    const onEmit = vi.fn()
    renderPicker({
      initialValue: { lat: Number.NaN, lng: INSIDE.lng },
      onEmit,
    })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Location must be inside Saudi Arabia.',
    )
    expect(screen.queryByTestId('marker')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/^Latitude/)).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.getByLabelText(/^Latitude/)).toHaveValue(null)
    expect(screen.getByLabelText(/^Longitude/)).toHaveValue(INSIDE.lng)
    expect(onEmit).not.toHaveBeenCalled()
  })

  it('shows the localized required error and blocks save through normal form validation', () => {
    const onSave = vi.fn()
    render(
      <I18nextProvider i18n={i18n}>
        <RequiredFormHarness onSave={onSave} />
      </I18nextProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Location is required.')
    expect(onSave).not.toHaveBeenCalled()

    clickMap(INSIDE)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('fills and validates the pin from device GPS without auto-saving', () => {
    const onSave = vi.fn()
    const getCurrentPosition = vi.fn(
      (
        resolve: (position: {
          coords: { latitude: number; longitude: number }
        }) => void,
      ) => resolve({ coords: { latitude: INSIDE.lat, longitude: INSIDE.lng } }),
    )
    setGeolocation(getCurrentPosition)

    render(
      <I18nextProvider i18n={i18n}>
        <RequiredFormHarness onSave={onSave} />
      </I18nextProvider>,
    )
    const gpsButton = screen.getByRole('button', {
      name: 'Use current location (GPS)',
    })
    expect(gpsButton).toHaveAttribute('type', 'button')

    fireEvent.click(gpsButton)

    expect(getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    )
    expect(screen.getByTestId('marker')).toHaveAttribute(
      'data-lat',
      String(INSIDE.lat),
    )
    expect(screen.getByLabelText(/^Latitude/)).toHaveValue(INSIDE.lat)
    expect(screen.getByLabelText(/^Longitude/)).toHaveValue(INSIDE.lng)
    expect(screen.getByTestId('latitude-readout')).toHaveTextContent('24.71360')
    expect(gpsButton).toBeEnabled()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('shows localized non-blocking notices on GPS denial while manual placement stays usable', () => {
    setGeolocation(vi.fn((_success, error) => error({ code: 1 })))
    const onEmit = vi.fn()
    renderPicker({ onEmit })

    fireEvent.click(
      screen.getByRole('button', { name: 'Use current location (GPS)' }),
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'Location permission was denied. You can still place the pin or enter coordinates manually.',
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByTestId('marker')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/^Latitude/)).toBeEnabled()
    expect(screen.getByLabelText(/^Longitude/)).toBeEnabled()

    clickMap(INSIDE)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByTestId('marker')).toHaveAttribute(
      'data-lat',
      String(INSIDE.lat),
    )
    expect(onEmit).toHaveBeenLastCalledWith(INSIDE)
  })

  it.each([
    [
      2,
      'Your current location is unavailable. You can still place the pin or enter coordinates manually.',
    ],
    [
      3,
      'Getting your current location timed out. You can still place the pin or enter coordinates manually.',
    ],
  ])(
    'shows the localized GPS notice for geolocation error code %i',
    (code, message) => {
      setGeolocation(vi.fn((_success, error) => error({ code })))
      renderPicker()

      fireEvent.click(
        screen.getByRole('button', { name: 'Use current location (GPS)' }),
      )

      expect(screen.getByRole('status')).toHaveTextContent(message)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    },
  )

  it('shows the unavailable notice when the browser has no geolocation support', () => {
    setGeolocation(undefined)
    renderPicker()

    fireEvent.click(
      screen.getByRole('button', { name: 'Use current location (GPS)' }),
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'Your current location is unavailable. You can still place the pin or enter coordinates manually.',
    )
  })

  it('validates GPS coordinates outside KSA and emits no valid location', () => {
    setGeolocation(
      vi.fn((resolve) =>
        resolve({
          coords: { latitude: OUTSIDE.lat, longitude: OUTSIDE.lng },
        }),
      ),
    )
    const onEmit = vi.fn()
    renderPicker({ initialValue: INSIDE, onEmit })

    fireEvent.click(
      screen.getByRole('button', { name: 'Use current location (GPS)' }),
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Location must be inside Saudi Arabia.',
    )
    expect(screen.queryByTestId('marker')).not.toBeInTheDocument()
    expect(onEmit).toHaveBeenLastCalledWith(null)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('keeps the Arabic RTL picker unmirrored with no forced LTR direction', async () => {
    await i18n.changeLanguage('ar')
    renderPicker()

    const map = screen.getByRole('application', {
      name: 'خريطة موقع الأصل',
    })
    expect(document.documentElement.dir).toBe('rtl')
    expect(map).not.toHaveAttribute('dir')
    expect(map).toHaveClass('map-picker__canvas--unmirrored')
    expect(
      screen.getByRole('button', { name: 'استخدام الموقع الحالي (GPS)' }),
    ).toBeEnabled()

    const latitude = screen.getByLabelText(/^خط العرض/)
    const longitude = screen.getByLabelText(/^خط الطول/)
    expect(latitude).not.toHaveAttribute('dir')
    expect(longitude).not.toHaveAttribute('dir')
    expect(
      screen.getAllByText(
        'انقر على الخريطة لتحديد موقع الأصل داخل المملكة العربية السعودية',
      ),
    ).toHaveLength(2)

    clickMap(INSIDE)

    expect(screen.getByTestId('marker')).toHaveAttribute(
      'data-lat',
      String(INSIDE.lat),
    )
    expect(latitude).toHaveValue(INSIDE.lat)
    expect(longitude).toHaveValue(INSIDE.lng)
  })

  it('matches the DS-040 picker, coordinate readout, and alert style contract', () => {
    const mapPicker = cssRule('.map-picker')
    expect(mapPicker).toMatch(/height:\s*230px/)
    expect(mapPicker).toMatch(/background-color:\s*#eaf0f3/i)
    expect(mapPicker).toMatch(/border-radius:\s*var\(--radius-md\)/)
    expect(mapPicker).toMatch(/cursor:\s*crosshair/)

    const pickerHint = cssRule('.picker-hint')
    expect(pickerHint).toMatch(/inset-inline-start:\s*8px/)
    expect(pickerHint).toMatch(/top:\s*8px/)
    expect(pickerHint).toMatch(
      /background-color:\s*rgba\(255, 255, 255, 0\.92\)/,
    )
    expect(pickerHint).toMatch(/border-radius:\s*var\(--radius-sm\)/)
    expect(pickerHint).toMatch(/font-size:\s*11px/)
    expect(pickerHint).toMatch(/pointer-events:\s*none/)

    const pinMarker = cssRule('.pin-marker')
    expect(pinMarker).toMatch(/transform:\s*translate\(-50%, -100%\)/)
    expect(pinMarker).toMatch(/color:\s*var\(--color-primary-700\)/)

    const coordGrid = cssRule('.coord-grid')
    expect(coordGrid).toMatch(/grid-template-columns:\s*1fr 1fr/)
    expect(coordGrid).toMatch(/gap:\s*10px/)
    expect(coordGrid).toMatch(/margin-top:\s*10px/)

    const coordBox = cssRule('.coord-box')
    expect(coordBox).toMatch(/background-color:\s*var\(--color-neutral-50\)/)
    expect(coordBox).toMatch(/border-radius:\s*var\(--radius-md\)/)
    expect(coordBox).toMatch(/padding:\s*8px 10px/)
    expect(coordBox).toMatch(/font-size:\s*12px/)
    expect(coordBox).toMatch(/color:\s*var\(--color-text-muted\)/)

    const coordValue = cssRule('.coord-box strong')
    expect(coordValue).toMatch(/display:\s*block/)
    expect(coordValue).toMatch(/font-size:\s*13px/)
    expect(coordValue).toMatch(/font-variant-numeric:\s*tabular-nums/)

    expect(locationCss).toMatch(
      /\.nearby-warning\[data-slot='alert'\]\s*\{[^}]*border-color:\s*#f7dda6/,
    )
    const alertSurface = cssRule(".nearby-warning[data-slot='alert']")
    expect(alertSurface).toMatch(/column-gap:\s*10px/)
    expect(alertSurface).toMatch(/row-gap:\s*2px/)
    expect(alertSurface).toMatch(/padding:\s*10px 12px/)
    expect(alertSurface).toMatch(/border-radius:\s*var\(--radius-md\)/)
    expect(alertSurface).toMatch(/font-size:\s*12\.5px/)
    expect(locationCss).not.toMatch(/direction:\s*ltr/)
  })
})
