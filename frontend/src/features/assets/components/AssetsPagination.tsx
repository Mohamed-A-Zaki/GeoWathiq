import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getCurrentLanguage } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from '@/shared/ui/pagination'

interface AssetsPaginationProps {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
}

/**
 * Compact shadcn pagination for the asset list. Previous/next arrows mirror
 * with the page direction (DS-016, DS-018) and the current page is marked.
 */
export function AssetsPagination({
  page,
  pageCount,
  onPageChange,
}: AssetsPaginationProps) {
  const { t } = useTranslation('assets')
  const isRtl = getCurrentLanguage() === 'ar'
  const PreviousIcon = isRtl ? ChevronRight : ChevronLeft
  const NextIcon = isRtl ? ChevronLeft : ChevronRight

  if (pageCount <= 1) {
    return null
  }

  return (
    <Pagination aria-label={t('pagination.label')}>
      <PaginationContent>
        <PaginationItem>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('pagination.previous')}
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <PreviousIcon aria-hidden="true" />
          </Button>
        </PaginationItem>

        {pageItems(page, pageCount).map((item, index) =>
          item === 'ellipsis' ? (
            <PaginationItem key={`ellipsis-${index}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={item}>
              <Button
                type="button"
                variant={item === page ? 'outline' : 'ghost'}
                size="icon"
                aria-current={item === page ? 'page' : undefined}
                aria-label={t('pagination.goToPage', { page: item })}
                onClick={() => onPageChange(item)}
              >
                {item}
              </Button>
            </PaginationItem>
          ),
        )}

        <PaginationItem>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('pagination.next')}
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            <NextIcon aria-hidden="true" />
          </Button>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}

/** Page numbers with ellipses when the page count is large. */
function pageItems(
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
