import * as React from 'react'
import { cn } from '@/shared/lib/cn'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-[var(--input-height-md)] w-full min-w-0 rounded-[var(--input-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] px-[var(--input-padding-inline)] py-[var(--input-padding-block)] text-[length:var(--input-font)] text-[var(--input-fg)] shadow-none transition-[border-color,box-shadow,background-color] duration-fast ease-out outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-[length:var(--text-md)] file:font-medium file:text-foreground placeholder:text-[var(--input-placeholder)] focus-visible:border-[var(--input-border-focus)] focus-visible:shadow-[var(--color-focus-shadow)] focus-visible:outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-[var(--input-disabled-border)] disabled:bg-[var(--input-disabled-bg)] disabled:text-[var(--input-disabled-fg)] read-only:border-[var(--input-disabled-border)] read-only:bg-[var(--input-disabled-bg)] read-only:text-[var(--input-disabled-fg)] aria-invalid:border-[var(--color-danger-700)]',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
