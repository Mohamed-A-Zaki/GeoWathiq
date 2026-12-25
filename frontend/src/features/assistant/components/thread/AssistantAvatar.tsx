import { Sparkles } from 'lucide-react'
import { cn } from '@/shared/lib/cn'

/**
 * Decorative 26px assistant mark shown beside assistant bubbles (DS-048).
 * The speaker name is rendered in text next to the bubble, so the mark stays
 * hidden from assistive technology.
 */
export function AssistantAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-slot="assistant-avatar"
      className={cn(
        'inline-flex size-[var(--assistant-avatar-size)] shrink-0 items-center justify-center rounded-full bg-[var(--assistant-avatar-bg)] text-[var(--assistant-avatar-fg)]',
        className,
      )}
    >
      <Sparkles aria-hidden="true" className="size-3.5" />
    </span>
  )
}
