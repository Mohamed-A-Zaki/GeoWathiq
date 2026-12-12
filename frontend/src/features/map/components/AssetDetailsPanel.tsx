import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAsset, type AssetStatus } from '@/features/assets'
import { resolveAssetPhotoUrl } from '@/features/assets/lib/photo-url'
import { useCategories } from '@/features/categories'
import {
  StatusBadge,
  type StatusBadgeVariant,
} from '@/shared/components/status-badge'
import { getCurrentLanguage } from '@/shared/i18n'
import { formatAssetNumber, formatDate } from '@/shared/i18n/formatters'
import { ASSET_STATUS_OPTIONS } from '@/shared/lib/asset-status'
import { ApiError } from '@/shared/types/api'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/shared/ui/sheet'

const STATUS_VARIANTS: Record<AssetStatus, StatusBadgeVariant> = {
  good: 'good',
  needs_maintenance: 'maintenance',
  out_of_service: 'out',
}

function isNotFoundError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === 'ASSET_NOT_FOUND' || error.status === 404)
  )
}

interface DetailFieldProps {
  label: string
  children: ReactNode
  ltr?: boolean
}

function DetailField({ label, children, ltr = false }: DetailFieldProps) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm" dir={ltr ? 'ltr' : undefined}>
        {children}
      </dd>
    </div>
  )
}

export interface AssetDetailsPanelProps {
  /** The asset whose marker was selected; the panel fetches its current data. */
  assetId: string
  /** Clears the selection when the panel is dismissed. */
  onClose: () => void
}

/**
 * Read-only asset details opened from a map marker (PRD-025, ARCH-023). The
 * data always comes from `useAsset` so the panel reflects the current record
 * for both roles; the sheet is a side panel on desktop and a bottom sheet on
 * mobile, entering from the inline-start edge in RTL (DS-016, DS-018).
 */
export function AssetDetailsPanel({
  assetId,
  onClose,
}: AssetDetailsPanelProps) {
  const { t, i18n } = useTranslation('map')
  const assetQuery = useAsset(assetId)
  const categoriesQuery = useCategories()
  const isRtl = getCurrentLanguage() === 'ar'
  const asset = assetQuery.data
  const categoryName = asset
    ? categoriesQuery.data?.find((category) => category.id === asset.categoryId)
        ?.name
    : undefined
  const statusOption = asset
    ? ASSET_STATUS_OPTIONS.find((option) => option.value === asset.status)
    : undefined

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <SheetContent
        side={isRtl ? 'right' : 'left'}
        showCloseButton={false}
        className="max-sm:inset-x-0 max-sm:top-auto max-sm:bottom-0 max-sm:h-auto max-sm:max-h-[85dvh] max-sm:w-full max-sm:border-x-0 max-sm:border-t"
      >
        <SheetHeader className="border-b">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <SheetTitle>{t('details.title')}</SheetTitle>
              <SheetDescription>{t('details.description')}</SheetDescription>
            </div>
            <SheetClose asChild>
              <Button type="button" variant="ghost" size="sm">
                {t('details.close')}
              </Button>
            </SheetClose>
          </div>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
          {assetQuery.isLoading ? (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 text-muted-foreground"
            >
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>{t('details.loading')}</span>
            </div>
          ) : assetQuery.isError || !asset ? (
            <Alert variant="error">
              <AlertTitle>
                {isNotFoundError(assetQuery.error)
                  ? t('details.notFound.title')
                  : t('details.loadError.title')}
              </AlertTitle>
              <AlertDescription>
                {isNotFoundError(assetQuery.error)
                  ? t('details.notFound.description')
                  : t('details.loadError.description')}
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <img
                src={resolveAssetPhotoUrl(asset.photoUrl, asset.updatedAt)}
                alt={t('details.photoAlt', {
                  number: asset.assetNumber,
                  name: asset.name,
                })}
                className="aspect-[4/3] w-full rounded-[var(--radius-sm)] border object-cover"
              />

              <dl className="grid gap-3 sm:grid-cols-2">
                <DetailField label={t('details.fields.assetNumber')} ltr>
                  <span className="font-mono">
                    {formatAssetNumber(asset.assetNumber)}
                  </span>
                </DetailField>
                <DetailField label={t('details.fields.name')}>
                  {asset.name}
                </DetailField>
                <DetailField label={t('details.fields.category')}>
                  {categoryName ?? t('details.categoryUnavailable')}
                </DetailField>
                <DetailField label={t('details.fields.status')}>
                  <StatusBadge
                    status={STATUS_VARIANTS[asset.status]}
                    label={
                      statusOption
                        ? t(statusOption.labelKey, { ns: 'common' })
                        : asset.status
                    }
                  />
                </DetailField>
                <DetailField label={t('details.fields.registrationDate')}>
                  {formatDate(asset.createdAt, undefined, i18n.language)}
                </DetailField>
              </dl>

              {asset.notes ? (
                <div className="flex flex-col gap-0.5">
                  <dt className="text-xs font-medium text-muted-foreground">
                    {t('details.fields.notes')}
                  </dt>
                  <dd className="whitespace-pre-line break-words text-sm">
                    {asset.notes}
                  </dd>
                </div>
              ) : null}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
