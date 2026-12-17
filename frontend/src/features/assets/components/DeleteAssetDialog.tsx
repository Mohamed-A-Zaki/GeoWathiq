import { Loader2, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from '@/shared/ui/toast'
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
import { useDeleteAsset } from '../api/useDeleteAsset'
import type { AssetListItem } from '../types'

type DeleteAssetErrorKey = 'notFound' | 'generic'

/**
 * Maps a delete failure to a translation key under `delete.errors`; unknown
 * failures fall back to the generic message (PRD-018).
 */
function deleteAssetErrorKey(error: unknown): DeleteAssetErrorKey | null {
  if (!error) {
    return null
  }

  if (error instanceof ApiError && error.code === 'ASSET_NOT_FOUND') {
    return 'notFound'
  }

  return 'generic'
}

interface DeleteAssetDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  asset: AssetListItem
}

/** Destructive confirmation that names the asset before a permanent delete. */
export function DeleteAssetDialog({
  open,
  onOpenChange,
  asset,
}: DeleteAssetDialogProps) {
  const { t } = useTranslation('assets')
  const deleteAsset = useDeleteAsset()
  const errorKey = deleteAssetErrorKey(deleteAsset.error)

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
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('delete.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('delete.description', { name: asset.name })}{' '}
            <span className="mt-1 flex items-center gap-1 text-xs">
              <span>{t('delete.reference')}:</span>
              <span className="font-mono">
                {formatAssetNumber(asset.assetNumber)}
              </span>
            </span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        {errorKey ? (
          <Alert variant="error">
            <AlertTitle>{t('delete.errorTitle')}</AlertTitle>
            <AlertDescription>
              {t(`delete.errors.${errorKey}`)}
            </AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteAsset.isPending}>
            {t('cancel')}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={confirm}
            disabled={deleteAsset.isPending}
            aria-busy={deleteAsset.isPending}
          >
            {deleteAsset.isPending ? (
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
