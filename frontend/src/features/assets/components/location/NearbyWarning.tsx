import { Info, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatAssetNumber, formatNumber } from '@/shared/i18n/formatters'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { useNearbyAssets } from '../../api/nearby-assets'
import type { AssetLocation } from '../../types'
import './location-picker.css'

export interface NearbyWarningProps {
  location: AssetLocation | null
  categoryId?: string | null
  excludeAssetId?: string
  debounceMs?: number
}

/**
 * Non-blocking same-category proximity warning (PRD-034, TASK-018, DS-040).
 * It shows an idle notice until valid coordinates and a category are ready,
 * lists matching assets within 10 metres with their asset number, name, and
 * distance, and explains that saving remains allowed. It never disables or
 * gates the form save action.
 */
export function NearbyWarning({
  location,
  categoryId,
  excludeAssetId,
  debounceMs,
}: NearbyWarningProps) {
  const { t } = useTranslation('assets-location')
  const nearby = useNearbyAssets({
    location,
    categoryId,
    excludeAssetId,
    debounceMs,
  })

  if (!nearby.rawReady) {
    return (
      <Alert variant="info" role="status" className="nearby-notice">
        <Info aria-hidden="true" />
        <AlertDescription>{t('nearby.idle')}</AlertDescription>
      </Alert>
    )
  }

  if (
    nearby.isDebouncing ||
    nearby.params === null ||
    (nearby.isPending && !nearby.isError)
  ) {
    return (
      <Alert variant="info" role="status" className="nearby-notice">
        <Info aria-hidden="true" />
        <AlertDescription>{t('nearby.checking')}</AlertDescription>
      </Alert>
    )
  }

  if (nearby.isError) {
    return (
      <Alert variant="info" role="status" className="nearby-notice">
        <Info aria-hidden="true" />
        <AlertDescription>{t('nearby.error')}</AlertDescription>
      </Alert>
    )
  }

  const items = nearby.data ?? []

  if (items.length === 0) {
    return (
      <Alert variant="info" role="status" className="nearby-notice">
        <Info aria-hidden="true" />
        <AlertDescription>{t('nearby.empty')}</AlertDescription>
      </Alert>
    )
  }

  const nearestDistance = items.reduce(
    (nearest, item) => Math.min(nearest, item.distanceMeters),
    Number.POSITIVE_INFINITY,
  )

  return (
    <Alert variant="warning" role="status" className="nearby-warning">
      <TriangleAlert aria-hidden="true" />
      <AlertTitle className="nearby-warning__title">
        {t('nearby.title')}
      </AlertTitle>
      <AlertDescription>
        <p>
          {t('nearby.description', {
            count: items.length,
            distance: formatNumber(
              Number.isFinite(nearestDistance) ? nearestDistance : 0,
              { maximumFractionDigits: 1 },
            ),
          })}
        </p>
        <ul className="nearby-warning__list">
          {items.map((item) => (
            <li key={item.id} className="nearby-warning__item">
              <span className="nearby-warning__number">
                {formatAssetNumber(item.assetNumber)}
              </span>
              <span>{item.name}</span>
              <span className="nearby-warning__distance">
                {t('nearby.distance', {
                  distance: formatNumber(item.distanceMeters, {
                    maximumFractionDigits: 1,
                  }),
                })}
              </span>
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}
