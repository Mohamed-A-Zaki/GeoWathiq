import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merge conditional class names and resolve conflicting Tailwind utilities.
 * shadcn/ui primitives consume this single helper (ARCH-021).
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
