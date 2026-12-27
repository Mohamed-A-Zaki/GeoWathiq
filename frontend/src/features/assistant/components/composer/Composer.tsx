import { SendHorizontal } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Textarea } from '@/shared/ui/textarea'

/** Matches `assistant.composer.textarea.min-height` / `max-height` tokens. */
const MIN_TEXTAREA_HEIGHT_PX = 44
const MAX_TEXTAREA_HEIGHT_PX = 160

export interface ComposerProps {
  /** Called with the trimmed message when the user sends it. */
  onSend: (text: string) => void
  disabled?: boolean
  isStreaming?: boolean
  autoFocus?: boolean
  className?: string
}

/**
 * Pinned assistant composer (DS-052, PRD-053). The auto-growing textarea
 * starts at 44px and stops at 160px before scrolling internally. Enter sends
 * the trimmed message, Shift+Enter inserts a newline, and Enter during IME
 * composition is ignored so Arabic input is never sent mid-composition.
 * Blank input and streaming turns disable sending; the streaming state is
 * announced politely. There is no UI maximum length because the backend
 * defines no numeric message limit.
 */
export function Composer({
  onSend,
  disabled = false,
  isStreaming = false,
  autoFocus = false,
  className,
}: ComposerProps) {
  const { t } = useTranslation('assistant')
  const [value, setValue] = useState('')
  const [showBlankError, setShowBlankError] = useState(false)
  const composingRef = useRef(false)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const id = useId()
  const textareaId = `${id}-input`
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const statusId = `${id}-status`
  const unavailable = disabled || isStreaming
  const isBlank = value.trim().length === 0
  const canSend = !unavailable && !isBlank

  useEffect(() => {
    const element = textareaRef.current
    if (!element) {
      return
    }
    element.style.height = 'auto'
    const nextHeight = Math.min(
      Math.max(element.scrollHeight, MIN_TEXTAREA_HEIGHT_PX),
      MAX_TEXTAREA_HEIGHT_PX,
    )
    element.style.height = `${nextHeight}px`
    element.style.overflowY =
      element.scrollHeight > MAX_TEXTAREA_HEIGHT_PX ? 'auto' : 'hidden'
  }, [value])

  useEffect(() => {
    if (autoFocus && !unavailable) {
      textareaRef.current?.focus()
    }
  }, [autoFocus, unavailable])

  function submit() {
    if (unavailable) {
      return
    }

    const trimmed = value.trim()
    if (!trimmed) {
      setShowBlankError(true)
      return
    }

    setShowBlankError(false)
    setValue('')
    onSend(trimmed)
    textareaRef.current?.focus()
  }

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const nextValue = event.target.value
    setValue(nextValue)
    if (showBlankError && nextValue.trim().length > 0) {
      setShowBlankError(false)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter') {
      return
    }
    if (
      event.nativeEvent.isComposing ||
      composingRef.current ||
      event.keyCode === 229
    ) {
      return
    }
    if (event.shiftKey) {
      return
    }
    event.preventDefault()
    submit()
  }

  const describedBy = [
    hintId,
    showBlankError ? errorId : null,
    isStreaming ? statusId : null,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      data-slot="assistant-composer"
      className={cn(
        'flex min-w-0 shrink-0 flex-col gap-[var(--assistant-composer-gap)] border-t border-t-[var(--assistant-composer-border)] bg-[var(--assistant-composer-bg)] p-[var(--assistant-composer-padding)]',
        className,
      )}
    >
      <p
        id={statusId}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={cn(
          'text-[length:var(--assistant-composer-hint-size)] font-medium text-[var(--color-text-secondary)] [overflow-wrap:anywhere]',
          !isStreaming && 'sr-only',
        )}
      >
        {isStreaming ? (
          <>
            {t('composer.streamingStatus')}{' '}
            <span className="sr-only">
              {t('composer.disabledWhileStreaming')}
            </span>
          </>
        ) : null}
      </p>
      <form
        className="flex min-w-0 items-end gap-[var(--assistant-composer-gap)]"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <label htmlFor={textareaId} className="sr-only">
          {t('composer.label')}
        </label>
        <Textarea
          ref={textareaRef}
          id={textareaId}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onCompositionStart={() => {
            composingRef.current = true
          }}
          onCompositionEnd={() => {
            composingRef.current = false
          }}
          placeholder={t('composer.placeholder')}
          disabled={unavailable}
          rows={1}
          aria-invalid={showBlankError || undefined}
          aria-describedby={describedBy || undefined}
          className="min-h-[var(--assistant-composer-textarea-min-height)] max-h-[var(--assistant-composer-textarea-max-height)] min-w-0 flex-1 resize-none overflow-y-auto rounded-[var(--assistant-composer-textarea-radius)] border-[var(--assistant-composer-textarea-border)] bg-[var(--assistant-composer-textarea-bg)] p-[var(--assistant-composer-textarea-padding)] text-[length:var(--assistant-composer-textarea-font)] [field-sizing:fixed] disabled:bg-[var(--assistant-composer-textarea-disabled-bg)]"
        />
        <Button
          type="submit"
          variant="primary"
          size="icon"
          aria-label={t('composer.send')}
          disabled={!canSend}
          className="size-[var(--assistant-composer-send-size)] shrink-0"
        >
          <SendHorizontal aria-hidden="true" className="rtl:-scale-x-100" />
        </Button>
      </form>
      {showBlankError ? (
        <p
          id={errorId}
          role="alert"
          className="text-[length:var(--assistant-composer-hint-size)] text-[var(--color-status-out-fg)] [overflow-wrap:anywhere]"
        >
          {t('composer.blankError')}
        </p>
      ) : null}
      <p
        id={hintId}
        className="text-[length:var(--assistant-composer-hint-size)] text-[var(--assistant-composer-hint-fg)] [overflow-wrap:anywhere]"
      >
        {t('composer.hint')}
      </p>
    </div>
  )
}
