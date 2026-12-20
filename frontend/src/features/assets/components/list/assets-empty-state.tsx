import { PackageOpen, Plus, Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Button } from '@/shared/ui/button'

interface AssetsEmptyStateProps {
  /** True when any search or filter is active. */
  filtered: boolean
  canManage: boolean
  onClearFilters: () => void
}

/**
 * DS-040 asset registry empty state: search glyph in a soft circle, title and
 * body, and a clear-filters secondary action when filters are active. The
 * registry shows no pagination alongside an empty state.
 */
export function AssetsEmptyState({
  filtered,
  canManage,
  onClearFilters,
}: AssetsEmptyStateProps) {
  const { t } = useTranslation('assets')
  const Icon = filtered ? Search : PackageOpen

  return (
    <div role="status" className="px-5 py-9 text-center">
      <div className="mx-auto mb-2.5 grid size-11 place-items-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-disabled)]">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <strong className="block text-[14px] font-semibold text-[var(--color-text-primary)]">
        {filtered ? t('noResults.title') : t('emptyTitle')}
      </strong>
      <p className="mx-auto mt-0.5 max-w-[340px] text-[12.5px] text-[var(--color-text-muted)]">
        {filtered
          ? t('noResults.body')
          : canManage
            ? t('empty')
            : t('emptyViewer')}
      </p>
      {filtered ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="mt-3 h-9 border-[var(--color-secondary-200)] px-3 text-[12.5px] text-[var(--color-secondary-700)]"
          onClick={onClearFilters}
        >
          <X className="size-4" aria-hidden="true" />
          <span>{t('filters.clear')}</span>
        </Button>
      ) : canManage ? (
        <Button asChild size="sm" className="mt-3 h-9 px-3 text-[12.5px]">
          <Link to="/assets/new">
            <Plus className="size-4" aria-hidden="true" />
            <span>{t('add')}</span>
          </Link>
        </Button>
      ) : null}
    </div>
  )
}
