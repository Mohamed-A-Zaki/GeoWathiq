/* eslint-disable react-refresh/only-export-components */
import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib/cn'
import { Slot } from 'radix-ui'

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-[var(--button-radius)] text-sm font-medium whitespace-nowrap transition-colors duration-fast outline-none disabled:pointer-events-none disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Primary action (DS-016 Button: primary is the default variant).
        default:
          'bg-[var(--button-primary-bg)] text-[var(--button-primary-fg)] hover:bg-[var(--button-primary-bg-hover)] active:bg-[var(--color-action-primary-active)] disabled:bg-[var(--color-action-primary-disabled)] disabled:text-[var(--color-text-disabled)]',
        primary:
          'bg-[var(--button-primary-bg)] text-[var(--button-primary-fg)] hover:bg-[var(--button-primary-bg-hover)] active:bg-[var(--color-action-primary-active)] disabled:bg-[var(--color-action-primary-disabled)] disabled:text-[var(--color-text-disabled)]',
        // Secondary action is the outline style, mapped to the secondary tokens.
        secondary:
          'border border-[var(--button-secondary-border)] bg-[var(--button-secondary-bg)] text-[var(--button-secondary-fg)] hover:bg-[var(--color-surface-muted)] disabled:border-[var(--color-border-default)] disabled:bg-[var(--color-surface-muted)] disabled:text-[var(--color-text-disabled)]',
        outline:
          'border border-[var(--button-secondary-border)] bg-[var(--button-secondary-bg)] text-[var(--button-secondary-fg)] hover:bg-[var(--color-surface-muted)] disabled:border-[var(--color-border-default)] disabled:bg-[var(--color-surface-muted)] disabled:text-[var(--color-text-disabled)]',
        ghost:
          'hover:bg-accent hover:text-accent-foreground disabled:text-[var(--color-text-disabled)]',
        destructive:
          'bg-[var(--button-destructive-bg)] text-[var(--button-destructive-fg)] hover:bg-[var(--color-action-destructive-hover)] disabled:bg-[var(--color-action-primary-disabled)] disabled:text-[var(--color-text-disabled)]',
        link: 'text-primary underline-offset-4 hover:underline disabled:text-[var(--color-text-disabled)]',
      },
      size: {
        // md is the design-system name; default keeps the shadcn default API.
        default: 'h-[var(--button-height-md)] px-4 py-2 has-[>svg]:px-3',
        md: 'h-[var(--button-height-md)] px-4 py-2 has-[>svg]:px-3',
        xs: "h-6 gap-1 rounded-[var(--button-radius)] px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-[var(--button-height-sm)] gap-1.5 rounded-[var(--button-radius)] px-3 has-[>svg]:px-2.5',
        lg: 'h-10 rounded-[var(--button-radius)] px-6 has-[>svg]:px-4',
        icon: 'size-9',
        'icon-xs':
          "size-6 rounded-[var(--button-radius)] [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8',
        'icon-lg': 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
