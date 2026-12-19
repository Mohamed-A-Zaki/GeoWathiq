import type { CSSProperties } from 'react'
import {
  CircleAlertIcon,
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  TriangleAlertIcon,
} from 'lucide-react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

export interface AppToasterProps extends ToasterProps {
  /** Localized accessible name for the dismiss button on each toast. */
  closeButtonAriaLabel?: string
  /** Localized accessible name for the toast region. */
  containerAriaLabel?: string
}

/*
 * Light theme only (DS-006). Placement is bottom-end above content at
 * z.toast; success toasts stay at least 5s and errors persist until dismissed
 * (DS-032). Surface, spacing, and status colors follow DS-040 (components.md
 * Toast): neutral-900 base, success #115E3B, error #8E1B1B.
 */
const Toaster = ({
  closeButtonAriaLabel,
  containerAriaLabel,
  toastOptions,
  position = 'bottom-right',
  style,
  ...props
}: AppToasterProps) => {
  return (
    <Sonner
      theme="light"
      position={position}
      closeButton
      className="toaster group"
      containerAriaLabel={containerAriaLabel}
      toastOptions={{
        ...toastOptions,
        closeButtonAriaLabel,
        classNames: {
          toast:
            'max-w-[var(--toast-max-width)] gap-[var(--toast-gap)] rounded-[var(--toast-radius)] px-[14px] py-[10px] text-[length:var(--toast-font)] shadow-[var(--toast-shadow)]',
          success: '!bg-[var(--toast-success-bg)] !text-[var(--toast-fg)]',
          error: '!bg-[var(--toast-error-bg)] !text-[var(--toast-fg)]',
          info: '!bg-[var(--toast-bg)] !text-[var(--toast-fg)]',
          warning: '!bg-[var(--toast-bg)] !text-[var(--toast-fg)]',
          ...toastOptions?.classNames,
        },
      }}
      icons={{
        success: <CircleCheckIcon className="size-4" aria-hidden="true" />,
        info: <InfoIcon className="size-4" aria-hidden="true" />,
        warning: <TriangleAlertIcon className="size-4" aria-hidden="true" />,
        error: <CircleAlertIcon className="size-4" aria-hidden="true" />,
        loading: (
          <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
        ),
      }}
      style={
        {
          '--normal-bg': 'var(--toast-bg)',
          '--normal-text': 'var(--toast-fg)',
          '--normal-border': 'transparent',
          '--success-bg': 'var(--toast-success-bg)',
          '--success-text': 'var(--toast-fg)',
          '--success-border': 'transparent',
          '--error-bg': 'var(--toast-error-bg)',
          '--error-text': 'var(--toast-fg)',
          '--error-border': 'transparent',
          '--border-radius': 'var(--toast-radius)',
          '--width': 'var(--toast-max-width)',
          '--offset': 'var(--toast-offset)',
          zIndex: 'var(--toast-z)',
          ...style,
        } as CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
