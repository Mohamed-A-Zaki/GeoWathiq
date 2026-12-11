import * as React from 'react'
import { cn } from '@/shared/lib/cn'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex field-sizing-content min-h-16 w-full rounded-[var(--input-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2 text-base text-[var(--input-fg)] shadow-none transition-colors duration-fast outline-none placeholder:text-[var(--input-placeholder)] focus-visible:border-[var(--input-border-focus)] disabled:cursor-not-allowed disabled:bg-[var(--color-surface-muted)] disabled:text-[var(--color-text-disabled)] aria-invalid:border-[var(--color-status-out-fg)] md:text-sm',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
