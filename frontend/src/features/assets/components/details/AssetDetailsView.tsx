import {
  Camera,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  FileText,
  Map as MapIcon,
  MapPin,
} from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useCategories } from '@/features/categories'
import { StatusBadge } from '@/shared/components/StatusBadge'
import { BidiText } from '@/shared/components/layout/BidiText'
import { normalizeLanguage } from '@/shared/i18n'
import { formatAssetNumber, formatDate } from '@/shared/i18n/formatters'
import { Button } from '@/shared/ui/button'
import type { Asset } from '../../types'
import '../form/asset-form.css'
import { AssetLocationMap } from './AssetLocationMap'
import { AssetPhotoView } from './AssetPhotoView'
import './asset-details.css'

export interface AssetDetailsViewProps {
  asset: Asset
}

/**
 * Read-only asset details view for `/assets/:id` (TASK-055, PRD-049, DS-045).
 * Mirrors the asset form layout and labels as plain read-only values for both
 * roles, with the read-only location map, photo/no-photo state, notes/no-notes
 * state, and a "View on map" link to `/map?asset=<id>`. It renders no search,
 * filters, pagination, clusters, form, inputs, or edit/save/cancel/delete/
 * upload controls.
 */
export function AssetDetailsView({ asset }: AssetDetailsViewProps) {
  const { t, i18n } = useTranslation('asset-details')
  const language = normalizeLanguage(i18n.language)
  const isRtl = language === 'ar'
  const BackIcon = isRtl ? ChevronRight : ChevronLeft
  const basicTitleId = useId()
  const locationTitleId = useId()
  const mediaTitleId = useId()
  const statusTitleId = useId()

  const categoriesQuery = useCategories()
  const categoryName =
    categoriesQuery.data?.find((category) => category.id === asset.categoryId)
      ?.name ?? t('categoryUnavailable')
  const assetNumber = formatAssetNumber(asset.assetNumber)
  const registrationDate = formatDate(asset.createdAt, undefined, language)
  const mapHref = `/map?asset=${encodeURIComponent(asset.id)}`

  return (
    <div className="asset-form asset-details">
      <header className="asset-form__head">
        <div className="asset-form__heading">
          <Link to="/assets" className="asset-form__back">
            <BackIcon aria-hidden="true" size={15} />
            <span>{t('back')}</span>
          </Link>
          <h1 className="asset-form__title">
            <BidiText>{assetNumber}</BidiText> —{' '}
            <BidiText>{asset.name}</BidiText>
          </h1>
          <p className="asset-form__subtitle">
            {t('subtitle', { date: registrationDate })}
          </p>
        </div>

        <div className="asset-form__actions">
          <Button asChild variant="secondary">
            <Link to={mapHref}>
              <MapIcon aria-hidden="true" />
              <span>{t('actions.viewOnMap')}</span>
            </Link>
          </Button>
        </div>
      </header>

      <div className="asset-form__layout">
        <div className="asset-form__column">
          <section className="asset-form__card" aria-labelledby={basicTitleId}>
            <h2 id={basicTitleId} className="asset-form__section-title">
              <FileText aria-hidden="true" />
              <span>{t('sections.basic')}</span>
            </h2>
            <div className="asset-form__grid">
              <div className="asset-form__field">
                <span className="asset-form__label">
                  {t('fields.assetNumber')}
                </span>
                <div
                  className="asset-form__readonly asset-form__readonly--mono asset-details__value--tabular"
                  data-testid="asset-number-readonly"
                >
                  <span dir="ltr">{assetNumber}</span>
                </div>
              </div>

              <div className="asset-form__field">
                <span className="asset-form__label">
                  {t('fields.registrationDate')}
                </span>
                <div
                  className="asset-form__readonly asset-details__value--tabular"
                  data-testid="registration-date-readonly"
                >
                  <span>{registrationDate}</span>
                </div>
              </div>

              <div className="asset-form__field asset-form__span2">
                <span className="asset-form__label">{t('fields.name')}</span>
                <div
                  className="asset-form__readonly asset-details__value"
                  data-testid="asset-name-readonly"
                >
                  <BidiText>{asset.name}</BidiText>
                </div>
              </div>

              <div className="asset-form__field asset-form__span2">
                <span className="asset-form__label">
                  {t('fields.category')}
                </span>
                <div
                  className="asset-form__readonly asset-details__value"
                  data-testid="asset-category-readonly"
                >
                  {categoryName}
                </div>
              </div>
            </div>
          </section>

          <section
            className="asset-form__card"
            aria-labelledby={locationTitleId}
          >
            <h2 id={locationTitleId} className="asset-form__section-title">
              <MapPin aria-hidden="true" />
              <span>{t('sections.location')}</span>
            </h2>
            <AssetLocationMap location={asset.location} />
          </section>
        </div>

        <div className="asset-form__column">
          <section className="asset-form__card" aria-labelledby={statusTitleId}>
            <h2 id={statusTitleId} className="asset-form__section-title">
              <CircleCheck aria-hidden="true" />
              <span>{t('sections.status')}</span>
            </h2>
            <div className="asset-details__status">
              <StatusBadge status={asset.status} data-testid="asset-status" />
            </div>
            <p className="asset-form__readonly-hint">{t('status.hint')}</p>
          </section>

          <section className="asset-form__card" aria-labelledby={mediaTitleId}>
            <h2 id={mediaTitleId} className="asset-form__section-title">
              <Camera aria-hidden="true" />
              <span>{t('sections.media')}</span>
            </h2>
            <div className="asset-form__photo">
              <span className="asset-form__label">{t('photo.label')}</span>
              <AssetPhotoView asset={asset} />
            </div>

            <div className="asset-form__field asset-form__notes">
              <span className="asset-form__label">{t('notes.label')}</span>
              {asset.notes ? (
                <p className="asset-details__notes" dir="auto">
                  {asset.notes}
                </p>
              ) : (
                <p
                  className="asset-details__empty"
                  data-testid="asset-notes-empty"
                >
                  {t('notes.none')}
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
