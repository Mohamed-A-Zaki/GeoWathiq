import { AlertCircle, Loader2, RefreshCw } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import {
  isAssetForbiddenError,
  isAssetNotFoundError,
  isAssetUnauthorizedError,
} from '../api/asset-mutations'
import { useAsset } from '../api/useAsset'
import { AssetForm } from '../components/form/AssetForm'
import { AssetNotAuthorizedView } from '../components/form/AssetNotAuthorizedView'
import '../components/form/asset-form.css'

function EditAssetFormPage({ id }: { id: string }) {
  const { t } = useTranslation('asset-form')
  const navigate = useNavigate()
  const query = useAsset(id)
  const unauthorized = isAssetUnauthorizedError(query.error)

  useEffect(() => {
    if (unauthorized) {
      navigate('/login', { replace: true })
    }
  }, [navigate, unauthorized])

  if (unauthorized) {
    return null
  }

  if (query.isPending || query.isLoading) {
    return (
      <div className="asset-form">
        <div className="asset-form__loading" role="status" aria-live="polite">
          <Loader2 className="animate-spin" aria-hidden="true" />
          <span>{t('loading')}</span>
        </div>
      </div>
    )
  }

  if (query.isError) {
    if (isAssetForbiddenError(query.error)) {
      return (
        <div className="asset-form">
          <AssetNotAuthorizedView />
        </div>
      )
    }

    if (isAssetNotFoundError(query.error)) {
      return (
        <div className="asset-form">
          <Alert variant="error">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>{t('notFound.title')}</AlertTitle>
            <AlertDescription>{t('notFound.message')}</AlertDescription>
          </Alert>
          <div>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/assets')}
            >
              {t('actions.backToAssets')}
            </Button>
          </div>
        </div>
      )
    }

    return (
      <div className="asset-form">
        <Alert variant="error">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>{t('loadError.title')}</AlertTitle>
          <AlertDescription>{t('loadError.message')}</AlertDescription>
        </Alert>
        <div>
          <Button
            type="button"
            onClick={() => void query.refetch()}
            disabled={query.isFetching}
            aria-busy={query.isFetching || undefined}
          >
            {query.isFetching ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            <span>{t('loadError.retry')}</span>
          </Button>
        </div>
      </div>
    )
  }

  if (!query.data) {
    return null
  }

  return <AssetForm mode="edit" asset={query.data} />
}

/**
 * System Admin create (`/assets/new`) and edit (`/assets/:id/edit`) asset
 * page (TASK-016). Create renders the form immediately; edit loads the asset,
 * shows localized loading/403/404/error states, and redirects 401 to `/login`.
 */
export function AssetFormPage() {
  const { id } = useParams<{ id: string }>()

  if (id) {
    return <EditAssetFormPage key={id} id={id} />
  }

  return <AssetForm mode="create" />
}
