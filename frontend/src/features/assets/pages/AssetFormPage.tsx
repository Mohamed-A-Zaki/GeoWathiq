import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { useAsset } from '../api/useAsset'
import { AssetForm } from '../components/AssetForm'

/**
 * Create and edit routes for a single asset (ARCH-023). `/assets/new` shows the
 * empty form; `/assets/:id/edit` loads the asset first (PRD-013–PRD-023).
 */
export function AssetFormPage() {
  const { id } = useParams<{ id: string }>()

  return id ? <EditAssetPage id={id} /> : <NewAssetPage />
}

interface AssetFormLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

function AssetFormLayout({ title, subtitle, children }: AssetFormLayoutProps) {
  const { t } = useTranslation('assets')

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Link
          to="/assets"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          {t('form.back')}
        </Link>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-muted-foreground">{subtitle}</p>
      </header>
      {children}
    </div>
  )
}

function NewAssetPage() {
  const { t } = useTranslation('assets')

  return (
    <AssetFormLayout
      title={t('form.create.title')}
      subtitle={t('form.create.subtitle')}
    >
      <AssetForm />
    </AssetFormLayout>
  )
}

function EditAssetPage({ id }: { id: string }) {
  const { t } = useTranslation('assets')
  const query = useAsset(id)

  if (query.isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 text-muted-foreground"
      >
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        <span>{t('form.loading')}</span>
      </div>
    )
  }

  if (query.isError || !query.data) {
    return (
      <div className="flex flex-col gap-4">
        <Alert variant="error">
          <AlertTitle>{t('form.loadError.title')}</AlertTitle>
          <AlertDescription>
            <span>{t('form.loadError.message')}</span>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0 ps-1"
              onClick={() => void query.refetch()}
            >
              {t('form.loadError.retry')}
            </Button>
          </AlertDescription>
        </Alert>
        <Link
          to="/assets"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          {t('form.back')}
        </Link>
      </div>
    )
  }

  return (
    <AssetFormLayout
      title={t('form.edit.title')}
      subtitle={t('form.edit.subtitle')}
    >
      <AssetForm asset={query.data} />
    </AssetFormLayout>
  )
}
