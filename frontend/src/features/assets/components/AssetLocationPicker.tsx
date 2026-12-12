import {
  Icon,
  type LeafletEvent,
  type LeafletMouseEvent,
  type Marker as LeafletMarker,
} from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import { TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { formatAssetNumber, formatNumber } from '@/shared/i18n/formatters'
import { useDebouncedValue } from '@/shared/lib/hooks/use-debounced-value'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { useNearbyAssets } from '../api/useNearbyAssets'
import type { AssetLocation } from '../types'

// Leaflet's default icon URLs do not survive bundling, so point them at the
// imported assets once (TDR-015).
Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

const RIYADH_CENTER: [number, number] = [24.7136, 46.6753]
const DEFAULT_ZOOM = 13
const NEARBY_DEBOUNCE_MS = 300
const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

function parseCoordinate(
  text: string,
  min: number,
  max: number,
): number | null {
  const trimmed = text.trim()

  if (trimmed === '') {
    return null
  }

  const parsed = Number(trimmed)

  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return null
  }

  return parsed
}

function samePoint(
  first: AssetLocation | null,
  second: AssetLocation | null,
): boolean {
  if (first === second) {
    return true
  }

  if (!first || !second) {
    return false
  }

  return first.lat === second.lat && first.lng === second.lng
}

interface MapClickHandlerProps {
  disabled: boolean
  onPick: (point: AssetLocation) => void
}

function MapClickHandler({ disabled, onPick }: MapClickHandlerProps) {
  useMapEvents({
    click(event: LeafletMouseEvent) {
      if (!disabled) {
        onPick({
          lat: event.latlng.lat,
          lng: event.latlng.lng,
        })
      }
    },
  })

  return null
}

interface MapAccessibilityProps {
  describedBy: string
  label: string
}

function MapAccessibility({ describedBy, label }: MapAccessibilityProps) {
  const map = useMap()

  useEffect(() => {
    const container = map.getContainer()
    container.setAttribute('role', 'application')
    container.setAttribute('aria-label', label)
    container.setAttribute('aria-describedby', describedBy)
  }, [describedBy, label, map])

  return null
}

interface NearbyAssetsWarningProps {
  excludeId?: string
  point: AssetLocation
}

function NearbyAssetsWarning({ excludeId, point }: NearbyAssetsWarningProps) {
  const { t } = useTranslation('assets')
  const nearby = useNearbyAssets({
    lat: point.lat,
    lng: point.lng,
    excludeId,
  })

  if (!nearby.data?.length) {
    return null
  }

  return (
    <Alert variant="warning">
      <TriangleAlert aria-hidden="true" />
      <AlertTitle>{t('location.nearby.title')}</AlertTitle>
      <AlertDescription>
        <p>{t('location.nearby.description')}</p>
        <ul className="list-disc ps-5">
          {nearby.data.map((asset) => (
            <li
              key={asset.id}
              className="flex flex-wrap items-baseline gap-x-2"
            >
              <span dir="ltr" className="font-mono">
                {formatAssetNumber(asset.assetNumber)}
              </span>
              <span>{asset.name}</span>
              <span>
                {t('location.nearby.distance', {
                  distance: formatNumber(asset.distanceMeters, {
                    maximumFractionDigits: 1,
                  }),
                })}
              </span>
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}

export interface AssetLocationPickerProps {
  value: AssetLocation | null
  onChange: (value: AssetLocation | null) => void
  excludeId?: string
  error?: string
  disabled?: boolean
}

/**
 * Controlled location field for the asset form (PRD-033): a pin the admin can
 * place or drag, coordinate inputs as a keyboard fallback, and a non-blocking
 * warning for existing assets within 50 metres (PRD-034).
 */
export function AssetLocationPicker({
  value,
  onChange,
  excludeId,
  error,
  disabled = false,
}: AssetLocationPickerProps) {
  const { t } = useTranslation('assets')
  const fieldId = useId()
  const labelId = `${fieldId}-label`
  const helpId = `${fieldId}-help`
  const errorId = `${fieldId}-error`
  const latitudeId = `${fieldId}-latitude`
  const longitudeId = `${fieldId}-longitude`

  const [latitudeText, setLatitudeText] = useState(
    value ? String(value.lat) : '',
  )
  const [longitudeText, setLongitudeText] = useState(
    value ? String(value.lng) : '',
  )
  const lastInputEmitted = useRef<AssetLocation | null>(null)

  const emit = useCallback(
    (nextValue: AssetLocation | null) => {
      onChange(nextValue)
    },
    [onChange],
  )

  // Keep the text inputs in sync with map-originated and external changes
  // (initial edit data, a click, or a drag), but never overwrite what the
  // admin typed into the coordinate inputs.
  useEffect(() => {
    if (samePoint(lastInputEmitted.current, value)) {
      return
    }

    setLatitudeText(value ? String(value.lat) : '')
    setLongitudeText(value ? String(value.lng) : '')
  }, [value])

  const debouncedValue = useDebouncedValue(value, NEARBY_DEBOUNCE_MS)
  const nearbyPoint = value ? debouncedValue : null

  const latitude = parseCoordinate(latitudeText, -90, 90)
  const longitude = parseCoordinate(longitudeText, -180, 180)
  const latitudeInvalid = latitudeText.trim() !== '' && latitude === null
  const longitudeInvalid = longitudeText.trim() !== '' && longitude === null
  const coordinateMessage = latitudeInvalid || longitudeInvalid
  const message = coordinateMessage ? t('location.invalidCoordinates') : error
  const describedBy = message ? `${helpId} ${errorId}` : helpId

  function updateFromInputs(
    nextLatitudeText: string,
    nextLongitudeText: string,
  ) {
    const nextLatitude = parseCoordinate(nextLatitudeText, -90, 90)
    const nextLongitude = parseCoordinate(nextLongitudeText, -180, 180)
    const nextValue =
      nextLatitude !== null && nextLongitude !== null
        ? { lat: nextLatitude, lng: nextLongitude }
        : null

    lastInputEmitted.current = nextValue
    emit(nextValue)
  }

  function handleLatitudeChange(event: ChangeEvent<HTMLInputElement>) {
    const nextText = event.target.value
    setLatitudeText(nextText)
    updateFromInputs(nextText, longitudeText)
  }

  function handleLongitudeChange(event: ChangeEvent<HTMLInputElement>) {
    const nextText = event.target.value
    setLongitudeText(nextText)
    updateFromInputs(latitudeText, nextText)
  }

  function handleMapPick(point: AssetLocation) {
    emit(point)
  }

  function handleMarkerDragEnd(event: LeafletEvent) {
    const marker = event.target as LeafletMarker
    const { lat, lng } = marker.getLatLng()
    emit({ lat, lng })
  }

  function handleClear() {
    setLatitudeText('')
    setLongitudeText('')
    emit(null)
  }

  const hasValue = value !== null
  const hasInput = latitudeText.trim() !== '' || longitudeText.trim() !== ''
  const center: [number, number] = value
    ? [value.lat, value.lng]
    : RIYADH_CENTER

  return (
    <div role="group" aria-labelledby={labelId} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={labelId} className="text-sm font-medium">
          {t('location.label')}{' '}
          <span
            aria-hidden="true"
            className="text-[var(--color-status-out-fg)]"
          >
            *
          </span>
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || (!hasValue && !hasInput)}
          onClick={handleClear}
        >
          {t('location.clear')}
        </Button>
      </div>

      <div className="overflow-hidden rounded-[var(--input-radius)] border border-[var(--input-border)]">
        <MapContainer
          center={center}
          zoom={DEFAULT_ZOOM}
          scrollWheelZoom
          className={`h-72 w-full ${disabled ? 'pointer-events-none opacity-60' : ''}`}
        >
          <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
          <MapClickHandler disabled={disabled} onPick={handleMapPick} />
          <MapAccessibility
            describedBy={describedBy}
            label={t('location.mapLabel')}
          />
          {value ? (
            <Marker
              position={[value.lat, value.lng]}
              draggable={!disabled}
              eventHandlers={{ dragend: handleMarkerDragEnd }}
            />
          ) : null}
        </MapContainer>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor={latitudeId}>{t('location.latitude')}</Label>
          <Input
            id={latitudeId}
            type="number"
            inputMode="decimal"
            step="any"
            min={-90}
            max={90}
            value={latitudeText}
            placeholder={t('location.latitudePlaceholder')}
            autoComplete="off"
            disabled={disabled}
            required
            aria-required="true"
            aria-invalid={message ? true : undefined}
            aria-describedby={describedBy}
            onChange={handleLatitudeChange}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={longitudeId}>{t('location.longitude')}</Label>
          <Input
            id={longitudeId}
            type="number"
            inputMode="decimal"
            step="any"
            min={-180}
            max={180}
            value={longitudeText}
            placeholder={t('location.longitudePlaceholder')}
            autoComplete="off"
            disabled={disabled}
            required
            aria-required="true"
            aria-invalid={message ? true : undefined}
            aria-describedby={describedBy}
            onChange={handleLongitudeChange}
          />
        </div>
      </div>

      <p id={helpId} className="text-sm text-muted-foreground">
        {t('location.help')}
      </p>
      {message ? (
        <p
          id={errorId}
          role="alert"
          className="text-sm text-[var(--color-status-out-fg)]"
        >
          {message}
        </p>
      ) : null}

      {nearbyPoint ? (
        <NearbyAssetsWarning excludeId={excludeId} point={nearbyPoint} />
      ) : null}
    </div>
  )
}
