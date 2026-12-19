import { CircleAlert, Loader2, Trash2, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatAssetNumber } from '@/shared/i18n/formatters'
import { ApiError } from '@/shared/types/api'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog'
import { Button } from '@/shared/ui/button'
import { toast } from '@/shared/ui/toast'
import { useDeleteAsset } from '../../api/useDeleteAsset'
import type { AssetRegistryItem } from '../../api/asset-queries'

type DeleteAssetErrorKey = 'notFound' | 'generic'

/**
 * Maps a delete failure to a translation key under `delete.errors`; unknown
 * failures fall back to the generic message (PRD-018).
 */
function deleteAssetErrorKey(error: unknown): DeleteAssetErrorKey | null {
  if (!error) {
    return null
  }

  if (
    error instanceof ApiError &&
    (error.code === 'ASSET_NOT_FOUND' || error.status === 404)
  ) {
    return 'notFound'
  }

  return 'generic'
}

interface DeleteAssetDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  asset: AssetRegistryItem
}

/**
 * Soft-delete confirmation (PRD-018, PRD-045, DS-040). The dialog names the
 * asset and explains that it disappears from the registry, search, map, and
 * dashboard while its record and photo are retained with no restore action.
 */
export function DeleteAssetDialog({
  open,
  onOpenChange,
  asset,
}: DeleteAssetDialogProps) {
  const { t } = useTranslation('assets')
  const deleteAsset = useDeleteAsset()
  const errorKey = deleteAssetErrorKey(deleteAsset.error)
  const isPending = deleteAsset.isPending
  const assetLabel = `${asset.name} (${formatAssetNumber(asset.assetNumber)})`

  function confirm() {
    deleteAsset.mutate(asset.id, {
      onSuccess: () => {
        toast.success(t('toast.deleted'))
        onOpenChange(false)
      },
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-[460px] gap-0 overflow-hidden p-0 sm:max-w-[460px]">
        <div className="flex items-center justify-between gap-2.5 px-[18px] pt-4 pb-2.5">
          <AlertDialogHeader className="gap-0 text-start">
            <AlertDialogTitle className="text-base font-bold">
              {t('delete.title')}
            </AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogCancel
            variant="ghost"
            size="icon-sm"
            className="size-[34px] border-0 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]"
            aria-label={t('close')}
            title={t('close')}
            disabled={isPending}
          >
            <X className="size-4" aria-hidden="true" />
          </AlertDialogCancel>
        </div>

        <div className="px-[18px] pb-3.5">
          <Alert
            variant="error"
            className="mb-3 items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5 text-[12.5px] leading-[1.6]"
          >
            <CircleAlert className="size-4" aria-hidden="true" />
            <strong>{assetLabel}</strong>
          </Alert>
          <AlertDialogDescription className="text-[13px] leading-[1.7] text-[var(--color-text-secondary)]">
            {t('delete.body')}
          </AlertDialogDescription>
          {errorKey ? (
            <Alert
              variant="error"
              className="mt-3 rounded-[var(--radius-md)] px-3 py-2.5 text-[12.5px]"
            >
              <CircleAlert className="size-4" aria-hidden="true" />
              <AlertTitle>{t('delete.errorTitle')}</AlertTitle>
              <AlertDescription>
                {t(`delete.errors.${errorKey}`)}
              </AlertDescription>
            </Alert>
          ) : null}
        </div>

        <AlertDialogFooter className="mx-0 mt-0 mb-0 justify-end gap-2 rounded-b-[var(--radius-lg)] border-t border-[var(--color-border-default)] bg-[var(--color-surface-subtle)] px-[18px] py-3">
          <AlertDialogCancel
            disabled={isPending}
            className="h-9 border-[var(--color-border-default)] px-3.5 text-[13px]"
          >
            {t('cancel')}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={confirm}
            disabled={isPending}
            aria-busy={isPending}
            className="h-9 px-3.5 text-[13px]"
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="size-4" aria-hidden="true" />
            )}
            <span>{t('delete.confirm')}</span>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
