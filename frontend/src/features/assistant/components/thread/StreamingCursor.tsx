import { cn } from '@/shared/lib/cn'

/**
 * Inline 2px x 1em cursor following streamed assistant text (DS-048). It is
 * decorative and stops blinking under reduced motion.
 */
export function StreamingCursor({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-slot="streaming-cursor"
      className={cn(
        'ms-0.5 inline-block h-[var(--assistant-cursor-height)] w-[var(--assistant-cursor-width)] animate-pulse bg-[var(--assistant-cursor-bg)] align-text-bottom motion-reduce:animate-none [animation-duration:var(--assistant-streaming-duration)]',
        className,
      )}
    />
  )
}
