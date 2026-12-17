import { useTranslation } from 'react-i18next'
import { ASSET_STATUS_OPTIONS } from '@/shared/lib/asset-status'
import { cn } from '@/shared/lib/cn'
import { STATUS_MARKER_STYLES } from './status-marker'

export interface StatusLegendProps {
  /** Id used as the map's `aria-describedby` target. */
  id: string
}

/** Always-visible status key for the map (How step 3, PRD-024). */
export function StatusLegend({ id }: StatusLegendProps) {
  const { t } = useTranslation(['map', 'common'])

  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="rounded-[var(--radius-sm)] border bg-[var(--map-legend-bg)] px-3 py-2"
    >
      <h2
        id={`${id}-title`}
        className="text-sm font-medium text-muted-foreground"
      >
        {t('legend.title')}
      </h2>
      <ul className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
        {ASSET_STATUS_OPTIONS.map((option) => {
          const { icon: Icon, markerClassName } =
            STATUS_MARKER_STYLES[option.value]

          return (
            <li key={option.value} className="flex items-center gap-2 text-sm">
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-6 shrink-0 items-center justify-center rounded-full',
                  markerClassName,
                )}
              >
                <Icon className="size-4 text-[var(--color-map-marker-glyph)]" />
              </span>
              <span>{t(option.labelKey, { ns: 'common' })}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
