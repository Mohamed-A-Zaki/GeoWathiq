import { divIcon } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin } from 'lucide-react'
import { createElement, useEffect } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { useTranslation } from 'react-i18next'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import { env } from '@/shared/config/env'
import { formatNumber } from '@/shared/i18n/formatters'
import type { AssetLocation } from '../../types'
import '../location/location-picker.css'
import './asset-details.css'

const PIN_ICON = divIcon({
  className: 'location-picker__pin-icon',
  html: `<span class="pin-marker" aria-hidden="true">${renderToStaticMarkup(
    createElement(MapPin, { 'aria-hidden': true, strokeWidth: 1.8 }),
  )}</span>`,
  iconSize: [30, 30],
  iconAnchor: [15, 30],
})

const DEFAULT_ZOOM = 12

function MapAccessibility({ label }: { label: string }) {
  const map = useMap()

  useEffect(() => {
    const container = map.getContainer()
    container.setAttribute('role', 'application')
    container.setAttribute('aria-label', label)
    container.setAttribute('tabindex', '0')
  }, [label, map])

  return null
}

export interface AssetLocationMapProps {
  location: AssetLocation
}

/**
 * Read-only asset location map (TASK-055, DS-045). Shows the fixed asset pin
 * at the stored coordinates with pan/zoom only: no click or drag handler, no
 * crosshair picker, no GPS shortcut, no coordinate inputs, and no nearby
 * warning. Coordinate readouts are plain labels and values.
 */
export function AssetLocationMap({ location }: AssetLocationMapProps) {
  const { t } = useTranslation('asset-details')

  return (
    <>
      <div className="map-picker asset-details__map">
        <MapContainer
          center={[location.lat, location.lng]}
          zoom={DEFAULT_ZOOM}
          scrollWheelZoom
          className="map-picker__canvas map-picker__canvas--unmirrored"
        >
          <TileLayer attribution={env.tileAttribution} url={env.tileUrl} />
          <Marker
            position={[location.lat, location.lng]}
            icon={PIN_ICON}
            draggable={false}
          />
          <MapAccessibility label={t('location.mapLabel')} />
        </MapContainer>
      </div>

      <div className="coord-grid">
        <div className="coord-box">
          {t('fields.latitude')}
          <strong data-testid="asset-latitude-readout">
            {formatNumber(location.lat, {
              minimumFractionDigits: 5,
              maximumFractionDigits: 5,
            })}
          </strong>
        </div>
        <div className="coord-box">
          {t('fields.longitude')}
          <strong data-testid="asset-longitude-readout">
            {formatNumber(location.lng, {
              minimumFractionDigits: 5,
              maximumFractionDigits: 5,
            })}
          </strong>
        </div>
      </div>
    </>
  )
}
