import { useMemo } from 'react'
import { Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { useCategories } from '@/features/categories'
import { AssetFilterBar } from '@/shared/components/filters'
import {
  getAssetDateError,
  hasActiveAssetFilters,
  parseAssetStatus,
  type AssetFilterValues,
} from '@/shared/lib/asset-filter-params'
import { useMapAssets } from '../api/map-queries'
import { AssetDetailsPanel } from '../components/AssetDetailsPanel'
import { MapView } from '../components/MapView'

const FILTER_PARAM_KEYS = [
  'search',
  'categoryId',
  'status',
  'from',
  'to',
] as const

function setOrDelete(
  params: URLSearchParams,
  key: string,
  value: string | null,
): void {
  if (value) {
    params.set(key, value)
  } else {
    params.delete(key)
  }
}

/**
 * Interactive read-only map page (TASK-019, PRD-024, PRD-025, PRD-026,
 * PRD-037, DS-040). Shared filters live in the URL and come from the same
 * serializer as the asset list; the full unpaginated feed is plotted with
 * markers and a selected marker opens the read-only details panel.
 */
export function MapPage() {
  const { t } = useTranslation('map-page')
  const [searchParams, setSearchParams] = useSearchParams()
  const categoriesQuery = useCategories()
  const categories = categoriesQuery.data ?? []

  const search = searchParams.get('search') ?? ''
  const categoryId = searchParams.get('categoryId') ?? ''
  const status = parseAssetStatus(searchParams.get('status'))
  const from = searchParams.get('from') ?? ''
  const to = searchParams.get('to') ?? ''

  const filterValues = useMemo<AssetFilterValues>(
    () => ({ search, categoryId, status, from, to }),
    [categoryId, from, search, status, to],
  )
  const dateError = getAssetDateError(filterValues)
  const mapQuery = useMapAssets(filterValues, {
    enabled: dateError === null,
  })
  const assets = useMemo(() => mapQuery.data ?? [], [mapQuery.data])

  const selectedParam = searchParams.get('asset')
  const selectedAssetId = useMemo(
    () =>
      selectedParam && assets.some((asset) => asset.id === selectedParam)
        ? selectedParam
        : null,
    [assets, selectedParam],
  )
  const selectedAsset = useMemo(
    () => assets.find((asset) => asset.id === selectedAssetId),
    [assets, selectedAssetId],
  )
  const hasActiveFilters = hasActiveAssetFilters(filterValues)

  function handleFiltersChange(values: AssetFilterValues) {
    const next = new URLSearchParams(searchParams)
    setOrDelete(next, 'search', values.search || null)
    setOrDelete(next, 'categoryId', values.categoryId || null)
    setOrDelete(next, 'status', values.status || null)
    setOrDelete(next, 'from', values.from || null)
    setOrDelete(next, 'to', values.to || null)
    setSearchParams(next, { replace: true })
  }

  function handleClearFilters() {
    const next = new URLSearchParams(searchParams)
    for (const key of FILTER_PARAM_KEYS) {
      next.delete(key)
    }
    const unchanged = next.toString() === searchParams.toString()
    setSearchParams(next, { replace: true })
    if (unchanged) {
      void mapQuery.refetch()
    }
  }

  function handleSelectAsset(assetId: string) {
    const next = new URLSearchParams(searchParams)
    next.set('asset', assetId)
    setSearchParams(next, { replace: true })
  }

  function handleCloseDetails() {
    const next = new URLSearchParams(searchParams)
    next.delete('asset')
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="flex flex-col gap-[18px]">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-[720px]">
          <h1 className="text-[22px] leading-[1.35] font-bold text-[var(--color-text-primary)]">
            {t('title')}
          </h1>
          <p className="mt-[3px] text-[13px] text-[var(--color-text-muted)]">
            {t('subtitle')}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-border-default)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-[11.5px] font-medium text-[var(--color-text-secondary)]">
            <Lock className="size-3.5" aria-hidden="true" />
            <span>{t('scope')}</span>
          </span>
        </div>
      </header>

      <section className="card overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)]">
        <AssetFilterBar
          values={filterValues}
          categories={categories}
          onChange={handleFiltersChange}
          onClear={handleClearFilters}
          className="border-b-0 max-[640px]:flex-col max-[640px]:items-stretch"
        />
      </section>

      <div className="map-layout grid min-h-[560px] grid-cols-[1fr_320px] gap-[14px] max-[980px]:grid-cols-1">
        <MapView
          assets={assets}
          selectedAssetId={selectedAssetId}
          onSelect={handleSelectAsset}
          isLoading={mapQuery.isLoading}
          isError={mapQuery.isError}
          onRetry={() => void mapQuery.refetch()}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={handleClearFilters}
        />
        <AssetDetailsPanel
          assetId={selectedAssetId}
          onClose={handleCloseDetails}
        />
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {selectedAsset
          ? t('selectedAnnouncement', {
              number: selectedAsset.assetNumber,
              name: selectedAsset.name,
            })
          : ''}
      </p>
    </div>
  )
}
