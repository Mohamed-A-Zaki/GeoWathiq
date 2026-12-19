import * as React from 'react'
import { cn } from '@/shared/lib/cn'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex field-sizing-content min-h-[var(--input-textarea-min-height)] w-full resize-y rounded-[var(--input-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] px-[var(--input-padding-inline)] py-[var(--input-padding-block)] text-[length:var(--input-font)] leading-relaxed text-[var(--input-fg)] shadow-none transition-[border-color,box-shadow,background-color] duration-fast ease-out outline-none placeholder:text-[var(--input-placeholder)] focus-visible:border-[var(--input-border-focus)] focus-visible:shadow-[var(--color-focus-shadow)] focus-visible:outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-[var(--input-disabled-border)] disabled:bg-[var(--input-disabled-bg)] disabled:text-[var(--input-disabled-fg)] read-only:border-[var(--input-disabled-border)] read-only:bg-[var(--input-disabled-bg)] read-only:text-[var(--input-disabled-fg)] aria-invalid:border-[var(--color-danger-700)]',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
