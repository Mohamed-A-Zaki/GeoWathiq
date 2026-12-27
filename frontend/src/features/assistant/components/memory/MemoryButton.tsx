import { Brain } from 'lucide-react'
import type { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/ui/button'

export type MemoryButtonProps = Omit<ComponentProps<typeof Button>, 'variant'>

/**
 * Secondary "Memory" trigger for the assistant chats page header (DS-047,
 * DS-051). It only renders the localized button; the page owns the controlled
 * dialog state so focus return can reach this trigger.
 */
export function MemoryButton({ ...props }: MemoryButtonProps) {
  const { t } = useTranslation('assistant')

  return (
    <Button variant="secondary" {...props} type="button" aria-haspopup="dialog">
      <Brain className="size-4" aria-hidden="true" />
      <span>{t('memory.button')}</span>
    </Button>
  )
}
