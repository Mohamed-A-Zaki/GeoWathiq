import { useMemo, useRef } from 'react'
import { Dialog } from 'radix-ui'
import { useCompactMap } from '../components/useCompactMap'

import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { useCategories } from '@/features/categories'
import { MapFilterPanel } from '../components/MapFilterPanel'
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
  const mobile = useCompactMap()
  const returnTarget = useRef<HTMLElement | null>(null)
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
  const selectedAssetId = selectedParam || null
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
    returnTarget.current = document.querySelector<HTMLElement>(
      '.geo-map-marker--selected',
    )
    next.delete('asset')
    setSearchParams(next, { replace: true })
  }

  const details = (
    <Dialog.Content
      aria-describedby={undefined}
      aria-modal={mobile}
      onInteractOutside={(event) => {
        if (!mobile) event.preventDefault()
      }}
      onCloseAutoFocus={(event) => {
        event.preventDefault()
        if (document.querySelector('[data-map-details]')) return
        const marker = returnTarget.current
        const target = marker?.isConnected
          ? marker
          : (document.querySelector<HTMLElement>(
              '[data-slot="map-page"] [role="application"]',
            ) ??
            document.querySelector<HTMLElement>(
              '[data-slot="map-page"] button',
            ))
        target?.focus({ preventScroll: true })
        returnTarget.current = null
      }}
      data-map-details=""
      className={
        'flex flex-col overflow-hidden bg-[var(--color-surface-default)] shadow-lg ' +
        (mobile
          ? 'fixed inset-x-0 bottom-0 z-[90] max-h-[85dvh] rounded-t-lg'
          : 'absolute end-0 inset-y-0 z-[7] w-[360px] border-s motion-safe:animate-in motion-safe:slide-in-from-right rtl:motion-safe:slide-in-from-left')
      }
    >
      <Dialog.Title className="sr-only">{t('details.title')}</Dialog.Title>
      {mobile && (
        <span className="mx-auto mt-2 h-1 w-10 shrink-0 rounded bg-[var(--color-border-default)]" />
      )}
      <div className="min-h-0 overflow-y-auto">
        <AssetDetailsPanel
          assetId={selectedAssetId}
          onClose={handleCloseDetails}
        />
      </div>
    </Dialog.Content>
  )
  return (
    <div
      data-slot="map-page"
      className="relative isolate min-h-0 flex-1 overflow-hidden"
    >
      <h1 className="sr-only">{t('title')}</h1>
      <MapFilterPanel
        values={filterValues}
        categories={categories}
        onChange={handleFiltersChange}
        onClear={handleClearFilters}
      />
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
      <Dialog.Root
        open={!!selectedAssetId}
        modal={mobile}
        onOpenChange={(open) => {
          if (!open) handleCloseDetails()
        }}
      >
        {mobile ? (
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[90] bg-[var(--color-surface-overlay)]" />
            {details}
          </Dialog.Portal>
        ) : (
          details
        )}
      </Dialog.Root>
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
