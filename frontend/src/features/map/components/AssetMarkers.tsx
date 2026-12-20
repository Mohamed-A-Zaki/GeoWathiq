import L from 'leaflet'
import { memo, useCallback, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { renderToStaticMarkup } from 'react-dom/server'
import { Marker } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import type { AssetMapPoint } from '@/features/assets'
import { cn } from '@/shared/lib/cn'
import { STATUS_MARKER_STYLES } from './status-marker'
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css'
import './map-markers.css'

/** Mirrors the `--map-marker-size` token (DS-032) for Leaflet's pixel API. */
const MARKER_SIZE = 28

function createMarkerIcon(
  status: AssetMapPoint['status'],
  selected: boolean,
): L.DivIcon {
  const { icon: Icon, markerModifierClassName } = STATUS_MARKER_STYLES[status]
  const svg = renderToStaticMarkup(<Icon aria-hidden="true" />)

  return L.divIcon({
    className: cn(
      'geo-map-marker',
      markerModifierClassName,
      selected && 'geo-map-marker--selected',
    ),
    html: `<span class="geo-map-marker__dot">${svg}</span>`,
    iconSize: [MARKER_SIZE, MARKER_SIZE],
    iconAnchor: [MARKER_SIZE / 2, MARKER_SIZE / 2],
  })
}

interface AssetMarkerProps {
  asset: AssetMapPoint
  selected: boolean
  onSelect: (asset: AssetMapPoint) => void
}

const AssetMarker = memo(function AssetMarker({
  asset,
  selected,
  onSelect,
}: AssetMarkerProps) {
  const { t } = useTranslation('map')
  const markerRef = useRef<L.Marker | null>(null)
  const elementRef = useRef<HTMLElement | null>(null)
  const keydownRef = useRef<((event: KeyboardEvent) => void) | null>(null)
  // Leaflet keeps its own DOM element, so the selected state and keyboard
  // activation are mirrored onto it after React renders (How step 4, DS-017).
  const icon = useMemo(
    () => createMarkerIcon(asset.status, selected),
    [asset.status, selected],
  )
  const label = t('marker.title', {
    number: asset.assetNumber,
    name: asset.name,
  })

  const detachElement = useCallback(() => {
    if (elementRef.current && keydownRef.current) {
      elementRef.current.removeEventListener('keydown', keydownRef.current)
    }

    elementRef.current = null
    keydownRef.current = null
  }, [])

  const attachElement = useCallback(() => {
    const element = markerRef.current?.getElement?.()

    if (!element) {
      return
    }

    if (elementRef.current !== element) {
      detachElement()
      elementRef.current = element
    }

    element.setAttribute('aria-label', label)
    element.setAttribute('aria-pressed', String(selected))

    if (keydownRef.current) {
      element.removeEventListener('keydown', keydownRef.current)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        onSelect(asset)
      }
    }

    keydownRef.current = handleKeyDown
    element.addEventListener('keydown', handleKeyDown)
  }, [asset, detachElement, label, onSelect, selected])

  useEffect(() => {
    attachElement()

    return detachElement
  }, [attachElement, detachElement])

  return (
    <Marker
      ref={markerRef}
      position={[asset.lat, asset.lng]}
      icon={icon}
      title={label}
      alt={label}
      keyboard
      eventHandlers={{
        add: attachElement,
        remove: detachElement,
        click: () => onSelect(asset),
      }}
    />
  )
})

export interface AssetMarkersProps {
  assets: AssetMapPoint[]
  selectedAssetId: string | null
  onSelectAsset: (asset: AssetMapPoint) => void
}

/**
 * Clustered status markers for the map feed. MarkerClusterGroup keeps the DOM
 * small at city zoom and expands to individual markers as the user zooms in
 * (How steps 1-2, TDR-015).
 */
export function AssetMarkers({
  assets,
  selectedAssetId,
  onSelectAsset,
}: AssetMarkersProps) {
  return (
    <MarkerClusterGroup chunkedLoading>
      {assets.map((asset) => (
        <AssetMarker
          key={asset.id}
          asset={asset}
          selected={asset.id === selectedAssetId}
          onSelect={onSelectAsset}
        />
      ))}
    </MarkerClusterGroup>
  )
}
