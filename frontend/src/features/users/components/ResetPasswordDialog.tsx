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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'
import { getPasswordError } from '@/shared/validation'
import { useResetPassword } from '../api/useResetPassword'
import { usersErrorKey, type UsersErrorKey } from '../errorMessages'
import type { User } from '../types'

interface ResetPasswordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User
}

interface ResetPasswordFormValues {
  newPassword: string
  confirmPassword: string
}

const FIELD_ORDER: readonly (keyof ResetPasswordFormValues)[] = [
  'newPassword',
  'confirmPassword',
]

/**
 * Separate account password reset dialog (PRD-011, PRD-047). It sends only
 * the new password to the reset endpoint, never prefills or displays it, and
 * leaves the account profile fields unchanged.
 */
export function ResetPasswordDialog({
  open,
  onOpenChange,
  user,
}: ResetPasswordDialogProps) {
  const { t } = useTranslation('users')
  const { t: tValidation } = useTranslation('validation')
  const resetPassword = useResetPassword()

  const schema = useMemo(
    () =>
      z
        .object({
          newPassword: z.string().superRefine((value, ctx) => {
            const code = getPasswordError(value)

            if (code) {
              ctx.addIssue({ code: 'custom', message: tValidation(code) })
            }
          }),
          confirmPassword: z.string().superRefine((value, ctx) => {
            if (!value) {
              ctx.addIssue({
                code: 'custom',
                message: t('validation.confirmPasswordRequired'),
              })
            }
          }),
        })
        .superRefine((values, ctx) => {
          if (
            values.confirmPassword &&
            values.newPassword !== values.confirmPassword
          ) {
            ctx.addIssue({
              code: 'custom',
              path: ['confirmPassword'],
              message: tValidation('PASSWORD_MISMATCH'),
            })
          }
        }),
    [t, tValidation],
  )

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  })

  const errorKey = usersErrorKey(resetPassword.error)

  function errorText(key: UsersErrorKey): string {
    if (key === 'USER_NOT_FOUND') {
      return t('errors.notFound')
    }

    if (key === 'GENERIC') {
      return t('errors.generic')
    }

    return tValidation(key)
  }

  function onInvalid(errors: FieldErrors<ResetPasswordFormValues>) {
    const first = FIELD_ORDER.find((field) => errors[field])

    if (first) {
      form.setFocus(first)
    }
  }

  function onSubmit(values: ResetPasswordFormValues) {
    resetPassword.mutate(
      { id: user.id, newPassword: values.newPassword },
      {
        onSuccess: () => {
          form.reset({ newPassword: '', confirmPassword: '' })
          toast.success(t('toast.passwordReset'))
          onOpenChange(false)
        },
        onError: () => {
          form.reset({ newPassword: '', confirmPassword: '' })
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('reset.title')}</DialogTitle>
          <DialogDescription>
            {t('reset.description', { name: user.name })}
          </DialogDescription>
        </DialogHeader>
        {errorKey ? (
          <Alert variant="error">
            <AlertDescription>{errorText(errorKey)}</AlertDescription>
          </Alert>
        ) : null}
        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(onSubmit, onInvalid)}
            className="flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>{t('fields.newPassword')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="password"
                      autoComplete="new-password"
                      disabled={resetPassword.isPending}
                      placeholder={t('fields.newPasswordPlaceholder')}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>{t('fields.confirmPassword')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="password"
                      autoComplete="new-password"
                      disabled={resetPassword.isPending}
                      placeholder={t('fields.confirmPasswordPlaceholder')}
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
                disabled={resetPassword.isPending}
              >
                {t('cancel')}
              </Button>
              <Button
                type="submit"
                disabled={resetPassword.isPending}
                aria-busy={resetPassword.isPending}
              >
                {resetPassword.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="size-4" aria-hidden="true" />
                )}
                <span>{t('reset.submit')}</span>
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
