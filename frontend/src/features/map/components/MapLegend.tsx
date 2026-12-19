import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { ASSET_STATUS_OPTIONS } from '@/shared/lib/asset-status'
import { cn } from '@/shared/lib/cn'
import { getStatusMarkerDefinition } from '../lib/markers'

export interface MapLegendProps {
  /** Optional id used as the map's `aria-describedby` target. */
  id?: string
  className?: string
}

/**
 * Always-visible status legend (How step 5, DS-007, DS-032). Every status is
 * listed with its color token, glyph, and localized Arabic/English name so
 * status is never communicated by color alone.
 */
export function MapLegend({ id, className }: MapLegendProps) {
  const { t } = useTranslation('map')
  const generatedId = useId()
  const legendId = id ?? generatedId
  const titleId = `${legendId}-title`

  return (
    <section
      id={legendId}
      aria-labelledby={titleId}
      className={cn('geo-map-legend', className)}
    >
      <h2 id={titleId} className="geo-map-legend__title">
        {t('legend.title')}
      </h2>
      <ul className="geo-map-legend__list">
        {ASSET_STATUS_OPTIONS.map(({ value }) => {
          const definition = getStatusMarkerDefinition(value)

          return (
            <li
              key={value}
              className="geo-map-legend__item"
              data-status={value}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'geo-map-legend__swatch',
                  definition.modifierClassName,
                )}
              />
              <span aria-hidden="true" className="geo-map-legend__glyph">
                {definition.glyph}
              </span>
              <span>{t(definition.labelKey)}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
