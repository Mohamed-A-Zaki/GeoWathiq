import * as React from 'react'
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Direction, Popover } from 'radix-ui'
import { cn } from '@/shared/lib/cn'
import { INTL_LOCALES, RIYADH_TIME_ZONE } from '@/shared/i18n/formatters'
import { normalizeLanguage, type SupportedLanguage } from '@/shared/i18n'

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const WEEKDAY_COUNT = 7
const DAY_CELL_SIZE = '34px'

interface IsoParts {
  year: number
  month: number
  day: number
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function parseIso(value: string): IsoParts | null {
  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) {
    return null
  }

  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])

  if (
    Number.isNaN(year) ||
    month < 0 ||
    month > 11 ||
    day < 1 ||
    day > daysInMonth(year, month)
  ) {
    return null
  }

  return { year, month, day }
}

function toIso({ year, month, day }: IsoParts): string {
  return `${year}-${pad(month + 1)}-${pad(day)}`
}

function displayDate({ year, month, day }: IsoParts): string {
  return `${pad(day)}/${pad(month + 1)}/${year}`
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
}

function weekdayIndex({ year, month, day }: IsoParts): number {
  return new Date(Date.UTC(year, month, day)).getUTCDay()
}

function addDays(parts: IsoParts, amount: number): IsoParts {
  const date = new Date(
    Date.UTC(parts.year, parts.month, parts.day + amount, 12),
  )
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    day: date.getUTCDate(),
  }
}

function addMonths(parts: IsoParts, amount: number): IsoParts {
  const year = parts.year + Math.floor((parts.month + amount) / 12)
  const month = (((parts.month + amount) % 12) + 12) % 12
  const day = Math.min(parts.day, daysInMonth(year, month))
  return { year, month, day }
}

/** Today in Riyadh time (ISO `YYYY-MM-DD`) so "today" matches the display rule. */
function todayIso(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: RIYADH_TIME_ZONE,
  }).formatToParts(new Date())

  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''

  return `${read('year')}-${read('month')}-${read('day')}`
}

/**
 * First weekday of the active locale (Sunday for Arabic, Monday for English).
 * `weekInfo` is used when available with a safe fallback per language.
 */
function firstDayOfWeek(language: SupportedLanguage): number {
  try {
    const locale = new Intl.Locale(INTL_LOCALES[language]) as unknown as {
      weekInfo?: { firstDay?: number }
    }
    const firstDay = locale.weekInfo?.firstDay
    if (typeof firstDay === 'number') {
      return firstDay
    }
  } catch {
    // Fall through to the language fallback below.
  }

  return language === 'ar' ? 0 : 1
}

function monthYearLabel(language: SupportedLanguage, parts: IsoParts): string {
  return new Intl.DateTimeFormat(INTL_LOCALES[language], {
    month: 'long',
    year: 'numeric',
    calendar: 'gregory',
    numberingSystem: 'latn',
    timeZone: RIYADH_TIME_ZONE,
  }).format(new Date(Date.UTC(parts.year, parts.month, 1)))
}

function weekdayLabels(
  language: SupportedLanguage,
  firstDay: number,
): string[] {
  const formatter = new Intl.DateTimeFormat(INTL_LOCALES[language], {
    weekday: 'short',
    calendar: 'gregory',
    numberingSystem: 'latn',
    timeZone: 'UTC',
  })
  // 2024-01-07 is a Sunday, a stable reference week for every weekday name.
  const referenceSunday = Date.UTC(2024, 0, 7)

  return Array.from({ length: WEEKDAY_COUNT }, (_, index) =>
    formatter.format(
      new Date(
        referenceSunday + ((firstDay + index) % WEEKDAY_COUNT) * 86_400_000,
      ),
    ),
  )
}

export interface DatePickerProps {
  /** Field id; associate it with a visible `<label htmlFor>` (DS-041). */
  id?: string
  /** Selected date as ISO `YYYY-MM-DD`, or an empty string (DS-041). */
  value: string
  /** Receives ISO `YYYY-MM-DD` on select and `''` on clear. */
  onChange: (value: string) => void
  /** Overrides the localized empty-state placeholder. */
  placeholder?: string
  disabled?: boolean
  className?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/**
 * Shared custom registration-date field (DS-041, PRD-042). Renders a designed
 * calendar popover in the active language and direction, displays dates as
 * `DD/MM/YYYY` with Western digits, and exchanges ISO values with callers so
 * the registry list and the Map keep the same filter contract.
 */
export function DatePicker({
  id,
  value,
  onChange,
  placeholder,
  disabled,
  className,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: DatePickerProps) {
  const { t, i18n: activeI18n } = useTranslation('common')
  const language = normalizeLanguage(activeI18n.language)
  const dir = language === 'ar' ? 'rtl' : 'ltr'
  const firstDay = firstDayOfWeek(language)
  const today = React.useMemo(() => todayIso(), [])

  const selected = parseIso(value)
  const [open, setOpen] = React.useState(false)
  const [viewMonth, setViewMonth] = React.useState<IsoParts>(() => {
    const initial = selected ??
      parseIso(today) ?? { year: 2026, month: 0, day: 1 }
    return { year: initial.year, month: initial.month, day: 1 }
  })
  const [focusedIso, setFocusedIso] = React.useState<string>(() => {
    return selected ? toIso(selected) : today
  })

  const dayRefs = React.useRef(new Map<string, HTMLButtonElement>())

  const focusDay = React.useCallback((iso: string) => {
    dayRefs.current.get(iso)?.focus()
  }, [])

  React.useEffect(() => {
    if (!open) {
      return
    }

    focusDay(focusedIso)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, focusedIso])

  const display = selected ? displayDate(selected) : ''
  const placeholderText = placeholder ?? t('datePicker.placeholder')

  const weekdays = React.useMemo(
    () => weekdayLabels(language, firstDay),
    [language, firstDay],
  )

  const monthParts = { year: viewMonth.year, month: viewMonth.month, day: 1 }
  const leadingBlanks =
    (weekdayIndex(monthParts) - firstDay + WEEKDAY_COUNT) % WEEKDAY_COUNT
  const totalDays = daysInMonth(viewMonth.year, viewMonth.month)

  const cells: Array<IsoParts | null> = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: totalDays }, (_, index) => ({
      year: viewMonth.year,
      month: viewMonth.month,
      day: index + 1,
    })),
  ]

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      const anchor = selected ??
        parseIso(today) ?? { year: 2026, month: 0, day: 1 }
      setViewMonth({ year: anchor.year, month: anchor.month, day: 1 })
      setFocusedIso(toIso(anchor))
    }
    setOpen(nextOpen)
  }

  function moveFocus(next: IsoParts) {
    setViewMonth({ year: next.year, month: next.month, day: 1 })
    setFocusedIso(toIso(next))
  }

  function selectDay(parts: IsoParts) {
    onChange(toIso(parts))
    setOpen(false)
  }

  function handleClear() {
    onChange('')
    setOpen(false)
  }

  function handleDayKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const current = parseIso(focusedIso)
    if (!current) {
      return
    }

    const forward = dir === 'rtl' ? -1 : 1

    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault()
        moveFocus(addDays(current, forward))
        return
      case 'ArrowLeft':
        event.preventDefault()
        moveFocus(addDays(current, -forward))
        return
      case 'ArrowUp':
        event.preventDefault()
        moveFocus(addDays(current, -WEEKDAY_COUNT))
        return
      case 'ArrowDown':
        event.preventDefault()
        moveFocus(addDays(current, WEEKDAY_COUNT))
        return
      case 'Home':
        event.preventDefault()
        moveFocus(
          addDays(
            current,
            -(
              (weekdayIndex(current) - firstDay + WEEKDAY_COUNT) %
              WEEKDAY_COUNT
            ),
          ),
        )
        return
      case 'End':
        event.preventDefault()
        moveFocus(
          addDays(
            current,
            WEEKDAY_COUNT -
              1 -
              ((weekdayIndex(current) - firstDay + WEEKDAY_COUNT) %
                WEEKDAY_COUNT),
          ),
        )
        return
      case 'PageUp':
        event.preventDefault()
        moveFocus(addMonths(current, event.shiftKey ? -12 : -1))
        return
      case 'PageDown':
        event.preventDefault()
        moveFocus(addMonths(current, event.shiftKey ? 12 : 1))
        return
      default:
        return
    }
  }

  const navButtonClass =
    'flex size-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-secondary)] transition-colors duration-fast ease-out hover:bg-[var(--color-neutral-100)] focus-visible:shadow-[var(--color-focus-shadow)] focus-visible:outline-none'

  return (
    <Direction.DirectionProvider dir={dir}>
      <Popover.Root open={open} onOpenChange={handleOpenChange}>
        <Popover.Trigger asChild>
          <button
            type="button"
            id={id}
            disabled={disabled}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-invalid={ariaInvalid ? true : undefined}
            aria-describedby={ariaDescribedBy}
            className={cn(
              'flex h-[var(--input-height-md)] w-full min-w-0 items-center gap-2 rounded-[var(--input-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] px-[var(--input-padding-inline)] text-start text-[length:var(--input-font)] text-[var(--input-fg)] transition-[border-color,box-shadow,background-color] duration-fast ease-out outline-none focus-visible:border-[var(--input-border-focus)] focus-visible:shadow-[var(--color-focus-shadow)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-[var(--input-disabled-border)] disabled:bg-[var(--input-disabled-bg)] disabled:text-[var(--input-disabled-fg)] aria-[invalid=true]:border-[var(--color-status-out-fg)]',
              !display && 'text-[var(--input-placeholder)]',
              className,
            )}
          >
            <CalendarIcon
              aria-hidden="true"
              className="size-[var(--icon-size-md)] shrink-0 text-[var(--color-text-muted)]"
            />
            <span className="min-w-0 flex-1 truncate">
              {display || placeholderText}
            </span>
          </button>
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={4}
            aria-label={t('datePicker.dialogLabel')}
            onOpenAutoFocus={(event) => {
              event.preventDefault()
              focusDay(focusedIso)
            }}
            className="z-[var(--z-overlay)] w-[280px] rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] p-3 shadow-[var(--shadow-lg)] outline-none"
          >
            <div className="mb-2 flex items-center justify-between gap-1">
              <button
                type="button"
                aria-label={t('datePicker.previousMonth')}
                onClick={() => moveFocus(addMonths(viewMonth, -1))}
                className={navButtonClass}
              >
                {dir === 'rtl' ? (
                  <ChevronRightIcon aria-hidden="true" className="size-4" />
                ) : (
                  <ChevronLeftIcon aria-hidden="true" className="size-4" />
                )}
              </button>
              <div
                aria-live="polite"
                className="text-[length:var(--text-md)] font-semibold text-[var(--color-text-primary)]"
              >
                {monthYearLabel(language, viewMonth)}
              </div>
              <button
                type="button"
                aria-label={t('datePicker.nextMonth')}
                onClick={() => moveFocus(addMonths(viewMonth, 1))}
                className={navButtonClass}
              >
                {dir === 'rtl' ? (
                  <ChevronLeftIcon aria-hidden="true" className="size-4" />
                ) : (
                  <ChevronRightIcon aria-hidden="true" className="size-4" />
                )}
              </button>
            </div>

            <div
              role="presentation"
              onKeyDown={handleDayKeyDown}
              className="grid grid-cols-7 gap-0.5"
            >
              {weekdays.map((label, index) => (
                <div
                  key={`weekday-${index}`}
                  aria-hidden="true"
                  className="flex h-7 items-center justify-center text-[11px] font-medium text-[var(--color-text-muted)]"
                >
                  {label}
                </div>
              ))}

              {cells.map((cell, index) => {
                if (!cell) {
                  return <div key={`blank-${index}`} aria-hidden="true" />
                }

                const iso = toIso(cell)
                const isSelected = iso === value
                const isToday = iso === today
                const isFocused = iso === focusedIso

                return (
                  <button
                    key={iso}
                    ref={(node) => {
                      if (node) {
                        dayRefs.current.set(iso, node)
                      } else {
                        dayRefs.current.delete(iso)
                      }
                    }}
                    type="button"
                    tabIndex={isFocused ? 0 : -1}
                    aria-label={displayDate(cell)}
                    aria-current={isSelected ? 'date' : undefined}
                    onClick={() => selectDay(cell)}
                    className={cn(
                      'flex items-center justify-center rounded-[var(--radius-md)] text-[length:var(--text-md)] tabular-nums transition-colors duration-fast ease-out focus-visible:shadow-[var(--color-focus-shadow)] focus-visible:outline-none',
                      isSelected
                        ? 'bg-[var(--color-action-primary)] font-semibold text-[var(--color-text-inverse)] hover:bg-[var(--color-action-primary-hover)]'
                        : 'text-[var(--color-text-primary)] hover:bg-[var(--color-neutral-100)]',
                      isToday && !isSelected
                        ? 'ring-1 ring-[var(--color-action-primary)] ring-inset'
                        : '',
                    )}
                    style={{ width: DAY_CELL_SIZE, height: DAY_CELL_SIZE }}
                  >
                    {cell.day}
                  </button>
                )
              })}
            </div>

            <div className="mt-2 flex items-center justify-end border-t border-[var(--color-border-default)] pt-2">
              <button
                type="button"
                onClick={handleClear}
                disabled={!value}
                aria-label={t('datePicker.clear')}
                className="flex h-8 items-center gap-1 rounded-[var(--radius-md)] px-2 text-[length:var(--text-sm-plus)] font-medium text-[var(--color-text-link)] transition-colors duration-fast ease-out hover:bg-[var(--color-neutral-100)] hover:text-[var(--color-text-link-hover)] focus-visible:shadow-[var(--color-focus-shadow)] focus-visible:outline-none disabled:pointer-events-none disabled:text-[var(--color-text-disabled)]"
              >
                <XIcon aria-hidden="true" className="size-3.5" />
                <span>{t('datePicker.clear')}</span>
              </button>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </Direction.DirectionProvider>
  )
}
