import type { FitBoundsOptions } from 'leaflet'
import { useEffect, useId } from 'react'
import { useTranslation } from 'react-i18next'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import type { AssetMapPoint } from '@/features/assets'
import { KSA_INITIAL_BOUNDS, loadMapConfig } from '@/shared/config/map'
import { cn } from '@/shared/lib/cn'
import { MapLegend } from './MapLegend'
import { MarkerLayer } from './MarkerLayer'

const KSA_BOUNDS_OPTIONS: FitBoundsOptions = { padding: [24, 24] }

interface MapRegionProps {
  describedBy: string
  label: string
}

/** Labels the Leaflet container as a keyboard-focusable region (DS-017). */
function MapRegion({ describedBy, label }: MapRegionProps) {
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

export interface MapCanvasProps {
  assets: readonly AssetMapPoint[]
  onSelect: (assetId: string) => void
  /** Highlighted marker id; supplied by the Map page selection state. */
  selectedAssetId?: string | null
  className?: string
}

/**
 * Reusable read-only Leaflet map canvas (How step 3, TDR-015, PRD-024). It
 * loads tiles only from validated runtime configuration, opens on the KSA
 * bounds, renders clustered status markers, keeps an always-visible legend,
 * and explicitly opts the geographic surface out of RTL mirroring without
 * hard-coding `dir="ltr"` (DS-031).
 */
export function MapCanvas({
  assets,
  onSelect,
  selectedAssetId = null,
  className,
}: MapCanvasProps) {
  const { t } = useTranslation('map')
  const legendId = useId()
  const config = loadMapConfig()

  return (
    <div className={cn('geo-map-canvas-shell', className)}>
      <MapContainer
        bounds={KSA_INITIAL_BOUNDS}
        boundsOptions={KSA_BOUNDS_OPTIONS}
        className="geo-map-canvas geo-map-canvas--unmirrored"
        zoomControl
        attributionControl
      >
        <TileLayer url={config.tileUrl} attribution={config.tileAttribution} />
        <MarkerLayer
          assets={assets}
          onSelect={onSelect}
          selectedAssetId={selectedAssetId}
        />
        <MapRegion describedBy={legendId} label={t('mapLabel')} />
      </MapContainer>
      <MapLegend id={legendId} className="geo-map-legend--overlay" />
    </div>
  )
}
