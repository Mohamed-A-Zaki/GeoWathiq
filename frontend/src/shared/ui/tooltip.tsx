'use client'

import * as React from 'react'
import { cn } from '@/shared/lib/cn'
import { Direction, Tooltip as TooltipPrimitive } from 'radix-ui'

/** Shared open delay (ms) used by the app-level `TooltipProvider` (DS-031). */
const TOOLTIP_DELAY_DURATION = 300

/** Offset and viewport padding shared by every row-action tooltip. */
const ROW_ACTION_TOOLTIP_SIDE_OFFSET = 6
const ROW_ACTION_TOOLTIP_COLLISION_PADDING = 8

function TooltipProvider({
  delayDuration = TOOLTIP_DELAY_DURATION,
  disableHoverableContent = true,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      disableHoverableContent={disableHoverableContent}
      {...props}
    />
  )
}

function Tooltip({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

function TooltipContent({
  className,
  sideOffset = 0,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  const dir = Direction.useDirection()

  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        dir={dir}
        sideOffset={sideOffset}
        className={cn(
          'z-[var(--z-overlay)] w-fit origin-(--radix-tooltip-content-transform-origin) animate-in rounded-[var(--radius-md)] bg-[var(--color-neutral-900)] px-3 py-1.5 text-[length:var(--text-sm)] text-balance text-[var(--color-neutral-0)] shadow-[var(--shadow-md)] fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
          className,
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow className="z-[var(--z-overlay)] size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-[var(--color-neutral-900)] fill-[var(--color-neutral-900)]" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  )
}

interface RowActionTooltipProps {
  /** Localized action label shown in the tooltip and used as the button name. */
  label: string
  /** The row action trigger; may be a focusable wrapper around a disabled button. */
  children: React.ReactElement
}

/**
 * Shared styled tooltip for table row icon actions (DS-031, DS-040,
 * components.md Icon button). Opens on hover and keyboard focus with the same
 * localized label as the action's `aria-label`, renders above the row with
 * viewport collision padding, and replaces native `title` tooltips. Requires
 * an ancestor `TooltipProvider` (mounted once by `AppProviders`).
 */
function RowActionTooltip({ label, children }: RowActionTooltipProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side="top"
        sideOffset={ROW_ACTION_TOOLTIP_SIDE_OFFSET}
        collisionPadding={ROW_ACTION_TOOLTIP_COLLISION_PADDING}
      >
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

export {
  RowActionTooltip,
  TOOLTIP_DELAY_DURATION,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
}
