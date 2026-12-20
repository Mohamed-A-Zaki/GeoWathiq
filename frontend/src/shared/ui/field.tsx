import {
  cloneElement,
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from 'react'
import { cn } from '@/shared/lib/cn'
import { Label } from '@/shared/ui/label'

/** The single required-field marker used by every form label (DS-016). */
function RequiredMark({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      aria-hidden="true"
      className={cn('text-[var(--field-required-fg)]', className)}
      {...props}
    >
      *
    </span>
  )
}

interface FieldLabelProps extends ComponentProps<typeof Label> {
  required?: boolean
}

/**
 * Label with an optional required marker. The marker is `aria-hidden`, so the
 * accessible name stays the plain field label.
 */
function FieldLabel({
  required = false,
  className,
  children,
  ...props
}: FieldLabelProps) {
  return (
    <Label className={className} {...props}>
      {children}
      {required ? <RequiredMark /> : null}
    </Label>
  )
}

interface FieldProps {
  label: ReactNode
  htmlFor: string
  required?: boolean
  description?: ReactNode
  error?: ReactNode
  /** Optional character counter shown below the control (DS-040). */
  counter?: ReactNode
  /** Applies the over-limit danger style to the counter. */
  counterOver?: boolean
  className?: string
  children: ReactNode
}

/**
 * Label, control, description, counter, and error layout for forms that do not
 * use react-hook-form. It links the description and error to the control so the
 * field keeps one consistent structure (DS-016, DS-040).
 */
function Field({
  label,
  htmlFor,
  required,
  description,
  error,
  counter,
  counterOver = false,
  className,
  children,
}: FieldProps) {
  const descriptionId = description ? `${htmlFor}-description` : undefined
  const errorId = error ? `${htmlFor}-error` : undefined
  const describedBy =
    [descriptionId, errorId].filter(Boolean).join(' ') || undefined

  const control =
    describedBy && isValidElement(children)
      ? cloneElement(
          children as ReactElement<{ 'aria-describedby'?: string }>,
          { 'aria-describedby': describedBy },
        )
      : children

  return (
    <div
      className={cn(
        'flex flex-col gap-[var(--field-gap)] mb-[var(--field-margin-bottom)]',
        className,
      )}
    >
      <FieldLabel htmlFor={htmlFor} required={required}>
        {label}
      </FieldLabel>
      {control}
      {description ? (
        <p
          id={descriptionId}
          className="text-[length:var(--field-help-size)] leading-snug text-[var(--field-help-fg)]"
        >
          {description}
        </p>
      ) : null}
      {counter ? (
        <p
          className={cn(
            'text-end text-[length:var(--field-counter-size)] leading-snug tabular-nums',
            counterOver
              ? 'font-semibold text-[var(--field-counter-over-fg)]'
              : 'text-[var(--field-counter-fg)]',
          )}
        >
          {counter}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-[length:var(--field-error-size)] leading-snug text-[var(--field-error-fg)]"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}

export { RequiredMark, FieldLabel, Field }
