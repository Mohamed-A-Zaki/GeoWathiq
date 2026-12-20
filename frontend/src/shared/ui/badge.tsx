/* eslint-disable react-refresh/only-export-components */
import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib/cn'
import { Slot } from 'radix-ui'

const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center justify-center gap-[var(--badge-gap)] overflow-hidden rounded-[var(--badge-radius)] border px-[var(--badge-padding-inline)] py-[var(--badge-padding-block)] text-[length:var(--badge-font)] leading-[var(--badge-line-height)] font-semibold whitespace-nowrap transition-colors duration-fast [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-primary text-primary-foreground [a&]:hover:bg-primary/90',
        secondary:
          'border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90',
        destructive:
          'border-transparent bg-destructive text-white [a&]:hover:bg-destructive/90',
        outline:
          'border-border text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
        ghost:
          'border-transparent [a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
        link: 'border-transparent text-primary underline-offset-4 [a&]:hover:underline',
        good: 'border-[var(--badge-border-good)] bg-[var(--badge-bg-good)] text-[var(--badge-fg-good)]',
        maintenance:
          'border-[var(--badge-border-maintenance)] bg-[var(--badge-bg-maintenance)] text-[var(--badge-fg-maintenance)]',
        out: 'border-[var(--badge-border-out)] bg-[var(--badge-bg-out)] text-[var(--badge-fg-out)]',
        info: 'border-[var(--badge-border-info)] bg-[var(--badge-bg-info)] text-[var(--badge-fg-info)]',
        neutral:
          'border-[var(--badge-border-neutral)] bg-[var(--badge-bg-neutral)] text-[var(--badge-fg-neutral)]',
        role: 'border-[var(--badge-border-role)] bg-[var(--badge-bg-role)] text-[var(--badge-fg-role)]',
        roleAdmin:
          'border-[var(--badge-border-role-admin)] bg-[var(--badge-bg-role-admin)] text-[var(--badge-fg-role-admin)]',
        active:
          'border-[var(--badge-border-active)] bg-[var(--badge-bg-active)] text-[var(--badge-fg-active)]',
        inactive:
          'border-[var(--badge-border-inactive)] bg-[var(--badge-bg-inactive)] text-[var(--badge-fg-inactive)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function Badge({
  className,
  variant = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span'

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
