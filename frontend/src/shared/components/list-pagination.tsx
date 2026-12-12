import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getCurrentLanguage } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from '@/shared/ui/pagination'

export interface ListPaginationLabels {
  label: string
  previous: string
  next: string
  goToPage: (page: number) => string
}

interface ListPaginationProps {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  labels: ListPaginationLabels
}

/**
 * Compact shadcn pagination for registry lists. Previous/next arrows mirror
 * with the page direction (DS-016, DS-018) and the current page is marked.
 */
export function ListPagination({
  page,
  pageCount,
  onPageChange,
  labels,
}: ListPaginationProps) {
  const isRtl = getCurrentLanguage() === 'ar'
  const PreviousIcon = isRtl ? ChevronRight : ChevronLeft
  const NextIcon = isRtl ? ChevronLeft : ChevronRight

  if (pageCount <= 1) {
    return null
  }

  return (
    <Pagination aria-label={labels.label}>
      <PaginationContent>
        <PaginationItem>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={labels.previous}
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
                aria-label={labels.goToPage(item)}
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
            aria-label={labels.next}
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
