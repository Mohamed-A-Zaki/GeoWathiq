import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { normalizeLanguage } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import type { DashboardCategoryCount } from '../types'
import { CountTable } from './count-table'

const CategoryBarChart = lazy(async () => ({
  default: (await import('./dashboard-charts')).CategoryBarChart,
}))

interface CategoryBreakdownProps {
  categories: readonly DashboardCategoryCount[]
  isAdmin: boolean
}

export function CategoryBreakdown({
  categories,
  isAdmin,
}: CategoryBreakdownProps) {
  const { t, i18n } = useTranslation('dashboard')
  const language = normalizeLanguage(i18n.language)
  const tableRows = categories.map((category) => ({
    key: category.categoryId,
    label: language === 'ar' ? category.nameAr : category.nameEn,
    count: category.count,
  }))

  return (
    <section
      aria-labelledby="dashboard-category-title"
      className="flex min-w-0 flex-col gap-4"
    >
      <Card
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

        <Suspense fallback={<div style={{ height: 280 }} />}>
          <CategoryBarChart rows={tableRows} />
        </Suspense>
      </Card>
      <Card className="min-w-0 gap-0 overflow-hidden rounded-[var(--radius-lg)] py-0">
        <CountTable
          testId="category-table"
          caption={t('byCategory.tableCaption')}
          labelHeader={t('byCategory.labelColumn')}
          countHeader={t('byCategory.countColumn')}
          rows={tableRows}
        />
      </Card>
    </section>
  )
}
