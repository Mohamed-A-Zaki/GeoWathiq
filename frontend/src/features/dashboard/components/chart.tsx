import type { ReactElement } from 'react'
import { ResponsiveContainer } from 'recharts'
import { cn } from '@/shared/lib/cn'

interface ChartContainerProps {
  children: ReactElement
  className?: string
  height?: number
  testId?: string
}

/**
 * Thin shadcn-style chart shell around Recharts (DS-022): one sized, responsive
 * container so every dashboard chart shares the same layout contract.
 */
export function ChartContainer({
  children,
  className,
  height = 240,
  testId,
}: ChartContainerProps) {
  return (
    <div
      data-slot="chart"
      data-testid={testId}
      // The exact numbers live in the table alternative below the chart, so the
      // chart itself is decorative for assistive technology (components.md).
      aria-hidden="true"
      className={cn('w-full text-xs text-muted-foreground', className)}
      style={{ height }}
    >
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  )
}
