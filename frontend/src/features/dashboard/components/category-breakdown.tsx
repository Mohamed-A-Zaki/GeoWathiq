import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { formatNumber } from '@/shared/i18n/formatters'
import { normalizeLanguage } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import type { DashboardCategoryCount } from '../types'
import { CountTable } from './count-table'

interface CategoryBreakdownProps {
  categories: readonly DashboardCategoryCount[]
  isAdmin: boolean
}

/**
 * Category breakdown card (PRD-029, PRD-030, DS-033, DS-040): every category
 * including zero counts, in a 260px scrollable list. Each bar row also shows
 * the localized name and exact count as text, and a visually hidden table
 * carries the same complete summary for assistive technology. System Admin
 * sees the prototype's "View all" link.
 */
export function CategoryBreakdown({
  categories,
  isAdmin,
}: CategoryBreakdownProps) {
  const { t, i18n } = useTranslation('dashboard')
  const language = normalizeLanguage(i18n.language)
  const maxCount = Math.max(1, ...categories.map((category) => category.count))
  const tableRows = categories.map((category) => ({
    key: category.categoryId,
    label: language === 'ar' ? category.nameAr : category.nameEn,
    count: category.count,
  }))

  return (
    <Card
      role="region"
      aria-labelledby="dashboard-category-title"
      data-testid="category-card"
      className="gap-0 overflow-hidden rounded-[var(--radius-lg)] py-0"
    >
      <div className="flex items-center justify-between gap-[10px] border-b border-[var(--color-border-default)] px-4 py-[14px]">
        <div className="min-w-0">
          <h2 id="dashboard-category-title" className="text-sm font-semibold">
            {t('byCategory.title')}
          </h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            {t('byCategory.meta')}
          </p>
        </div>
        {isAdmin ? (
          <Button asChild variant="secondary" size="sm" className="shrink-0">
            <Link to="/categories" data-testid="category-view-all">
              {t('byCategory.viewAll')}
            </Link>
          </Button>
        ) : null}
      </div>

      <ul
        data-testid="category-list"
        tabIndex={0}
        aria-label={t('byCategory.title')}
        className="max-h-[260px] overflow-y-auto"
      >
        {categories.map((category) => {
          const name = language === 'ar' ? category.nameAr : category.nameEn
          const width =
            category.count === 0 ? 0 : (category.count / maxCount) * 100

          return (
            <li
              key={category.categoryId}
              data-testid={`category-row-${category.categoryId}`}
              className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-b border-[var(--color-neutral-200)] px-4 py-[9px] last:border-b-0"
            >
              <span className="min-w-0 text-[13px] font-medium [overflow-wrap:anywhere]">
                {name}
              </span>
              <span className="text-[13px] font-bold tabular-nums">
                {formatNumber(category.count, undefined, i18n.language)}
              </span>
              <div
                aria-hidden="true"
                className="col-span-full h-1.5 overflow-hidden rounded-full bg-[var(--color-neutral-100)]"
              >
                <div
                  data-testid={`category-bar-${category.categoryId}`}
                  className="h-full rounded-full bg-[var(--color-primary-600)]"
                  style={{ width: `${width}%` }}
                />
              </div>
            </li>
          )
        })}
      </ul>

      <div className="sr-only">
        <CountTable
          testId="category-table"
          caption={t('byCategory.tableCaption')}
          labelHeader={t('byCategory.labelColumn')}
          countHeader={t('byCategory.countColumn')}
          rows={tableRows}
        />
      </div>
    </Card>
  )
}
