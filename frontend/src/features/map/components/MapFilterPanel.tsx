import { useState } from 'react'
import { useCompactMap } from './useCompactMap'
import { Dialog } from 'radix-ui'
import { Filter, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  AssetFilterBar,
  type AssetFilterCategoryOption,
} from '@/shared/components/filters'
import {
  getAssetDateError,
  type AssetFilterValues,
} from '@/shared/lib/asset-filter-params'
import { ASSET_STATUS_OPTIONS } from '@/shared/lib/asset-status'
import { Button } from '@/shared/ui/button'

interface Props {
  values: AssetFilterValues
  categories: readonly AssetFilterCategoryOption[]
  onChange: (values: AssetFilterValues) => void
  onClear: () => void
}
export function MapFilterPanel({
  values,
  categories,
  onChange,
  onClear,
}: Props) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(values)
  const mobile = useCompactMap()
  const { t, i18n } = useTranslation('assets')
  const { t: common } = useTranslation('common')
  const ar = i18n.dir() === 'rtl'
  const title = ar ? 'الفلاتر' : 'Filters'
  const status = ASSET_STATUS_OPTIONS.find((o) => o.value === values.status)
  const chips = (
    [
      [
        'categoryId',
        t('filters.category'),
        categories.find((c) => c.id === values.categoryId)?.name ??
          values.categoryId,
      ],
      ['status', t('filters.status'), status ? common(status.labelKey) : ''],
      ['from', t('filters.from'), values.from],
      ['to', t('filters.to'), values.to],
    ] as const
  ).filter(([key]) => values[key])
  const count = chips.length + Number(!!values.search.trim())
  function reset() {
    onClear()
    setOpen(false)
  }
  const panel = (
    <Dialog.Content
      dir={i18n.dir()}
      aria-describedby={undefined}
      aria-modal={mobile}
      className={
        'map-filter-panel flex flex-col bg-[var(--color-surface-default)] shadow-lg ' +
        (mobile
          ? 'fixed inset-x-0 bottom-0 z-[90] max-h-[85dvh] rounded-t-lg'
          : 'absolute inset-y-0 start-0 z-[6] w-[360px] border-e motion-safe:animate-in motion-safe:slide-in-from-left rtl:motion-safe:slide-in-from-right')
      }
    >
      {mobile && (
        <span className="mx-auto mt-2 h-1 w-10 rounded bg-[var(--color-border-default)]" />
      )}
      <div className="flex items-center justify-between p-3">
        <Dialog.Title className="font-semibold">{title}</Dialog.Title>
        <Dialog.Close
          aria-label={ar ? 'إغلاق' : 'Close'}
          className="grid size-8 place-items-center"
        >
          <X size={16} />
        </Dialog.Close>
      </div>
      <form
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault()
          if (getAssetDateError(draft)) return
          // Capture the visible search even if Apply precedes the shared debounce.
          const search =
            event.currentTarget.querySelector<HTMLInputElement>(
              'input[type=search]',
            )?.value ?? draft.search
          onChange({ ...draft, search })
          setOpen(false)
        }}
      >
        <div className="min-h-0 overflow-y-auto">
          <AssetFilterBar
            values={draft}
            categories={categories}
            onChange={setDraft}
            onClear={reset}
            className="flex-col items-stretch border-0 [&>div]:min-w-0 [&>div]:flex-none [&>button]:hidden"
          />
        </div>
        <div className="mt-auto flex shrink-0 justify-end gap-2 border-t p-3">
          <Button type="button" variant="secondary" onClick={reset}>
            {ar ? 'إعادة ضبط' : 'Reset'}
          </Button>
          <Button type="submit" disabled={!!getAssetDateError(draft)}>
            {ar ? 'تطبيق' : 'Apply'}
          </Button>
        </div>
      </form>
    </Dialog.Content>
  )
  return (
    <Dialog.Root
      modal={mobile}
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(values)
        setOpen(next)
      }}
    >
      <div className="pointer-events-none absolute start-2.5 top-2.5 z-[5] flex max-w-[48%] flex-wrap items-center gap-1.5 [&>button]:pointer-events-auto">
        <Dialog.Trigger asChild>
          <Button variant="secondary" className="shadow-md">
            <Filter size={16} />
            {title}
            {count > 0 && (
              <span className="rounded-full bg-[var(--color-border-default)] px-2">
                {count}
              </span>
            )}
          </Button>
        </Dialog.Trigger>
        {chips.map(([key, label, value]) => (
          <button
            key={key}
            type="button"
            aria-label={(ar ? 'إزالة ' : 'Remove ') + label}
            className="flex max-w-full items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-xs shadow-md"
            onClick={() => onChange({ ...values, [key]: '' })}
          >
            <span className="truncate">
              {label}: {value}
            </span>
            <X size={14} className="shrink-0" />
          </button>
        ))}
      </div>
      {mobile ? (
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[90] bg-[var(--color-surface-overlay)]" />
          {panel}
        </Dialog.Portal>
      ) : (
        panel
      )}
    </Dialog.Root>
  )
}
