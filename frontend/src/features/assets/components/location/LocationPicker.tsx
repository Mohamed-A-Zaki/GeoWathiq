import {
  divIcon,
  type FitBoundsOptions,
  type LeafletEvent,
  type LeafletMouseEvent,
  type Marker as LeafletMarker,
} from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Info, LocateFixed, MapPin } from 'lucide-react'
import {
  createElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import type { ChangeEvent } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { useTranslation } from 'react-i18next'
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { env } from '@/shared/config/env'
import { KSA_INITIAL_BOUNDS } from '@/shared/config/map'
import { formatNumber } from '@/shared/i18n/formatters'
import { Alert, AlertDescription } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { RequiredMark } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { getAssetLocationError } from '@/shared/validation'
import type { LocationValidationErrorCode } from '@/shared/validation'
import type { AssetLocation } from '../../types'
import './location-picker.css'

const PIN_ICON = divIcon({
  className: 'location-picker__pin-icon',
  html: `<span class="pin-marker" aria-hidden="true">${renderToStaticMarkup(
    createElement(MapPin, { 'aria-hidden': true, strokeWidth: 1.8 }),
  )}</span>`,
  iconSize: [30, 30],
  iconAnchor: [15, 30],
})

const DEFAULT_ZOOM = 12
const KSA_BOUNDS_OPTIONS: FitBoundsOptions = { padding: [16, 16] }
const GPS_TIMEOUT_MS = 10_000
const GEOLOCATION_PERMISSION_DENIED = 1
const GEOLOCATION_TIMEOUT = 3

type GpsNotice = 'denied' | 'unavailable' | 'timeout'

interface ValidationResult {
  code: LocationValidationErrorCode | null
  point: AssetLocation | null
}

function readCoordinate(text: string): number | undefined {
  const trimmed = text.trim()

  if (trimmed === '') {
    return undefined
  }

  const parsed = Number(trimmed)

  return Number.isFinite(parsed) ? parsed : Number.NaN
}

function validateCoordinates(
  latitudeText: string,
  longitudeText: string,
): ValidationResult {
  const latitude = readCoordinate(latitudeText)
  const longitude = readCoordinate(longitudeText)
  const code = getAssetLocationError({ latitude, longitude })

  if (code !== null) {
    return { code, point: null }
  }

  return {
    code: null,
    point: { lat: latitude as number, lng: longitude as number },
  }
}

function isValidLocation(value: AssetLocation | null): value is AssetLocation {
  return (
    value !== null &&
    getAssetLocationError({
      latitude: value.lat,
      longitude: value.lng,
    }) === null
  )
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
        onPick({ lat: event.latlng.lat, lng: event.latlng.lng })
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
    container.setAttribute('tabindex', '0')
  }, [describedBy, label, map])

  return null
}

export interface LocationPickerProps {
  value: AssetLocation | null
  onChange: (value: AssetLocation | null) => void
  error?: string
  disabled?: boolean
}

/**
 * Controlled asset location picker (PRD-021, PRD-033, DS-040): a Leaflet pin
 * placed by clicking the map, dragging the pin, typing coordinates, or using
 * device GPS. Coordinates are validated against the shared Saudi Arabia
 * boundary and finite-number checks; the component never geocodes addresses
 * and never saves by itself.
 */
export function LocationPicker({
  value,
  onChange,
  error,
  disabled = false,
}: LocationPickerProps) {
  const { t } = useTranslation('assets-location')
  const fieldId = useId()
  const labelId = `${fieldId}-label`
  const helpId = `${fieldId}-help`
  const errorId = `${fieldId}-error`
  const latitudeId = `${fieldId}-latitude`
  const longitudeId = `${fieldId}-longitude`

  const validValue = isValidLocation(value) ? value : null
  const invalidExternalValue = value !== null && validValue === null
  const [latitudeText, setLatitudeText] = useState(
    value && Number.isFinite(value.lat) ? String(value.lat) : '',
  )
  const [longitudeText, setLongitudeText] = useState(
    value && Number.isFinite(value.lng) ? String(value.lng) : '',
  )
  const [touched, setTouched] = useState(invalidExternalValue)
  const [gpsNotice, setGpsNotice] = useState<GpsNotice | null>(null)
  const [gpsPending, setGpsPending] = useState(false)
  const lastEmittedRef = useRef<AssetLocation | null>(validValue)

  const emit = useCallback(
    (nextValue: AssetLocation | null) => {
      onChange(nextValue)
    },
    [onChange],
  )

  // Keep the text inputs in sync with map, GPS, and external value changes,
  // without overwriting text typed or placed locally during the round trip.
  useEffect(() => {
    if (samePoint(lastEmittedRef.current, value)) {
      return
    }

    setLatitudeText(
      value && Number.isFinite(value.lat) ? String(value.lat) : '',
    )
    setLongitudeText(
      value && Number.isFinite(value.lng) ? String(value.lng) : '',
    )
    lastEmittedRef.current = value
  }, [value])

  const validation = invalidExternalValue
    ? {
        code: getAssetLocationError({
          latitude: value.lat,
          longitude: value.lng,
        }),
        point: null,
      }
    : validateCoordinates(latitudeText, longitudeText)
  const internalMessage =
    touched && validation.code ? t(`location.errors.${validation.code}`) : null
  const message = internalMessage ?? error ?? null
  const describedBy = message ? `${helpId} ${errorId}` : helpId

  function commitInvalid() {
    lastEmittedRef.current = null
    setGpsNotice(null)

    if (value !== null) {
      emit(null)
    }
  }

  function applyTexts(nextLatitudeText: string, nextLongitudeText: string) {
    setLatitudeText(nextLatitudeText)
    setLongitudeText(nextLongitudeText)
    setTouched(true)
    setGpsNotice(null)

    const result = validateCoordinates(nextLatitudeText, nextLongitudeText)

    if (result.code === null && result.point) {
      lastEmittedRef.current = result.point
      emit(result.point)
      return
    }

    commitInvalid()
  }

  function applyPoint(point: AssetLocation) {
    applyTexts(String(point.lat), String(point.lng))
  }

  function handleLatitudeChange(event: ChangeEvent<HTMLInputElement>) {
    applyTexts(event.target.value, longitudeText)
  }

  function handleLongitudeChange(event: ChangeEvent<HTMLInputElement>) {
    applyTexts(latitudeText, event.target.value)
  }

  function handleMapPick(point: AssetLocation) {
    applyPoint(point)
  }

  function handleMarkerDragEnd(event: LeafletEvent) {
    const marker = event.target as LeafletMarker
    const { lat, lng } = marker.getLatLng()
    applyPoint({ lat, lng })
  }

  function handleUseGps() {
    if (disabled || gpsPending) {
      return
    }

    setGpsNotice(null)
    const geolocation =
      typeof navigator === 'undefined' ? undefined : navigator.geolocation

    if (!geolocation || typeof geolocation.getCurrentPosition !== 'function') {
      setGpsNotice('unavailable')
      return
    }

    setGpsPending(true)

    try {
      geolocation.getCurrentPosition(
        (position) => {
          setGpsPending(false)
          const { latitude, longitude } = position.coords

          if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            setLatitudeText('')
            setLongitudeText('')
            setTouched(true)
            commitInvalid()
            setGpsNotice('unavailable')
            return
          }

          applyPoint({ lat: latitude, lng: longitude })
        },
        (positionError) => {
          setGpsPending(false)

          if (positionError.code === GEOLOCATION_PERMISSION_DENIED) {
            setGpsNotice('denied')
          } else if (positionError.code === GEOLOCATION_TIMEOUT) {
            setGpsNotice('timeout')
          } else {
            setGpsNotice('unavailable')
          }
        },
        {
          enableHighAccuracy: true,
          timeout: GPS_TIMEOUT_MS,
          maximumAge: 0,
        },
      )
    } catch {
      setGpsPending(false)
      setGpsNotice('unavailable')
    }
  }

  const initialView = validValue
    ? {
        center: [validValue.lat, validValue.lng] as [number, number],
        zoom: DEFAULT_ZOOM,
      }
    : { bounds: KSA_INITIAL_BOUNDS, boundsOptions: KSA_BOUNDS_OPTIONS }
  const gpsButtonLabel = gpsPending
    ? t('location.gps.locating')
    : t('location.gps.use')

  return (
    <div role="group" aria-labelledby={labelId} className="location-picker">
      <div className="location-picker__header">
        <p id={labelId} className="location-picker__title">
          <MapPin aria-hidden="true" strokeWidth={1.8} />
          <span>{t('location.title')}</span>
          <RequiredMark />
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || gpsPending}
          aria-busy={gpsPending || undefined}
          onClick={handleUseGps}
        >
          <LocateFixed aria-hidden="true" strokeWidth={1.8} />
          {gpsButtonLabel}
        </Button>
      </div>

      <p id={helpId} className="location-picker__help">
        {t('location.hint')}
      </p>

      <div className="map-picker">
        <MapContainer
          {...initialView}
          scrollWheelZoom
          className="map-picker__canvas map-picker__canvas--unmirrored"
        >
          <TileLayer attribution={env.tileAttribution} url={env.tileUrl} />
          <MapClickHandler disabled={disabled} onPick={handleMapPick} />
          <MapAccessibility
            describedBy={describedBy}
            label={t('location.mapLabel')}
          />
          {validValue ? (
            <Marker
              position={[validValue.lat, validValue.lng]}
              icon={PIN_ICON}
              draggable={!disabled}
              eventHandlers={{ dragend: handleMarkerDragEnd }}
            />
          ) : null}
        </MapContainer>
        <div className="picker-hint" aria-hidden="true">
          {t('location.hint')}
        </div>
      </div>

      <div className="coord-grid">
        <div className="location-picker__field">
          <Label htmlFor={latitudeId}>
            {t('location.latitude')} <RequiredMark />
          </Label>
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
        <div className="location-picker__field">
          <Label htmlFor={longitudeId}>
            {t('location.longitude')} <RequiredMark />
          </Label>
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

      <div className="coord-grid">
        <div className="coord-box">
          {t('location.latitude')}
          <strong data-testid="latitude-readout">
            {validValue
              ? formatNumber(validValue.lat, {
                  minimumFractionDigits: 5,
                  maximumFractionDigits: 5,
                })
              : t('location.emptyValue')}
          </strong>
        </div>
        <div className="coord-box">
          {t('location.longitude')}
          <strong data-testid="longitude-readout">
            {validValue
              ? formatNumber(validValue.lng, {
                  minimumFractionDigits: 5,
                  maximumFractionDigits: 5,
                })
              : t('location.emptyValue')}
          </strong>
        </div>
      </div>

      {gpsNotice ? (
        <Alert variant="info" role="status" className="location-picker__notice">
          <Info aria-hidden="true" />
          <AlertDescription>{t(`location.gps.${gpsNotice}`)}</AlertDescription>
        </Alert>
      ) : null}

      {message ? (
        <p id={errorId} role="alert" className="location-picker__error">
          {message}
        </p>
      ) : null}
    </div>
  )
}
