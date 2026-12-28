import { useTranslation } from 'react-i18next'
import { BidiText } from '@/shared/components/layout/BidiText'
import { PageHeader } from '@/shared/components/page-header'
import { roleLabelKey } from '@/shared/lib/roles'
import { useSessionStore } from '@/shared/stores/session.store'

export function MyAccountPage() {
  const { t } = useTranslation(['shell', 'users', 'common'])
  // RequireAuth owns the useMe subscription and hydrates this session.
  const user = useSessionStore((state) => state.user)
  if (!user) return null

  const fields = [
    ['name', user.name],
    ['username', user.username],
    ['role', t(roleLabelKey(user.role), { ns: 'common' })],
    ['status', t(`filters.${user.status}`, { ns: 'users' })],
  ] as const

  return (
    <>
      <PageHeader title={t('account.myAccount')} />
      <dl className="grid gap-6 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-default)] p-6 sm:grid-cols-2">
        {fields.map(([key, value]) => (
          <div key={key} className="min-w-0">
            <dt className="text-sm text-[var(--color-text-secondary)]">
              {t(`columns.${key}`, { ns: 'users' })}
            </dt>
            <dd className="mt-1 font-semibold wrap-anywhere">
              <BidiText>{value}</BidiText>
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}
