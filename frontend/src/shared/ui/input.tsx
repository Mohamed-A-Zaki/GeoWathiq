import * as React from 'react'
import { cn } from '@/shared/lib/cn'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-[var(--input-height-md)] w-full min-w-0 rounded-[var(--input-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-1 text-base text-[var(--input-fg)] shadow-none transition-colors duration-fast outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-[var(--input-placeholder)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-[var(--color-surface-muted)] disabled:text-[var(--color-text-disabled)] md:text-sm',
        'focus-visible:border-[var(--input-border-focus)]',
        'aria-invalid:border-[var(--color-status-out-fg)]',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
