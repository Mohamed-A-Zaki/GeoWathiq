import { useEffect, useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/ui/button'

export function CopyReply({ content }: { content: string }) {
  const { i18n } = useTranslation()
  const ar = i18n.dir() === 'rtl'
  const [state, setState] = useState<'idle' | 'copying' | 'copied' | 'failed'>(
    'idle',
  )
  useEffect(() => {
    if (state !== 'copied') return
    const timer = window.setTimeout(() => setState('idle'), 2000)
    return () => window.clearTimeout(timer)
  }, [state])
  async function copy() {
    setState('copying')
    try {
      await navigator.clipboard.writeText(content)
      setState('copied')
    } catch {
      setState('failed')
    }
  }
  const copied = state === 'copied'
  const label = copied ? (ar ? 'تم النسخ' : 'Copied') : ar ? 'نسخ' : 'Copy'
  const Icon = copied ? Check : Copy
  return (
    <div className="flex min-h-11 flex-wrap items-center justify-end gap-2 self-end">
      {state === 'failed' && (
        <span role="alert" className="text-xs text-[var(--color-danger-700)]">
          {ar ? 'تعذر النسخ' : "Couldn't copy"}
        </span>
      )}
      <Button
        aria-label={label}
        type="button"
        variant="secondary"
        size="sm"
        className="relative h-[30px] after:absolute after:-inset-y-[7px] after:inset-x-0"
        aria-disabled={state === 'copying'}
        onClick={() => {
          if (state !== 'copying') void copy()
        }}
      >
        <Icon aria-hidden="true" className="size-4" />
        {label}
      </Button>
      <span className="sr-only" role="status">
        {copied ? label : null}
      </span>
    </div>
  )
}
