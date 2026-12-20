import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Loader2, Lock, TriangleAlert } from 'lucide-react'
import { useForm, type FieldErrors } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from '@/shared/ui/toast'
import { z } from 'zod'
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
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'
import { roleLabelKey } from '@/shared/lib/roles'
import { useSessionStore } from '@/shared/stores/session.store'
import {
  FULL_NAME_MAX_LENGTH,
  USERNAME_MAX_LENGTH,
  getFullNameError,
  getUsernameError,
} from '@/shared/validation'
import { useUpdateUser } from '../api/useUpdateUser'
import { usersErrorKey, type UsersErrorKey } from '../errorMessages'
import {
  USER_ROLES,
  USER_STATUSES,
  type User,
  type UserRole,
  type UserStatus,
} from '../types'
import { CharacterCounter } from './CharacterCounter'

interface EditUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User
}

interface EditUserFormValues {
  name: string
  username: string
  role: UserRole
  status: UserStatus
}

const FIELD_ORDER: readonly (keyof EditUserFormValues)[] = [
  'name',
  'username',
  'role',
  'status',
]

/**
 * System Admin account edit dialog (PRD-003, PRD-047, DS-040): full name,
 * username, role, and status only. There is no password field and the PATCH
 * body never contains a password; password changes use the separate reset
 * dialog. The dialog states that separation and warns when editing self.
 */
export function EditUserDialog({
  open,
  onOpenChange,
  user,
}: EditUserDialogProps) {
  const { t } = useTranslation('users')
  const { t: tValidation } = useTranslation('validation')
  const { t: tCommon } = useTranslation('common')
  const updateUser = useUpdateUser()
  const currentUserId = useSessionStore((state) => state.user?.id)
  const isSelf = currentUserId === user.id

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().superRefine((value, ctx) => {
          const code = getFullNameError(value)

          if (code) {
            ctx.addIssue({ code: 'custom', message: tValidation(code) })
          }
        }),
        username: z.string().superRefine((value, ctx) => {
          const code = getUsernameError(value)

          if (code) {
            ctx.addIssue({ code: 'custom', message: tValidation(code) })
          }
        }),
        role: z.enum(USER_ROLES),
        status: z.enum(USER_STATUSES),
      }),
    [tValidation],
  )

  const form = useForm<EditUserFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user.name,
      username: user.username,
      role: user.role,
      status: user.status,
    },
  })

  const errorKey = usersErrorKey(updateUser.error)
  const topError = errorKey && errorKey !== 'USERNAME_TAKEN' ? errorKey : null

  function errorText(key: UsersErrorKey): string {
    if (key === 'USER_NOT_FOUND') {
      return t('errors.notFound')
    }

    if (key === 'GENERIC') {
      return t('errors.generic')
    }

    return tValidation(key)
  }

  function onInvalid(errors: FieldErrors<EditUserFormValues>) {
    const first = FIELD_ORDER.find((field) => errors[field])

    if (first) {
      form.setFocus(first)
    }
  }

  function onSubmit(values: EditUserFormValues) {
    updateUser.mutate(
      {
        id: user.id,
        name: values.name.trim(),
        username: values.username.trim(),
        role: values.role,
        status: values.status,
      },
      {
        onSuccess: () => {
          toast.success(t('toast.updated'))
          onOpenChange(false)
        },
        onError: (error) => {
          if (usersErrorKey(error) === 'USERNAME_TAKEN') {
            form.setError('username', {
              message: tValidation('USERNAME_TAKEN'),
            })
            form.setFocus('username')
          }
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('edit.title')}</DialogTitle>
          <DialogDescription>{t('edit.description')}</DialogDescription>
        </DialogHeader>
        <Alert variant="info" role="status" className="mb-3">
          <Lock aria-hidden="true" />
          <AlertDescription>{t('alerts.editNoPassword')}</AlertDescription>
        </Alert>
        {isSelf ? (
          <Alert variant="warning" role="status" className="mb-3">
            <TriangleAlert aria-hidden="true" />
            <AlertDescription>{t('alerts.selfWarning')}</AlertDescription>
          </Alert>
        ) : null}
        {topError ? (
          <Alert variant="error" className="mb-3">
            <AlertDescription>{errorText(topError)}</AlertDescription>
          </Alert>
        ) : null}
        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(onSubmit, onInvalid)}
            className="flex flex-col gap-3.5"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="mb-0">
                  <FormLabel required>{t('fields.name')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      autoComplete="name"
                      disabled={updateUser.isPending}
                      placeholder={t('fields.namePlaceholder')}
                    />
                  </FormControl>
                  <div className="flex items-start justify-between gap-2.5">
                    <FormDescription>{t('fields.nameHint')}</FormDescription>
                    <CharacterCounter
                      value={field.value}
                      max={FULL_NAME_MAX_LENGTH}
                    />
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem className="mb-0">
                  <FormLabel required>{t('fields.username')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      disabled={updateUser.isPending}
                      placeholder={t('fields.usernamePlaceholder')}
                    />
                  </FormControl>
                  <div className="flex items-start justify-between gap-2.5">
                    <FormDescription>
                      {t('fields.usernameHint')}
                    </FormDescription>
                    <CharacterCounter
                      value={field.value}
                      max={USERNAME_MAX_LENGTH}
                    />
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem className="mb-0">
                    <FormLabel required>{t('fields.role')}</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSelf || updateUser.isPending}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue
                            placeholder={t('fields.rolePlaceholder')}
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="z-[calc(var(--z-modal)+1)]">
                        {USER_ROLES.map((role) => (
                          <SelectItem key={role} value={role}>
                            {tCommon(roleLabelKey(role))}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {isSelf ? (
                      <FormDescription>
                        {t('fields.selfRoleHint')}
                      </FormDescription>
                    ) : null}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem className="mb-0">
                    <FormLabel required>{t('fields.status')}</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSelf || updateUser.isPending}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue
                            placeholder={t('fields.statusPlaceholder')}
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="z-[calc(var(--z-modal)+1)]">
                        {USER_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {tCommon(`status.${status}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {isSelf ? (
                      <FormDescription>
                        {t('fields.selfStatusHint')}
                      </FormDescription>
                    ) : null}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={updateUser.isPending}
              >
                {t('cancel')}
              </Button>
              <Button
                type="submit"
                disabled={updateUser.isPending}
                aria-busy={updateUser.isPending}
              >
                {updateUser.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="size-4" aria-hidden="true" />
                )}
                <span>{t('edit.submit')}</span>
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
