import { cn } from '@/shared/lib/cn'

const DOT_CLASSES = [
  '[animation-delay:0ms]',
  '[animation-delay:160ms]',
  '[animation-delay:320ms]',
] as const

/**
 * Decorative three-dot pulse shown before the first streamed token (DS-048).
 * The pulse stops under reduced motion; the composer exposes the polite
 * "Assistant is replying..." status text.
 */
export function AssistantTypingIndicator({
  className,
}: {
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      data-slot="assistant-typing-indicator"
      className={cn(
        'inline-flex items-center gap-[var(--assistant-typing-dot-gap)] py-1',
        className,
      )}
    >
      {DOT_CLASSES.map((delayClass) => (
        <span
          key={delayClass}
          data-slot="assistant-typing-dot"
          className={cn(
            'size-[var(--assistant-typing-dot-size)] animate-pulse rounded-full bg-[var(--assistant-typing-dot-bg)] motion-reduce:animate-none [animation-duration:var(--assistant-streaming-duration)]',
            delayClass,
          )}
        />
      ))}
    </span>
  )
}
