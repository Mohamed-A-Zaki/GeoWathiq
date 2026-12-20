import { AlertCircle, ArrowLeft, Loader2, RefreshCw } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import {
  isAssetForbiddenError,
  isAssetNotFoundError,
  isAssetUnauthorizedError,
} from '../api/asset-mutations'
import { useAsset } from '../api/useAsset'
import { AssetDetailsView } from '../components/details/AssetDetailsView'
import { AssetNotAuthorizedView } from '../components/form/AssetNotAuthorizedView'
import '../components/form/asset-form.css'
import '../components/details/asset-details.css'

function AssetDetailsSkeleton({ label }: { label: string }) {
  return (
    <div
      className="asset-form"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <header className="asset-form__head">
        <div className="asset-form__heading">
          <span
            className="asset-details__skeleton asset-details__skeleton--line asset-details__skeleton--short"
            aria-hidden="true"
          />
          <span
            className="asset-details__skeleton asset-details__skeleton--title"
            aria-hidden="true"
          />
          <p className="asset-details__loading-text">
            <Loader2 className="animate-spin" aria-hidden="true" />
            <span>{label}</span>
          </p>
        </div>
        <span
          className="asset-details__skeleton asset-details__skeleton--button"
          aria-hidden="true"
        />
      </header>

      <div className="asset-form__layout" aria-hidden="true">
        <div className="asset-form__column">
          <div className="asset-form__card">
            <span className="asset-details__skeleton asset-details__skeleton--section-title" />
            <div className="asset-details__skeleton-grid">
              <div className="asset-details__skeleton-field">
                <span className="asset-details__skeleton asset-details__skeleton--line asset-details__skeleton--short" />
                <span className="asset-details__skeleton asset-details__skeleton--line" />
              </div>
              <div className="asset-details__skeleton-field">
                <span className="asset-details__skeleton asset-details__skeleton--line asset-details__skeleton--short" />
                <span className="asset-details__skeleton asset-details__skeleton--line" />
              </div>
              <div className="asset-details__skeleton-field asset-details__skeleton-field--span2">
                <span className="asset-details__skeleton asset-details__skeleton--line asset-details__skeleton--short" />
                <span className="asset-details__skeleton asset-details__skeleton--line" />
              </div>
            </div>
          </div>
          <div className="asset-form__card">
            <span className="asset-details__skeleton asset-details__skeleton--section-title" />
            <span className="asset-details__skeleton asset-details__skeleton--map" />
          </div>
          <div className="asset-form__card">
            <span className="asset-details__skeleton asset-details__skeleton--section-title" />
            <span className="asset-details__skeleton asset-details__skeleton--photo" />
          </div>
        </div>
        <div className="asset-form__column">
          <div className="asset-form__card">
            <span className="asset-details__skeleton asset-details__skeleton--section-title" />
            <span className="asset-details__skeleton asset-details__skeleton--line asset-details__skeleton--short" />
          </div>
        </div>
      </div>
    </div>
  )
}

function AssetDetailsContent({ id }: { id: string }) {
  const { t } = useTranslation('asset-details')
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
    return <AssetDetailsSkeleton label={t('loading')} />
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
            <Button asChild variant="outline" className="self-start">
              <Link to="/assets">
                <ArrowLeft aria-hidden="true" />
                <span>{t('notFound.back')}</span>
              </Link>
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

  return <AssetDetailsView asset={query.data} />
}

/**
 * Standalone read-only asset details page at `/assets/:id` for both System
 * Admin and Viewer (TASK-055, PRD-049, DS-045). Loading, 401 redirect,
 * 403 not-authorized, 404 not-found with back-to-list link, and generic error
 * with retry follow the asset edit page state handling without editing controls.
 */
export function AssetDetailsPage() {
  const { id } = useParams<{ id: string }>()

  if (!id) {
    return null
  }

  return <AssetDetailsContent key={id} id={id} />
}
