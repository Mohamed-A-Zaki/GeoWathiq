import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface BidiTextProps extends Omit<
  ComponentPropsWithoutRef<'bdi'>,
  'children'
> {
  children: ReactNode
}

/**
 * Isolates a data token (username, asset number, or mixed-script text) from
 * the surrounding sentence direction without changing the page direction
 * (DS-018, DS-023, DS-031).
 */
export function BidiText({ className, children, ...props }: BidiTextProps) {
  return (
    <bdi className={cn('[unicode-bidi:isolate]', className)} {...props}>
      {children}
    </bdi>
  )
}
