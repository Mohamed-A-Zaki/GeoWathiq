/* eslint-disable react-refresh/only-export-components */
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { i18n, getCurrentLanguage } from '@/shared/i18n'
import { formatNumber } from '@/shared/i18n/formatters'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from '@/shared/ui/pagination'

export interface PaginationRange {
  from: number
  to: number
  total: number
}

export interface PaginationControlsLabels {
  label: string
  previous: string
  next: string
  goToPage: (page: number) => string
  /** Formats the range line; defaults to the shared common range template. */
  range?: (values: { from: string; to: string; total: string }) => string
  /** Accessible label for an ellipsis; defaults to the common label. */
  morePages?: string
}

export interface PaginationControlsProps {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  labels: PaginationControlsLabels
  /** Range line values; hidden when omitted or when there is no data. */
  range?: PaginationRange | null
  className?: string
  /**
   * `bar` renders the DS-040 asset registry pagination bar (range and
   * controls on one wrapping row, labeled previous/next buttons).
   */
  variant?: 'default' | 'bar'
  /** Keeps the navigation visible even when there is only one non-empty page. */
  showNavigationWhenSinglePage?: boolean
}

/**
 * Shared list pagination (DS-037): a live range line, numbered page buttons
 * with ellipses for long page sets, a marked current page, and previous/next
 * controls ordered for the active reading direction with mirrored chevrons.
 */
export function PaginationControls({
  page,
  pageCount,
  onPageChange,
  labels,
  range,
  className,
  variant = 'default',
  showNavigationWhenSinglePage = false,
}: PaginationControlsProps) {
  const language = getCurrentLanguage()
  const isRtl = language === 'ar'
  const PreviousIcon = isRtl ? ChevronRight : ChevronLeft
  const NextIcon = isRtl ? ChevronLeft : ChevronRight
  const formatRange =
    labels.range ??
    ((values: { from: string; to: string; total: string }) =>
      i18n.t('pagination.range', { ns: 'common', ...values }))
  const morePagesLabel =
    labels.morePages ?? i18n.t('pagination.morePages', { ns: 'common' })
  const showRange =
    range !== undefined &&
    range !== null &&
    range.total > 0 &&
    range.to >= range.from
  const isBar = variant === 'bar'
  const showNavigation = pageCount > 1 || showNavigationWhenSinglePage
  const rangeLine = showRange ? (
    <p
      className={
        isBar
          ? 'text-[length:var(--pagination-range-font)] text-[var(--pagination-range-fg)]'
          : 'text-sm text-muted-foreground'
      }
      aria-live="polite"
    >
      {formatRange({
        from: formatNumber(range.from, undefined, language),
        to: formatNumber(range.to, undefined, language),
        total: formatNumber(range.total, undefined, language),
      })}
    </p>
  ) : null

  const previousIcon = <PreviousIcon aria-hidden="true" />
  const nextIcon = <NextIcon aria-hidden="true" />

  const navigation = showNavigation ? (
    <Pagination aria-label={labels.label}>
      <PaginationContent
        className={
          isBar ? 'justify-end gap-[var(--pagination-pages-gap)]' : undefined
        }
      >
        <PaginationItem>
          {isBar ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-[var(--pagination-button-size)] border-[var(--color-border-default)] px-[10px] text-[length:var(--pagination-button-font)]"
              aria-label={labels.previous}
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              {previousIcon}
              <span>{labels.previous}</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={labels.previous}
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              {previousIcon}
            </Button>
          )}
        </PaginationItem>

        {pageItems(page, pageCount).map((item, index) =>
          item === 'ellipsis' ? (
            <PaginationItem key={`ellipsis-${index}`}>
              <PaginationEllipsis label={morePagesLabel} />
            </PaginationItem>
          ) : (
            <PaginationItem key={item}>
              <Button
                type="button"
                variant={
                  item === page ? (isBar ? 'default' : 'outline') : 'ghost'
                }
                size={isBar ? 'icon-sm' : 'icon'}
                className={
                  isBar
                    ? 'h-[var(--pagination-button-size)] min-w-[var(--pagination-button-size)] rounded-[var(--pagination-button-radius)] px-[var(--pagination-button-padding-inline)] text-[length:var(--pagination-button-font)]'
                    : undefined
                }
                aria-current={item === page ? 'page' : undefined}
                aria-label={labels.goToPage(item)}
                onClick={() => onPageChange(item)}
              >
                {formatNumber(item, undefined, language)}
              </Button>
            </PaginationItem>
          ),
        )}

        <PaginationItem>
          {isBar ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-[var(--pagination-button-size)] border-[var(--color-border-default)] px-[10px] text-[length:var(--pagination-button-font)]"
              aria-label={labels.next}
              disabled={page >= pageCount}
              onClick={() => onPageChange(page + 1)}
            >
              <span>{labels.next}</span>
              {nextIcon}
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={labels.next}
              disabled={page >= pageCount}
              onClick={() => onPageChange(page + 1)}
            >
              {nextIcon}
            </Button>
          )}
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  ) : null

  if (isBar) {
    return (
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-[var(--pagination-gap)] border-t border-[var(--pagination-border)] p-[var(--pagination-padding)]',
          className,
        )}
      >
        {rangeLine}
        {navigation}
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {rangeLine}
      {navigation}
    </div>
  )
}

/**
 * Page numbers with ellipses when the page count is large. Up to seven pages
 * render every page; longer sets keep the first, last, and neighbors of the
 * current page with an ellipsis in each gap.
 */
export function pageItems(
  page: number,
  pageCount: number,
): Array<number | 'ellipsis'> {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1)
  }

  const candidates = new Set<number>([1, pageCount, page - 1, page, page + 1])
  const sorted = [...candidates]
    .filter((candidate) => candidate >= 1 && candidate <= pageCount)
    .sort((a, b) => a - b)
  const items: Array<number | 'ellipsis'> = []
  let previous = 0

  for (const candidate of sorted) {
    if (previous > 0 && candidate - previous > 1) {
      items.push('ellipsis')
    }
    items.push(candidate)
    previous = candidate
  }

  return items
}
