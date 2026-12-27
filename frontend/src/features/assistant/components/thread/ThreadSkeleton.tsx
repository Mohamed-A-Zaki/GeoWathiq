import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/cn'
import { Skeleton } from '@/shared/ui/skeleton'

/**
 * Loading transcript placeholder (DS-053): skeleton bubbles that mirror the
 * eventual bubble layout so loading causes no layout jump.
 */
export function ThreadSkeleton({ className }: { className?: string }) {
  const { t } = useTranslation('assistant')

  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-[var(--assistant-thread-gap)]',
        className,
      )}
    >
      <p role="status" className="sr-only">
        {t('thread.loading')}
      </p>
      <div
        aria-hidden="true"
        data-slot="thread-skeleton"
        className="flex min-w-0 flex-col gap-[var(--assistant-thread-gap)]"
      >
        <div className="flex min-w-0 max-w-[var(--assistant-bubble-max-width)] items-start gap-[var(--assistant-bubble-gap)] max-[640px]:max-w-[var(--assistant-bubble-max-width-mobile)]">
          <Skeleton className="size-[var(--assistant-avatar-size)] shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-16 w-full rounded-[var(--assistant-bubble-radius)]" />
          </div>
        </div>
        <div className="flex min-w-0 justify-end">
          <div className="flex w-full min-w-0 max-w-[var(--assistant-bubble-max-width)] flex-col items-end gap-1.5 max-[640px]:max-w-[var(--assistant-bubble-max-width-mobile)]">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-11 w-3/5 rounded-[var(--assistant-bubble-radius)]" />
          </div>
        </div>
        <div className="flex min-w-0 max-w-[var(--assistant-bubble-max-width)] items-start gap-[var(--assistant-bubble-gap)] max-[640px]:max-w-[var(--assistant-bubble-max-width-mobile)]">
          <Skeleton className="size-[var(--assistant-avatar-size)] shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-20 w-full rounded-[var(--assistant-bubble-radius)]" />
          </div>
        </div>
      </div>
    </div>
  )
}
