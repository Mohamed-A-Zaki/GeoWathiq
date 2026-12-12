import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { useNearbyAssets } from '../api/useNearbyAssets'
import type { AssetLocation, NearbyAsset } from '../types'
import {
  AssetLocationPicker,
  type AssetLocationPickerProps,
} from './AssetLocationPicker'

const mapEvents = vi.hoisted(() => ({
  click: undefined as
    ((event: { latlng: { lat: number; lng: number } }) => void) | undefined,
}))

vi.mock('react-leaflet', () => ({
  MapContainer: ({
    children,
    className,
    center,
  }: {
    children?: ReactNode
    className?: string
    center?: [number, number]
  }) => (
    <div
      data-testid="map"
      data-center={JSON.stringify(center)}
      className={className}
    >
      {children}
    </div>
  ),
  TileLayer: () => null,
  Marker: ({
    position,
    eventHandlers,
  }: {
    position: [number, number]
    eventHandlers?: { dragend?: (event: unknown) => void }
  }) => (
    <button
      type="button"
      data-testid="marker"
      data-lat={position[0]}
      data-lng={position[1]}
      onClick={() =>
        eventHandlers?.dragend?.({
          target: {
            getLatLng: () => ({ lat: 25.1, lng: 47.2 }),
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
    mapEvents.click = handlers.click
    return null
  },
  useMap: () => ({
    getContainer: () => document.createElement('div'),
  }),
}))

vi.mock('../api/useNearbyAssets', () => ({
  useNearbyAssets: vi.fn(),
}))

const NEARBY_ASSET: NearbyAsset = {
  id: '0192f3a4-1111-7000-8000-000000000001',
  assetNumber: 'AST-000001',
  name: 'Street light 12',
  status: 'good',
  distanceMeters: 12.5,
}

function mockNearby(items: NearbyAsset[]) {
  vi.mocked(useNearbyAssets).mockReturnValue({
    data: items,
    isPending: false,
    isError: false,
  } as unknown as ReturnType<typeof useNearbyAssets>)
}

interface StatefulPickerProps {
  initialValue?: AssetLocation | null
  excludeId?: string
  error?: string
  disabled?: boolean
  onChange?: (value: AssetLocation | null) => void
}

function StatefulPicker({
  initialValue = null,
  excludeId,
  error,
  disabled,
  onChange,
}: StatefulPickerProps) {
  const [value, setValue] = useState<AssetLocation | null>(initialValue)

  function handleChange(nextValue: AssetLocation | null) {
    setValue(nextValue)
    onChange?.(nextValue)
  }

  return (
    <I18nextProvider i18n={i18n}>
      <AssetLocationPicker
        value={value}
        onChange={handleChange}
        excludeId={excludeId}
        error={error}
        disabled={disabled}
      />
    </I18nextProvider>
  )
}

function renderStateful(props: StatefulPickerProps = {}) {
  return render(<StatefulPicker {...props} />)
}

function SaveHarness() {
  const [value, setValue] = useState<AssetLocation | null>(null)

  return (
    <I18nextProvider i18n={i18n}>
      <AssetLocationPicker
        value={value}
        onChange={setValue}
        excludeId="asset-1"
      />
      <button type="button" disabled={!value}>
        Save
      </button>
    </I18nextProvider>
  )
}

function RequiredFormHarness() {
  const [value, setValue] = useState<AssetLocation | null>(null)
  const [error, setError] = useState<string>()

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()

        if (!value) {
          setError(i18n.t('location.required', { ns: 'assets' }))
        }
      }}
    >
      <AssetLocationPicker value={value} onChange={setValue} error={error} />
      <button type="submit">Submit</button>
    </form>
  )
}

describe('AssetLocationPicker', () => {
  beforeEach(async () => {
    vi.resetAllMocks()
    mockNearby([])
    await i18n.changeLanguage('en')
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('sets a marker when the map is clicked', () => {
    renderStateful()

    expect(screen.queryByTestId('marker')).not.toBeInTheDocument()

    act(() => {
      mapEvents.click?.({ latlng: { lat: 24.7, lng: 46.6 } })
    })

    expect(screen.getByTestId('marker')).toHaveAttribute('data-lat', '24.7')
    expect(screen.getByTestId('marker')).toHaveAttribute('data-lng', '46.6')
  })

  it('updates to the final position when the marker is dragged', () => {
    renderStateful({ initialValue: { lat: 24.7, lng: 46.6 } })

    fireEvent.click(screen.getByTestId('marker'))

    expect(screen.getByTestId('marker')).toHaveAttribute('data-lat', '25.1')
    expect(screen.getByTestId('marker')).toHaveAttribute('data-lng', '47.2')
    expect(screen.getByLabelText('Latitude')).toHaveValue(25.1)
    expect(screen.getByLabelText('Longitude')).toHaveValue(47.2)
  })

  it('moves the marker when the coordinate inputs change', () => {
    renderStateful()

    fireEvent.change(screen.getByLabelText('Latitude'), {
      target: { value: '24.8' },
    })
    expect(screen.queryByTestId('marker')).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Longitude'), {
      target: { value: '46.7' },
    })

    expect(screen.getByTestId('marker')).toHaveAttribute('data-lat', '24.8')
    expect(screen.getByTestId('marker')).toHaveAttribute('data-lng', '46.7')
  })

  it('clears the marker and both coordinate inputs', () => {
    renderStateful({ initialValue: { lat: 24.8, lng: 46.7 } })

    fireEvent.click(screen.getByRole('button', { name: 'Clear location' }))

    expect(screen.queryByTestId('marker')).not.toBeInTheDocument()
    expect((screen.getByLabelText('Latitude') as HTMLInputElement).value).toBe(
      '',
    )
    expect((screen.getByLabelText('Longitude') as HTMLInputElement).value).toBe(
      '',
    )
  })

  it('starts over Riyadh when empty and centers on the value when editing', () => {
    const { unmount } = renderStateful()

    expect(
      JSON.parse(screen.getByTestId('map').getAttribute('data-center') ?? ''),
    ).toEqual([24.7136, 46.6753])

    unmount()

    renderStateful({ initialValue: { lat: 24.8, lng: 46.7 } })

    expect(
      JSON.parse(screen.getByTestId('map').getAttribute('data-center') ?? ''),
    ).toEqual([24.8, 46.7])
  })

  it('warns about nearby assets after the debounce without blocking save', () => {
    vi.useFakeTimers()
    mockNearby([NEARBY_ASSET])

    render(<SaveHarness />)

    act(() => {
      mapEvents.click?.({ latlng: { lat: 24.7, lng: 46.6 } })
    })

    expect(screen.queryByText('Nearby assets')).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(300)
    })

    expect(screen.getByText('Nearby assets')).toBeInTheDocument()
    expect(screen.getByText('AST-000001')).toHaveAttribute('dir', 'ltr')
    expect(screen.getByText('Street light 12')).toBeInTheDocument()
    expect(useNearbyAssets).toHaveBeenCalledWith({
      lat: 24.7,
      lng: 46.6,
      excludeId: 'asset-1',
    })
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })

  it('shows no warning when no asset is within 50 metres', () => {
    mockNearby([])

    renderStateful({ initialValue: { lat: 24.7, lng: 46.6 } })

    expect(screen.queryByText('Nearby assets')).not.toBeInTheDocument()
  })

  it('reports a missing location as required when the form is validated', () => {
    render(
      <I18nextProvider i18n={i18n}>
        <RequiredFormHarness />
      </I18nextProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    expect(screen.getByText('Location is required.')).toBeInTheDocument()
  })

  it('renders the error passed by the form', () => {
    const props: AssetLocationPickerProps = {
      value: null,
      onChange: vi.fn(),
      error: 'Location is required.',
    }

    render(
      <I18nextProvider i18n={i18n}>
        <AssetLocationPicker {...props} />
      </I18nextProvider>,
    )

    expect(screen.getByText('Location is required.')).toBeInTheDocument()
    expect(screen.getByLabelText('Latitude')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })
})
