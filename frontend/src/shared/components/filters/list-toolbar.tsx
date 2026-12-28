import { useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Dialog, Popover } from 'radix-ui'
import { Filter, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/ui/button'

const narrow = window.matchMedia('(max-width: 640px)')
function subscribe(update: () => void) {
  narrow.addEventListener('change', update)
  return () => narrow.removeEventListener('change', update)
}
interface Props {
  search: ReactNode
  searched: boolean
  chips: { label: string; value: string; remove: () => void }[]
  children: ReactNode
  invalid: boolean
  begin: () => void
  apply: () => void
  reset: () => void
}
export function ListToolbar({
  search,
  searched,
  chips,
  children,
  invalid,
  begin,
  apply,
  reset,
}: Props) {
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const mobile = useSyncExternalStore(subscribe, () => narrow.matches)
  const { i18n } = useTranslation()
  const ar = i18n.dir() === 'rtl'
  const count = chips.length + Number(searched)
  const title = ar ? 'الفلاتر' : 'Filters'
  const { Root, Trigger, Portal, Content } = mobile ? Dialog : Popover
  const clear = () => {
    reset()
    setOpen(false)
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border-default)] px-3.5 py-2.5">
        <div className="min-w-0 flex-[1_1_220px] max-[641px]:basis-full">
          {search}
        </div>
        <Root
          open={open}
          onOpenChange={(next) => {
            if (next) begin()
            setOpen(next)
          }}
        >
          <Trigger asChild>
            <Button
              ref={trigger}
              type="button"
              variant="secondary"
              aria-label={
                count ? title + (ar ? '، النشط ' : ' active: ') + count : title
              }
            >
              <Filter className="size-4" />
              {title}
              {count > 0 && (
                <span className="rounded-full bg-[var(--color-border-default)] px-2">
                  {count}
                </span>
              )}
            </Button>
          </Trigger>
          {mobile && (
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-[90] bg-[var(--color-surface-overlay)]" />
            </Dialog.Portal>
          )}
          <Portal>
            <Content
              dir={i18n.dir()}
              aria-label={title}
              aria-describedby={undefined}
              {...(mobile
                ? { 'aria-modal': true }
                : { align: 'end' as const, sideOffset: 6 })}
              className={
                'flex flex-col bg-[var(--color-surface-default)] shadow-lg ' +
                (mobile
                  ? 'fixed inset-x-0 bottom-0 z-[90] max-h-[85dvh] rounded-t-lg'
                  : 'z-[80] max-h-[min(70vh,560px)] w-[360px] rounded-lg')
              }
              onCloseAutoFocus={(event) => {
                event.preventDefault()
                trigger.current?.focus()
              }}
            >
              {mobile && (
                <div className="mx-auto mt-2 h-1 w-10 rounded bg-[var(--color-border-default)]" />
              )}
              <div className="flex items-center justify-between p-3 font-semibold">
                {mobile ? <Dialog.Title>{title}</Dialog.Title> : title}
                <button
                  type="button"
                  className="grid size-[30px] place-items-center"
                  aria-label={ar ? 'إغلاق' : 'Close'}
                  onClick={() => setOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="min-h-0 overflow-y-auto px-4 py-2">
                {children}
              </div>
              <div className="flex shrink-0 justify-end gap-2 p-3">
                <Button type="button" variant="secondary" onClick={clear}>
                  {ar ? 'إعادة ضبط' : 'Reset'}
                </Button>
                <Button
                  type="button"
                  disabled={invalid}
                  onClick={() => {
                    apply()
                    setOpen(false)
                  }}
                >
                  {ar ? 'تطبيق' : 'Apply'}
                </Button>
              </div>
            </Content>
          </Portal>
        </Root>
      </div>
      {chips.length > 0 && (
        <div
          role="group"
          aria-label={ar ? 'الفلاتر النشطة' : 'Active filters'}
          className="flex flex-wrap items-center gap-1.5 border-b border-[var(--color-border-subtle)] px-3.5 py-2"
        >
          {chips.map(({ label, value, remove }) => (
            <span
              key={label}
              className="inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-1 text-xs"
            >
              <span className="truncate">
                {label}: {value}
              </span>
              <button
                type="button"
                className="grid size-5 shrink-0 place-items-center"
                aria-label={(ar ? 'إزالة ' : 'Remove ') + label}
                onClick={remove}
              >
                <X size={14} />
              </button>
            </span>
          ))}
          <Button type="button" variant="ghost" onClick={clear}>
            {ar ? 'مسح الكل' : 'Clear all'}
          </Button>
        </div>
      )}
    </>
  )
}
