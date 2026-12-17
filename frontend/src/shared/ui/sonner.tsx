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
 * (DS-032). The toast surface resolves through the shadcn variables mapped to
 * the GeoWathiq semantic tokens in theme.css.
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
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
          zIndex: 'var(--z-toast)',
          ...style,
        } as CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
