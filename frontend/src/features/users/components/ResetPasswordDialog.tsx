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
import { useResetPassword } from '../api/useResetPassword'
import { usersErrorKey } from '../errorMessages'
import type { User } from '../types'

interface ResetPasswordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User
}

interface ResetPasswordFormValues {
  password: string
}

/** Admin-only password reset; the new value is never shown again (PRD-011). */
export function ResetPasswordDialog({
  open,
  onOpenChange,
  user,
}: ResetPasswordDialogProps) {
  const { t, i18n } = useTranslation('common')
  const resetPassword = useResetPassword()

  const schema = useMemo(
    () =>
      z.object({
        password: z
          .string()
          .min(1, { message: t('users.validation.passwordRequired') }),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [i18n.language],
  )

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '' },
  })

  const errorKey = usersErrorKey(resetPassword.error)

  function onSubmit(values: ResetPasswordFormValues) {
    resetPassword.mutate(
      { id: user.id, password: values.password },
      {
        onSuccess: () => {
          toast.success(t('users.toast.passwordReset'))
          onOpenChange(false)
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('users.reset.title')}</DialogTitle>
          <DialogDescription>
            {t('users.reset.description', { name: user.name })}
          </DialogDescription>
        </DialogHeader>
        {errorKey ? (
          <Alert variant="error">
            <AlertDescription>{t(`users.errors.${errorKey}`)}</AlertDescription>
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
                disabled={resetPassword.isPending}
              >
                {t('users.cancel')}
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
                <span>{t('users.reset.submit')}</span>
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
