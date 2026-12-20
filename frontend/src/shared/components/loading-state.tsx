import { cn } from '@/shared/lib/cn'
import { Skeleton } from '@/shared/ui/skeleton'

export interface LoadingStateProps {
  /** Localized loading message announced to assistive technology. */
  label: string
  /** Number of skeleton rows; matches the compact table density (DS-038). */
  rows?: number
  className?: string
}

/**
 * Explicit loading state for list tables (DS-038): neutral shimmer rows that
 * mirror the compact table density plus a screen-reader status announcement.
 */
export function LoadingState({
  label,
  rows = 5,
  className,
}: LoadingStateProps) {
  return (
    <>
      <span role="status" className="sr-only">
        {label}
      </span>
      <div aria-hidden="true" className={cn('flex flex-col gap-2', className)}>
        {Array.from({ length: rows }, (_, index) => (
          <Skeleton key={index} className="h-8 w-full" />
        ))}
      </div>
    </>
  )
}
