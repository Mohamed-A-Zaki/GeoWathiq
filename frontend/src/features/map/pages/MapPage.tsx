import { useCallback, useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMapAssets, type AssetMapPoint } from '@/features/assets'
import { AssetDetailsPanel } from '../components/AssetDetailsPanel'
import { MapView } from '../components/MapView'
import { StatusLegend } from '../components/StatusLegend'

/**
 * Interactive asset map page (How steps 1-5, PRD-024, TDR-015). Both roles can
 * open it read-only; selecting a marker opens the read-only details panel
 * (PRD-025). Filters arrive in a later task.
 */
export function MapPage() {
  const { t } = useTranslation('map')
  const legendId = useId()
  const { data, isLoading, isError, refetch } = useMapAssets()
  const assets = useMemo(() => data ?? [], [data])
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const activeSelectedAssetId = useMemo(
    () =>
      selectedAssetId && assets.some((asset) => asset.id === selectedAssetId)
        ? selectedAssetId
        : null,
    [assets, selectedAssetId],
  )

  const handleSelectAsset = useCallback(
    (asset: AssetMapPoint) => {
      setSelectedAssetId(asset.id)
      setAnnouncement(
        t('marker.selected', {
          number: asset.assetNumber,
          name: asset.name,
        }),
      )
    },
    [t],
  )

  const handleCloseDetails = useCallback(() => {
    setSelectedAssetId(null)
  }, [])

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t('title')}</h1>
        <p className="text-muted-foreground">{t('subtitle')}</p>
      </header>

      <StatusLegend id={legendId} />

      {/*
        z-0 creates a stacking context so Leaflet's internal z-indexes stay
        below the sticky app header. The map fills the content area with sharp
        corners and a border (DS-009).
      */}
      <div className="relative z-0 h-[calc(100dvh-var(--layout-header-height)-16rem)] min-h-[24rem] w-full overflow-hidden border border-[var(--color-border-default)] bg-[var(--color-surface-muted)]">
        <MapView
          describedBy={legendId}
          assets={assets}
          assetsLoading={isLoading}
          assetsError={isError}
          onRetryAssets={() => void refetch()}
          selectedAssetId={activeSelectedAssetId}
          onSelectAsset={handleSelectAsset}
        />
      </div>

      {activeSelectedAssetId ? (
        <AssetDetailsPanel
          assetId={activeSelectedAssetId}
          onClose={handleCloseDetails}
        />
      ) : null}

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  )
}
