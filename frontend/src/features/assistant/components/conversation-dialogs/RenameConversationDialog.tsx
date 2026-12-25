import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from 'react'
import { Check, CircleAlert, Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { countCodePoints } from '@/shared/validation'
import { Alert, AlertDescription } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { toast } from '@/shared/ui/toast'
import { useRenameConversationMutation } from '../../api/assistant.hooks'
import type { AssistantConversationSummary } from '../../types/assistant.types'

const CONVERSATION_TITLE_MAX_LENGTH = 100

type TitleError = 'empty' | 'maxLength' | null

function getTitleError(value: string): TitleError {
  const trimmed = value.trim()

  if (trimmed.length === 0) {
    return 'empty'
  }

  if (countCodePoints(trimmed) > CONVERSATION_TITLE_MAX_LENGTH) {
    return 'maxLength'
  }

  return null
}

export interface RenameConversationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  conversation: AssistantConversationSummary | null
  onRenamed?: (conversation: AssistantConversationSummary) => void
  returnFocusRef?: RefObject<HTMLElement | null>
}

/**
 * Rename dialog for an owned assistant conversation (PRD-053, DS-050).
 * The title is prefilled, trimmed on submit, and validated as 1-100 non-empty
 * characters. The save action stays disabled until the title is valid, server
 * failures keep the dialog open with a localized alert, and focus returns to
 * the opener on close.
 */
export function RenameConversationDialog({
  open,
  onOpenChange,
  conversation,
  onRenamed,
  returnFocusRef,
}: RenameConversationDialogProps) {
  const { t } = useTranslation('assistant')
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const lastOpenRef = useRef(false)
  const lastConversationIdRef = useRef<string | null>(null)
  const renameConversation = useRenameConversationMutation()
  const { reset } = renameConversation
  const [title, setTitle] = useState(conversation?.title ?? '')
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    const conversationId = conversation?.id ?? null
    const justOpened =
      open &&
      (!lastOpenRef.current || lastConversationIdRef.current !== conversationId)

    if (justOpened) {
      setTitle(conversation?.title ?? '')
      setTouched(false)
      reset()
    }

    lastOpenRef.current = open
    lastConversationIdRef.current = conversationId
  }, [open, conversation?.id, conversation?.title, reset])

  const error = getTitleError(title)
  const errorMessage =
    error === 'empty'
      ? t('rename.emptyError')
      : error === 'maxLength'
        ? t('rename.maxLengthError', { max: CONVERSATION_TITLE_MAX_LENGTH })
        : undefined
  const showError = touched && error !== null
  const length = countCodePoints(title)
  const isPending = renameConversation.isPending
  const hasServerError = Boolean(renameConversation.error)

  function handleOpenChange(next: boolean) {
    if (!next && isPending) {
      return
    }

    onOpenChange(next)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setTouched(true)

    if (error || !conversation || isPending) {
      return
    }

    renameConversation.mutate(
      { conversationId: conversation.id, title: title.trim() },
      {
        onSuccess: (updated) => {
          toast.success(t('rename.successToast'))
          onRenamed?.(updated)
          onOpenChange(false)
        },
        onError: () => {
          toast.error(t('rename.errorToast'))
        },
      },
    )
  }

  return (
    <Dialog
      open={open && conversation !== null}
      onOpenChange={handleOpenChange}
    >
      {conversation ? (
        <DialogContent
          showCloseButton={false}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            inputRef.current?.focus()
            inputRef.current?.select()
          }}
          onCloseAutoFocus={(event) => {
            if (returnFocusRef?.current) {
              event.preventDefault()
              returnFocusRef.current.focus()
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{t('rename.title')}</DialogTitle>
            <DialogDescription>{t('rename.description')}</DialogDescription>
          </DialogHeader>
          {hasServerError ? (
            <Alert variant="error" className="mb-3">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>{t('rename.saveError')}</AlertDescription>
            </Alert>
          ) : null}
          <form noValidate onSubmit={handleSubmit} className="flex flex-col">
            <Field
              label={t('rename.label')}
              htmlFor={inputId}
              required
              counter={t('rename.counter', {
                count: length,
                max: CONVERSATION_TITLE_MAX_LENGTH,
              })}
              counterOver={length > CONVERSATION_TITLE_MAX_LENGTH}
              error={showError ? errorMessage : undefined}
            >
              <Input
                ref={inputRef}
                id={inputId}
                name="title"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value)
                  setTouched(true)
                }}
                placeholder={t('rename.placeholder')}
                autoComplete="off"
                disabled={isPending}
                aria-invalid={showError || undefined}
              />
            </Field>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isPending}
              >
                {t('rename.cancel')}
              </Button>
              <Button
                type="submit"
                disabled={isPending || error !== null}
                aria-busy={isPending}
              >
                {isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="size-4" aria-hidden="true" />
                )}
                <span>{t('rename.save')}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      ) : null}
    </Dialog>
  )
}
