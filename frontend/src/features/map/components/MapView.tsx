import 'leaflet/dist/leaflet.css'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AttributionControl,
  MapContainer,
  TileLayer,
  useMap,
  ZoomControl,
} from 'react-leaflet'
import type { AssetMapPoint } from '@/features/assets'
import { getCurrentLanguage } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { AssetMarkers } from './AssetMarkers'

const RIYADH_CENTER: [number, number] = [24.7136, 46.6753]
const CITY_ZOOM = 11
const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

type TileStatus = 'loading' | 'ready' | 'error'

interface MapAccessibilityProps {
  describedBy: string
  label: string
}

/**
 * Makes the Leaflet container keyboard-focusable and announced, and keeps the
 * geographic content LTR so tiles never mirror in RTL (DS-016, DS-018).
 */
function MapAccessibility({ describedBy, label }: MapAccessibilityProps) {
  const map = useMap()

  useEffect(() => {
    const container = map.getContainer()
    container.setAttribute('role', 'application')
    container.setAttribute('aria-label', label)
    container.setAttribute('aria-describedby', describedBy)
    container.setAttribute('tabindex', '0')
    container.setAttribute('dir', 'ltr')
  }, [describedBy, label, map])

  return null
}

interface MapMessageProps {
  children: ReactNode
  interactive?: boolean
}

/** Non-blocking map-level notice that keeps the tile layer usable. */
function MapMessage({ children, interactive = false }: MapMessageProps) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
      <div
        className={cn(
          'max-w-sm rounded-[var(--radius-sm)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-3 text-center text-sm text-[var(--color-text-secondary)] shadow-[var(--shadow-md)]',
          interactive && 'pointer-events-auto',
        )}
      >
        {children}
      </div>
    </div>
  )
}

export interface MapViewProps {
  /** Id of the status legend the map is described by. */
  describedBy: string
  assets: AssetMapPoint[]
  assetsLoading: boolean
  assetsError: boolean
  onRetryAssets: () => void
  hasActiveFilters: boolean
  onClearFilters: () => void
  selectedAssetId: string | null
  onSelectAsset: (asset: AssetMapPoint) => void
}

/**
 * Read-only Leaflet + OpenStreetMap viewport for the map page (TDR-015,
 * PRD-024, PRD-026). It renders the clustered status markers for the filtered
 * feed and keeps the tile layer usable when the filters match nothing.
 */
export function MapView({
  describedBy,
  assets,
  assetsLoading,
  assetsError,
  onRetryAssets,
  hasActiveFilters,
  onClearFilters,
  selectedAssetId,
  onSelectAsset,
}: MapViewProps) {
  const { t } = useTranslation('map')
  const isRtl = getCurrentLanguage() === 'ar'
  const [tileStatus, setTileStatus] = useState<TileStatus>('loading')

  // Logical positions: zoom on the inline-start side and the attribution on
  // the inline-end side (DS-016, DS-018).
  const zoomPosition = isRtl ? 'topright' : 'topleft'
  const attributionPosition = isRtl ? 'bottomleft' : 'bottomright'

  return (
    <>
      <MapContainer
        center={RIYADH_CENTER}
        zoom={CITY_ZOOM}
        zoomControl={false}
        attributionControl={false}
        scrollWheelZoom
        className="isolate h-full w-full bg-[var(--color-surface-muted)]"
      >
        <TileLayer
          attribution={OSM_ATTRIBUTION}
          url={OSM_TILE_URL}
          eventHandlers={{
            loading: () => setTileStatus('loading'),
            load: () =>
              setTileStatus((current) =>
                current === 'error' ? 'error' : 'ready',
              ),
            tileerror: () => setTileStatus('error'),
          }}
        />
        <ZoomControl position={zoomPosition} />
        <AttributionControl position={attributionPosition} />
        {assets.length > 0 ? (
          <AssetMarkers
            assets={assets}
            selectedAssetId={selectedAssetId}
            onSelectAsset={onSelectAsset}
          />
        ) : null}
        <MapAccessibility describedBy={describedBy} label={t('mapLabel')} />
      </MapContainer>

      {assetsError ? (
        <MapMessage interactive>
          <p role="alert">{t('assets.error')}</p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="mt-3"
            onClick={onRetryAssets}
          >
            {t('assets.retry')}
          </Button>
        </MapMessage>
      ) : assetsLoading ? (
        <MapMessage>
          <p role="status">{t('assets.loading')}</p>
        </MapMessage>
      ) : assets.length === 0 ? (
        <MapMessage interactive={hasActiveFilters}>
          {hasActiveFilters ? (
            <>
              <p role="status">{t('filters.empty')}</p>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="mt-3"
                onClick={onClearFilters}
              >
                {t('filters.clearFilters')}
              </Button>
            </>
          ) : (
            <p role="status">{t('assets.empty')}</p>
          )}
        </MapMessage>
      ) : null}

      {tileStatus !== 'ready' ? (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center p-2">
          {tileStatus === 'error' ? (
            <p
              role="alert"
              className="max-w-md rounded-[var(--radius-sm)] border border-[var(--color-status-maintenance-fg)] bg-[var(--color-status-maintenance-bg)] px-3 py-2 text-sm text-[var(--color-status-maintenance-fg)] shadow-[var(--shadow-sm)]"
            >
              {t('tiles.error')}
            </p>
          ) : (
            <p
              role="status"
              className="rounded-[var(--radius-sm)] border bg-[var(--color-surface-default)] px-3 py-1.5 text-sm text-[var(--color-text-secondary)] shadow-[var(--shadow-sm)]"
            >
              {t('tiles.loading')}
            </p>
          )}
        </div>
      ) : null}
    </>
  )
}
