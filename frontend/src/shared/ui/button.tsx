/* eslint-disable react-refresh/only-export-components */
import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib/cn'
import { Slot } from 'radix-ui'

const buttonVariants = cva(
  "touch-hit-area relative inline-flex shrink-0 items-center justify-center gap-[var(--button-gap)] rounded-[var(--button-radius)] border text-[length:var(--button-font-md)] font-medium whitespace-nowrap transition-colors duration-fast ease-out outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-[var(--button-disabled-opacity)] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[var(--icon-size-sm)]",
  {
    variants: {
      variant: {
        // Primary action (DS-040 Button: primary is the default variant).
        default:
          'border-[var(--button-primary-bg)] bg-[var(--button-primary-bg)] text-[var(--button-primary-fg)] hover:border-[var(--button-primary-bg-hover)] hover:bg-[var(--button-primary-bg-hover)] active:border-[var(--button-primary-bg-active)] active:bg-[var(--button-primary-bg-active)]',
        primary:
          'border-[var(--button-primary-bg)] bg-[var(--button-primary-bg)] text-[var(--button-primary-fg)] hover:border-[var(--button-primary-bg-hover)] hover:bg-[var(--button-primary-bg-hover)] active:border-[var(--button-primary-bg-active)] active:bg-[var(--button-primary-bg-active)]',
        // Secondary action is the outline style, mapped to the secondary tokens.
        secondary:
          'border-[var(--button-secondary-border)] bg-[var(--button-secondary-bg)] text-[var(--button-secondary-fg)] hover:border-[var(--button-secondary-border-hover)] hover:bg-[var(--button-secondary-bg-hover)] active:bg-[var(--color-neutral-100)]',
        outline:
          'border-[var(--button-secondary-border)] bg-[var(--button-secondary-bg)] text-[var(--button-secondary-fg)] hover:border-[var(--button-secondary-border-hover)] hover:bg-[var(--button-secondary-bg-hover)] active:bg-[var(--color-neutral-100)]',
        ghost:
          'border-transparent bg-transparent text-[var(--button-ghost-fg)] hover:bg-[var(--button-ghost-bg-hover)] hover:text-[var(--color-text-primary)]',
        danger:
          'border-[var(--button-destructive-bg)] bg-[var(--button-destructive-bg)] text-[var(--button-destructive-fg)] hover:border-[var(--button-destructive-bg-hover)] hover:bg-[var(--button-destructive-bg-hover)] active:bg-[var(--color-action-destructive)]',
        destructive:
          'border-[var(--button-destructive-bg)] bg-[var(--button-destructive-bg)] text-[var(--button-destructive-fg)] hover:border-[var(--button-destructive-bg-hover)] hover:bg-[var(--button-destructive-bg-hover)] active:bg-[var(--color-action-destructive)]',
        link: 'border-transparent bg-transparent px-0 text-[var(--color-text-link)] underline-offset-4 hover:text-[var(--color-text-link-hover)] hover:underline',
      },
      size: {
        // md is the design-system name; default keeps the shadcn default API.
        default:
          'h-[var(--button-height-md)] px-[var(--button-padding-inline-md)]',
        md: 'h-[var(--button-height-md)] px-[var(--button-padding-inline-md)]',
        xs: "h-6 gap-1 rounded-[var(--button-radius)] px-2 text-[length:var(--text-xs)] [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-[var(--button-height-sm)] rounded-[var(--button-radius)] px-[var(--button-padding-inline-sm)] text-[length:var(--button-font-sm)]',
        lg: 'h-10 rounded-[var(--button-radius)] px-6',
        icon: 'size-[var(--button-icon-size)] p-0',
        'icon-xs':
          "size-6 rounded-[var(--button-radius)] p-0 [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-[var(--button-icon-size)] p-0',
        'icon-lg': 'size-10 p-0',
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
