import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib/cn'

const alertVariants = cva(
  'relative grid w-full grid-cols-[0_1fr] items-start gap-x-[var(--alert-gap)] gap-y-0.5 rounded-[var(--alert-radius)] border px-[var(--alert-padding-inline)] py-[var(--alert-padding-block)] text-[length:var(--alert-font)] leading-[var(--alert-line-height)] has-[>svg]:grid-cols-[var(--alert-icon-size)_1fr] [&>svg]:size-[var(--alert-icon-size)] [&>svg]:translate-y-0 [&>svg]:mt-[var(--alert-icon-margin-top)] [&>svg]:text-current',
  {
    variants: {
      variant: {
        default:
          'border-[var(--alert-default-border)] bg-[var(--alert-default-bg)] text-[var(--alert-default-fg)]',
        info: 'border-[var(--alert-info-border)] bg-[var(--alert-info-bg)] text-[var(--alert-info-fg)] [&>svg]:text-current *:data-[slot=alert-description]:text-[var(--alert-info-fg)]',
        success:
          'border-[var(--alert-success-border)] bg-[var(--alert-success-bg)] text-[var(--alert-success-fg)] [&>svg]:text-current *:data-[slot=alert-description]:text-[var(--alert-success-fg)]',
        warning:
          'border-[var(--alert-warning-border)] bg-[var(--alert-warning-bg)] text-[var(--alert-warning-fg)] [&>svg]:text-current *:data-[slot=alert-description]:text-[var(--alert-warning-fg)]',
        error:
          'border-[var(--color-status-out-border)] bg-[var(--color-status-out-bg)] text-[var(--color-status-out-fg)] [&>svg]:text-current *:data-[slot=alert-description]:text-[var(--color-status-out-fg)]',
        destructive:
          'border-[var(--color-status-out-border)] bg-[var(--color-status-out-bg)] text-[var(--color-status-out-fg)] [&>svg]:text-current *:data-[slot=alert-description]:text-[var(--color-status-out-fg)]',
        danger:
          'border-[var(--color-status-out-border)] bg-[var(--color-status-out-bg)] text-[var(--color-status-out-fg)] [&>svg]:text-current *:data-[slot=alert-description]:text-[var(--color-status-out-fg)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        'col-start-2 line-clamp-1 min-h-4 font-semibold tracking-tight',
        className,
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        'col-start-2 grid justify-items-start gap-1 text-[length:inherit] leading-[inherit] text-muted-foreground [&_p]:leading-[inherit]',
        className,
      )}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription }
