import { useCallback, useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  useMapAssets,
  type AssetFilterParams,
  type AssetMapPoint,
} from '@/features/assets'
import { useCategories } from '@/features/categories'
import {
  AssetFilterBar,
  type AssetFilterValues,
} from '@/shared/components/asset-filter-bar'
import { AssetDetailsPanel } from '../components/AssetDetailsPanel'
import { MapView } from '../components/MapView'
import { StatusLegend } from '../components/StatusLegend'

const EMPTY_FILTERS: AssetFilterValues = {
  search: '',
  categoryId: '',
  status: '',
}

/**
 * Interactive asset map page (How steps 1-5, PRD-024, PRD-026, TDR-015). Both
 * roles can open it read-only; the shared filter bar narrows the markers and
 * selecting a marker opens the read-only details panel (PRD-025).
 */
export function MapPage() {
  const { t } = useTranslation('map')
  const legendId = useId()
  const [filters, setFilters] = useState<AssetFilterValues>(EMPTY_FILTERS)
  const categoriesQuery = useCategories()
  const categories = useMemo(
    () => (categoriesQuery.data ?? []).map(({ id, name }) => ({ id, name })),
    [categoriesQuery.data],
  )
  const mapParams = useMemo<AssetFilterParams>(() => {
    const search = filters.search.trim()
    const params: AssetFilterParams = {}

    if (search) {
      params.search = search
    }

    if (filters.categoryId) {
      params.categoryId = filters.categoryId
    }

    if (filters.status) {
      params.status = filters.status
    }

    return params
  }, [filters])
  const { data, isLoading, isError, refetch } = useMapAssets(mapParams)
  const assets = useMemo(() => data ?? [], [data])
  const hasActiveFilters = Boolean(
    filters.search.trim() || filters.categoryId || filters.status,
  )
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const activeSelectedAssetId = useMemo(
    () =>
      selectedAssetId && assets.some((asset) => asset.id === selectedAssetId)
        ? selectedAssetId
        : null,
    [assets, selectedAssetId],
  )

  const handleFiltersChange = useCallback((values: AssetFilterValues) => {
    setFilters(values)
  }, [])

  const handleClearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS)
  }, [])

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

      <AssetFilterBar
        search={filters.search}
        categoryId={filters.categoryId}
        status={filters.status}
        categories={categories}
        onChange={handleFiltersChange}
        onClear={handleClearFilters}
        className="rounded-[var(--radius-sm)] border bg-[var(--card-bg)] px-3 py-2"
      />

      <div className="flex flex-wrap items-center gap-3">
        <StatusLegend id={legendId} />
        {!isLoading && !isError ? (
          <p className="text-sm text-muted-foreground">
            {t('filters.resultCount', { count: assets.length })}
          </p>
        ) : null}
      </div>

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
          hasActiveFilters={hasActiveFilters}
          onClearFilters={handleClearFilters}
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
