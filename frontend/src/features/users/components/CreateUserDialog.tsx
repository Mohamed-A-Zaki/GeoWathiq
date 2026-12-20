import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Loader2 } from 'lucide-react'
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
import {
  FULL_NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  USERNAME_MAX_LENGTH,
  getFullNameError,
  getPasswordError,
  getUsernameError,
} from '@/shared/validation'
import { useCreateUser } from '../api/useCreateUser'
import { usersErrorKey, type UsersErrorKey } from '../errorMessages'
import { USER_ROLES, type UserRole } from '../types'
import { CharacterCounter } from './CharacterCounter'

interface CreateUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface CreateUserFormValues {
  name: string
  username: string
  role: UserRole
  password: string
}

const FIELD_ORDER: readonly (keyof CreateUserFormValues)[] = [
  'name',
  'username',
  'role',
  'password',
]

/**
 * System Admin account creation dialog (PRD-002, PRD-011, PRD-047, DS-040):
 * full name, username, role, and initial password with help text and live
 * counters. Status defaults to active on the server and is not part of the
 * create payload.
 */
export function CreateUserDialog({
  open,
  onOpenChange,
}: CreateUserDialogProps) {
  const { t } = useTranslation('users')
  const { t: tValidation } = useTranslation('validation')
  const { t: tCommon } = useTranslation('common')
  const createUser = useCreateUser()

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
        password: z.string().superRefine((value, ctx) => {
          const code = getPasswordError(value)

          if (code) {
            ctx.addIssue({ code: 'custom', message: tValidation(code) })
          }
        }),
      }),
    [tValidation],
  )

  const form = useForm<CreateUserFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', username: '', role: 'viewer', password: '' },
  })

  const errorKey = usersErrorKey(createUser.error)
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

  function onInvalid(errors: FieldErrors<CreateUserFormValues>) {
    const first = FIELD_ORDER.find((field) => errors[field])

    if (first) {
      form.setFocus(first)
    }
  }

  function onSubmit(values: CreateUserFormValues) {
    createUser.mutate(
      {
        name: values.name.trim(),
        username: values.username.trim(),
        role: values.role,
        password: values.password,
      },
      {
        onSuccess: () => {
          form.reset({
            name: '',
            username: '',
            role: 'viewer',
            password: '',
          })
          toast.success(t('toast.created'))
          onOpenChange(false)
        },
        onError: (error) => {
          if (usersErrorKey(error) === 'USERNAME_TAKEN') {
            form.setError('username', {
              message: tValidation('USERNAME_TAKEN'),
            })
            form.setFocus('username')
          }

          // Never keep the submitted secret in the form after a failed request.
          form.resetField('password')
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('create.title')}</DialogTitle>
          <DialogDescription>{t('create.description')}</DialogDescription>
        </DialogHeader>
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
                      disabled={createUser.isPending}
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
                      disabled={createUser.isPending}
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
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem className="mb-0">
                  <FormLabel required>{t('fields.role')}</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={createUser.isPending}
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
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem className="mb-0">
                  <FormLabel required>{t('fields.password')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="password"
                      autoComplete="new-password"
                      disabled={createUser.isPending}
                      placeholder={t('fields.passwordPlaceholder')}
                    />
                  </FormControl>
                  <div className="flex items-start justify-between gap-2.5">
                    <FormDescription>
                      {t('fields.passwordHint')}
                    </FormDescription>
                    <CharacterCounter
                      value={field.value}
                      max={PASSWORD_MAX_LENGTH}
                    />
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={createUser.isPending}
              >
                {t('cancel')}
              </Button>
              <Button
                type="submit"
                disabled={createUser.isPending}
                aria-busy={createUser.isPending}
              >
                {createUser.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="size-4" aria-hidden="true" />
                )}
                <span>{t('create.submit')}</span>
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
