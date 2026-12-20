import { cn } from '@/shared/lib/cn'

interface CharacterCounterProps {
  value: string | undefined
  max: number
  className?: string
}

/**
 * Live character counter for account form fields (DS-040): x/max in muted
 * tabular numerals, switching to the danger token past the limit.
 */
export function CharacterCounter({
  value = '',
  max,
  className,
}: CharacterCounterProps) {
  const length = [...value].length
  const over = length > max

  return (
    <span
      data-slot="field-counter"
      aria-live="polite"
      className={cn(
        'shrink-0 text-[length:var(--field-counter-size)] leading-[1.5] text-[var(--field-counter-fg)] tabular-nums',
        over && 'font-semibold text-[var(--field-counter-over-fg)]',
        className,
      )}
    >
      {length}/{max}
    </span>
  )
}
