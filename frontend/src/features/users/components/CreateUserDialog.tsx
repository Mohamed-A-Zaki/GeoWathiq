import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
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
import { useCreateUser } from '../api/useCreateUser'
import { usersErrorKey } from '../errorMessages'
import { roleLabelKey, USER_ROLES } from '../types'

interface CreateUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface CreateUserFormValues {
  name: string
  email: string
  role: 'system_admin' | 'viewer'
  password: string
}

/** Admin-only "add user" dialog with an initial password (PRD-002, PRD-011). */
export function CreateUserDialog({
  open,
  onOpenChange,
}: CreateUserDialogProps) {
  const { t, i18n } = useTranslation('common')
  const createUser = useCreateUser()

  const schema = useMemo(
    () =>
      z.object({
        name: z
          .string()
          .trim()
          .min(1, { message: t('users.validation.nameRequired') }),
        email: z
          .string()
          .trim()
          .min(1, { message: t('users.validation.emailRequired') })
          .email({ message: t('users.validation.emailInvalid') }),
        role: z.enum(['system_admin', 'viewer']),
        password: z
          .string()
          .min(1, { message: t('users.validation.passwordRequired') }),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [i18n.language],
  )

  const form = useForm<CreateUserFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', role: 'viewer', password: '' },
  })

  const errorKey = usersErrorKey(createUser.error)
  const topError = errorKey && errorKey !== 'duplicateEmail' ? errorKey : null

  function onSubmit(values: CreateUserFormValues) {
    createUser.mutate(values, {
      onSuccess: () => {
        toast.success(t('users.toast.created'))
        onOpenChange(false)
      },
      onError: (error) => {
        if (usersErrorKey(error) === 'duplicateEmail') {
          form.setError('email', {
            message: t('users.errors.duplicateEmail'),
          })
        }
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('users.create.title')}</DialogTitle>
          <DialogDescription>{t('users.create.description')}</DialogDescription>
        </DialogHeader>
        {topError ? (
          <Alert variant="error">
            <AlertDescription>{t(`users.errors.${topError}`)}</AlertDescription>
          </Alert>
        ) : null}
        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>{t('users.fields.name')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      autoComplete="name"
                      placeholder={t('users.fields.namePlaceholder')}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>{t('users.fields.email')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="email"
                      autoComplete="off"
                      inputMode="email"
                      placeholder={t('users.fields.emailPlaceholder')}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>{t('users.fields.role')}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue
                          placeholder={t('users.fields.rolePlaceholder')}
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="z-[calc(var(--z-modal)+1)]">
                      {USER_ROLES.map((role) => (
                        <SelectItem key={role} value={role}>
                          {t(roleLabelKey(role))}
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
                <FormItem>
                  <FormLabel required>{t('users.fields.password')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="password"
                      autoComplete="new-password"
                      placeholder={t('users.fields.passwordPlaceholder')}
                    />
                  </FormControl>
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
                {t('users.cancel')}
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
                <span>{t('users.create.submit')}</span>
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
