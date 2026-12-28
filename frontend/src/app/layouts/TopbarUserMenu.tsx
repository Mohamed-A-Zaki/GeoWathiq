import { ChevronDown, LogOut, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useSignOut } from '@/features/auth'
import { BidiText } from '@/shared/components/layout/BidiText'
import { roleLabelKey } from '@/shared/lib/roles'
import { useSessionStore } from '@/shared/stores/session.store'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/shared/ui/dropdown-menu'

export function TopbarUserMenu() {
  const { t, i18n } = useTranslation(['shell', 'common'])
  const user = useSessionStore((state) => state.user)
  const navigate = useNavigate()
  const signOut = useSignOut()
  if (!user) return null
  const role = t(roleLabelKey(user.role), { ns: 'common' })
  return (
    <DropdownMenu dir={i18n.dir()}>
      <DropdownMenuTrigger
        aria-label={t('account.label')}
        className="touch-hit-area relative flex items-center gap-[var(--shell-user-chip-gap)] h-[var(--shell-lang-btn-height)] rounded-[var(--button-radius)] border border-[var(--shell-lang-btn-border)] bg-[var(--shell-lang-btn-bg)] ps-1 pe-2 hover:bg-[var(--shell-nav-item-hover-bg)]"
      >
        <span
          aria-hidden
          className="inline-grid size-[var(--shell-avatar-size)] shrink-0 place-items-center rounded-[var(--radius-full)] bg-[var(--shell-avatar-bg)] text-[length:var(--shell-avatar-font)] font-bold text-[var(--shell-avatar-fg)]"
        >
          {user.name.trim().slice(0, 2)}
        </span>
        <span className="flex min-w-0 flex-col text-start max-mobile:hidden">
          <BidiText className="max-w-40 truncate text-[length:var(--shell-user-name-size)] font-semibold">
            {user.name}
          </BidiText>
        </span>
        <ChevronDown aria-hidden className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={16}
        className="z-[calc(var(--shell-topbar-z)+1)] w-64 max-w-[calc(100vw-2rem)]"
      >
        <DropdownMenuLabel className="flex flex-col gap-1 wrap-anywhere">
          <BidiText>{user.name}</BidiText>
          <BidiText
            dir="ltr"
            className="text-start font-normal text-[var(--color-text-secondary)]"
          >
            {user.username}
          </BidiText>
          <span className="font-normal">{role}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/account">
            <UserRound aria-hidden />
            {t('account.myAccount')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={signOut.isPending}
          onSelect={() =>
            signOut.mutate(undefined, {
              onSuccess: () => navigate('/login', { replace: true }),
            })
          }
        >
          <LogOut aria-hidden className="rtl:rotate-180" />
          {t('account.signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
