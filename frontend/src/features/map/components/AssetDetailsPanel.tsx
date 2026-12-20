import { useState } from 'react'
import { Camera, Eye, Loader2, MapPin, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { resolveAssetPhotoUrl, type Asset } from '@/features/assets'
import { useCategories } from '@/features/categories'
import { StatusBadge } from '@/shared/components/StatusBadge'
import { formatDate } from '@/shared/i18n/formatters'
import { ApiError } from '@/shared/types/api'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { useAssetDetail } from '../api/map-queries'

function isNotFoundError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === 'ASSET_NOT_FOUND' || error.status === 404)
  )
}

function AssetPhoto({ asset }: { asset: Asset }) {
  const { t } = useTranslation('map-page')
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const src = resolveAssetPhotoUrl(asset.photoUrl, asset.updatedAt)

  if (!src || failedSrc === src) {
    return (
      <div className="detail-photo flex h-[140px] items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-muted)] text-xs text-[var(--color-text-muted)]">
        <Camera className="size-5" aria-hidden="true" />
        <span>{t('details.noPhoto')}</span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={t('details.photoAlt', {
        number: asset.assetNumber,
        name: asset.name,
      })}
      onError={() => setFailedSrc(src)}
      className="detail-photo h-[140px] w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] object-cover"
    />
  )
}

export interface AssetDetailsPanelProps {
  /** The asset whose marker is selected; `null` shows the selection prompt. */
  assetId: string | null
  /** Clears the selection when the panel is dismissed. */
  onClose: () => void
}

/**
 * Read-only asset details column for the map page (TASK-019 How steps 4-6,
 * PRD-025, DS-040). It renders as the side panel on desktop and stacks full
 * width below the map on narrow viewports; both roles get the same read-only
 * content with no create, edit, or delete controls.
 */
export function AssetDetailsPanel({
  assetId,
  onClose,
}: AssetDetailsPanelProps) {
  const { t, i18n } = useTranslation('map-page')
  const assetQuery = useAssetDetail(assetId)
  const categoriesQuery = useCategories()
  const asset = assetQuery.data
  const categoryName = asset
    ? categoriesQuery.data?.find((category) => category.id === asset.categoryId)
        ?.name
    : undefined

  if (!assetId) {
    return (
      <aside
        className="map-details flex flex-col gap-2.5 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)] p-4"
        aria-label={t('details.title')}
      >
        <div className="empty grid place-items-center px-2.5 py-7 text-center">
          <span className="empty-icon mb-2.5 grid size-11 place-items-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]">
            <MapPin className="size-5" aria-hidden="true" />
          </span>
          <strong className="text-sm font-semibold">
            {t('details.placeholderTitle')}
          </strong>
          <p className="mt-1 text-xs leading-[1.6] text-[var(--color-text-muted)]">
            {t('details.placeholderBody')}
          </p>
        </div>
      </aside>
    )
  }

  return (
    <aside
      className="map-details flex flex-col gap-2.5 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)] p-4"
      aria-label={t('details.title')}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold">{t('details.title')}</h2>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('details.close')}
          title={t('details.close')}
          onClick={onClose}
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>

      {assetQuery.isLoading ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 py-4 text-sm text-[var(--color-text-muted)]"
        >
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          <span>{t('details.loading')}</span>
        </div>
      ) : assetQuery.isError || !asset ? (
        <Alert variant="error">
          <AlertTitle>
            {isNotFoundError(assetQuery.error)
              ? t('details.notFoundTitle')
              : t('details.loadErrorTitle')}
          </AlertTitle>
          <AlertDescription>
            {isNotFoundError(assetQuery.error)
              ? t('details.notFoundMessage')
              : t('details.loadErrorMessage')}
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <AssetPhoto key={asset.id} asset={asset} />

          <div>
            <div className="text-base leading-[1.45] font-bold">
              {asset.name}
            </div>
            <div className="mt-0.5 font-mono text-xs text-[var(--color-text-muted)] tabular-nums">
              {asset.assetNumber}
            </div>
          </div>

          <div>
            <StatusBadge status={asset.status} />
          </div>

          <dl className="detail-list m-0 grid gap-2 text-[12.5px]">
            <div className="flex justify-between gap-2.5 border-b border-[var(--color-border-default)] pb-[7px]">
              <dt className="text-[11.5px] text-[var(--color-text-muted)]">
                {t('details.fields.category')}
              </dt>
              <dd className="m-0 text-end font-medium">
                {categoryName ?? t('details.categoryUnavailable')}
              </dd>
            </div>
            <div className="flex justify-between gap-2.5 border-b border-[var(--color-border-default)] pb-[7px]">
              <dt className="text-[11.5px] text-[var(--color-text-muted)]">
                {t('details.fields.registered')}
              </dt>
              <dd className="m-0 font-medium tabular-nums">
                {formatDate(asset.createdAt, undefined, i18n.language)}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 border-b border-[var(--color-border-default)] pb-[7px]">
              <dt className="text-[11.5px] text-[var(--color-text-muted)]">
                {t('details.fields.notes')}
              </dt>
              <dd className="m-0 font-medium">
                {asset.notes ? (
                  <span className="font-normal whitespace-pre-line break-words">
                    {asset.notes}
                  </span>
                ) : (
                  <span className="font-normal text-[var(--color-text-muted)]">
                    {t('details.noNotes')}
                  </span>
                )}
              </dd>
            </div>
          </dl>

          <Alert
            variant="info"
            role="note"
            className="mt-0.5 items-start gap-2 rounded-[var(--radius-md)] px-3 py-2.5 text-[12.5px] leading-[1.6]"
          >
            <Eye className="size-4" aria-hidden="true" />
            <span>{t('details.readOnly')}</span>
          </Alert>
        </>
      )}
    </aside>
  )
}
