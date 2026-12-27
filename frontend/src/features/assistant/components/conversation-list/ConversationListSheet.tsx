import { useRef, type ComponentProps } from 'react'
import { Menu, Plus, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getCurrentLanguage } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/shared/ui/sheet'
import { ConversationList } from './ConversationList'

export interface ConversationListSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeConversationId: string | null
  onSelect: (conversationId: string) => void
  onDeleted?: (conversationId: string) => void
  onNewChat?: () => void
}

/**
 * Compact-screen conversation list (DS-047): the same list and dialogs inside
 * the shared Sheet, opening from the inline-start edge (right in RTL, left in
 * LTR) with focus trapping, Escape/close behavior, and focus return.
 */
export function ConversationListSheet({
  open,
  onOpenChange,
  activeConversationId,
  onSelect,
  onDeleted,
  onNewChat,
}: ConversationListSheetProps) {
  const { t } = useTranslation('assistant')
  const side = getCurrentLanguage() === 'ar' ? 'right' : 'left'
  const openerRef = useRef<HTMLElement | null>(null)

  function handleNewChat() {
    onNewChat?.()
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={side}
        showCloseButton={false}
        onOpenAutoFocus={() => {
          const active = document.activeElement
          openerRef.current = active instanceof HTMLElement ? active : null
        }}
        onCloseAutoFocus={(event) => {
          if (openerRef.current) {
            event.preventDefault()
            openerRef.current.focus()
          }
        }}
        className="w-[var(--assistant-list-sheet-width)] max-w-[var(--assistant-list-sheet-max-width)] gap-0 border-[var(--assistant-list-sheet-border)] bg-[var(--assistant-list-sheet-bg)] p-0"
      >
        <SheetHeader className="flex flex-row items-center justify-between gap-2 border-b border-[var(--assistant-list-head-border)] p-[var(--assistant-list-head-padding)]">
          <SheetTitle>{t('chats.sheetTitle')}</SheetTitle>
          <SheetDescription className="sr-only">
            {t('chats.sheetTitle')}
          </SheetDescription>
          <SheetClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('chats.sheetClose')}
              title={t('chats.sheetClose')}
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </SheetClose>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-hidden">
          <ConversationList
            activeConversationId={activeConversationId}
            onSelect={(conversationId) => {
              onSelect(conversationId)
              onOpenChange(false)
            }}
            onDeleted={onDeleted}
            onNewChat={onNewChat ? handleNewChat : undefined}
            showTitle={false}
            headerActions={
              onNewChat ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleNewChat}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>{t('chats.newChat')}</span>
                </Button>
              ) : undefined
            }
            className="w-full border-e-0"
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}

export type ConversationListSheetTriggerProps = ComponentProps<typeof Button>

/**
 * Accessible compact-screen trigger for the conversation list Sheet, placed
 * in the page/thread header by the chats page (DS-047).
 */
export function ConversationListSheetTrigger({
  className,
  ...props
}: ConversationListSheetTriggerProps) {
  const { t } = useTranslation('assistant')

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      aria-haspopup="dialog"
      aria-label={t('chats.trigger')}
      title={t('chats.trigger')}
      className={cn('shrink-0', className)}
      {...props}
    >
      <Menu className="size-4" aria-hidden="true" />
    </Button>
  )
}
