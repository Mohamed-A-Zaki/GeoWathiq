import { cn } from '@/shared/lib/cn'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        'skeleton-shimmer h-[var(--skeleton-height)] rounded-[var(--skeleton-radius)] bg-[var(--color-neutral-100)]',
        className,
      )}
      {...props}
    />
  )
}

export { Skeleton }
