import { Component, type ReactNode } from 'react'
import { Funnel, Loader2, RefreshCw, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AssetMapPoint } from '@/features/assets'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { MapCanvas } from './MapCanvas'

interface MapErrorBoundaryProps {
  fallback: ReactNode
  children: ReactNode
}

interface MapErrorBoundaryState {
  failed: boolean
}

/**
 * Contains map configuration failures (for example a missing tile URL) so the
 * page can show a localized message instead of crashing inside the shell.
 */
class MapErrorBoundary extends Component<
  MapErrorBoundaryProps,
  MapErrorBoundaryState
> {
  state: MapErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): MapErrorBoundaryState {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export interface MapViewProps {
  assets: readonly AssetMapPoint[]
  selectedAssetId: string | null
  onSelect: (assetId: string) => void
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  hasActiveFilters: boolean
  onClearFilters: () => void
}

/**
 * Map page canvas card (TASK-019 How steps 4-6, DS-040): the reusable read-only
 * `MapCanvas` with its always-visible legend, the asset count badge, and
 * loading, empty-filter, and retryable error overlays that keep the map and
 * its controls usable.
 */
export function MapView({
  assets,
  selectedAssetId,
  onSelect,
  isLoading,
  isError,
  onRetry,
  hasActiveFilters,
  onClearFilters,
}: MapViewProps) {
  const { t } = useTranslation('map-page')

  return (
    <div className="map-card relative min-h-[540px] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[#EAF0F3] max-[980px]:min-h-[400px]">
      <div className="map-view absolute inset-0">
        <MapErrorBoundary
          fallback={
            <div
              role="alert"
              className="grid h-full min-h-[320px] place-items-center p-4 text-center text-sm text-[var(--color-status-out-fg)]"
            >
              {t('mapConfigError')}
            </div>
          }
        >
          <MapCanvas
            assets={assets}
            onSelect={onSelect}
            selectedAssetId={selectedAssetId}
          />
        </MapErrorBoundary>
      </div>

      {!isLoading && !isError ? (
        <span className="map-overlay-count pointer-events-none absolute end-2.5 top-2.5 z-[5] inline-flex items-center rounded-full border border-[var(--color-border-default)] bg-[var(--color-surface-default)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--color-text-secondary)] shadow-[var(--shadow-sm)]">
          {t('results', { count: assets.length })}
        </span>
      ) : null}

      {isLoading ? (
        <div className="pointer-events-none absolute inset-0 z-[4] grid place-items-center p-4">
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)] px-4 py-3 text-sm text-[var(--color-text-secondary)] shadow-[var(--shadow-md)]"
          >
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>{t('loading')}</span>
          </div>
        </div>
      ) : null}

      {isError ? (
        <div className="absolute inset-0 z-[4] grid place-items-center p-4">
          <div className="w-full max-w-sm rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)] p-4 shadow-[var(--shadow-lg)]">
            <Alert variant="error" className="border-0 bg-transparent p-0">
              <AlertTitle>{t('loadErrorTitle')}</AlertTitle>
              <AlertDescription>{t('loadErrorMessage')}</AlertDescription>
            </Alert>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="mt-3"
              onClick={onRetry}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>{t('retry')}</span>
            </Button>
          </div>
        </div>
      ) : null}

      {!isLoading && !isError && assets.length === 0 ? (
        <div className="pointer-events-none absolute inset-0 z-[2] grid place-items-center p-4">
          <div
            role="status"
            className="map-empty-overlay pointer-events-auto w-full max-w-[300px] rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)] p-4 text-center shadow-[var(--shadow-lg)]"
          >
            <span className="empty-icon mx-auto mb-2 grid size-10 place-items-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]">
              <Funnel className="size-5" aria-hidden="true" />
            </span>
            <strong className="block text-sm font-semibold">
              {t('emptyTitle')}
            </strong>
            <p className="mt-1 mb-2.5 text-[11.5px] leading-[1.5] text-[var(--color-text-muted)]">
              {t('emptyBody')}
            </p>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onClearFilters}
              data-has-active-filters={hasActiveFilters ? 'true' : 'false'}
            >
              <X className="size-4" aria-hidden="true" />
              <span>{t('clearFilters')}</span>
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
