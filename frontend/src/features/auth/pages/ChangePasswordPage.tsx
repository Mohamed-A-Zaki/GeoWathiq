import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Loader2, LogOut } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { LanguageSwitch } from '@/shared/components/language-switch'
import { ApiError } from '@/shared/types/api'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'
import { useChangePassword } from '../api/useChangePassword'
import { useLogout } from '../api/useLogout'
import type { ChangePasswordPayload } from '../types'

/** Server codes that map to a specific field message instead of a banner. */
const FIELD_ERROR_CODES = [
  'PASSWORD_REQUIRED',
  'PASSWORD_UNCHANGED',
  'PASSWORD_MISMATCH',
] as const

/**
 * The only screen a must-change user can reach until a valid password is
 * accepted (PRD-035, ARCH-029, DS-016).
 */
export function ChangePasswordPage() {
  const { t, i18n } = useTranslation('auth')
  const navigate = useNavigate()
  const changeMutation = useChangePassword()
  const logoutMutation = useLogout()

  // Validation messages follow the active locale (PRD-004).
  const schema = useMemo(
    () =>
      z
        .object({
          newPassword: z.string().refine((value) => value.trim().length > 0, {
            message: t('changePassword.validation.newPasswordRequired'),
          }),
          confirmPassword: z
            .string()
            .refine((value) => value.trim().length > 0, {
              message: t('changePassword.validation.confirmPasswordRequired'),
            }),
        })
        .refine((values) => values.newPassword === values.confirmPassword, {
          path: ['confirmPassword'],
          message: t('changePassword.validation.mismatch'),
        }),
    // Rebuild when the language changes so messages switch with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [i18n.language],
  )

  const form = useForm<ChangePasswordPayload>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  })

  const serverError = changeMutation.error
  const serverErrorCode =
    serverError instanceof ApiError ? serverError.code : undefined
  const showGenericError =
    changeMutation.isError &&
    !(
      serverErrorCode &&
      (FIELD_ERROR_CODES as readonly string[]).includes(serverErrorCode)
    )

  function onSubmit(values: ChangePasswordPayload) {
    form.clearErrors()
    changeMutation.mutate(values, {
      onError: (error) => {
        if (!(error instanceof ApiError)) {
          return
        }

        switch (error.code) {
          case 'PASSWORD_REQUIRED':
            form.setError('newPassword', {
              message: t('changePassword.errors.required'),
            })
            break
          case 'PASSWORD_UNCHANGED':
            form.setError('newPassword', {
              message: t('changePassword.errors.unchanged'),
            })
            break
          case 'PASSWORD_MISMATCH':
            form.setError('confirmPassword', {
              message: t('changePassword.errors.mismatch'),
            })
            break
        }
      },
      onSuccess: () => {
        navigate('/', { replace: true })
      },
    })
  }

  function onSignOut() {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        navigate('/login', { replace: true })
      },
    })
  }

  return (
    <main className="flex min-h-screen flex-col bg-[var(--color-surface-muted)]">
      <header className="flex items-center justify-end gap-2 p-4">
        <LanguageSwitch />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onSignOut}
          disabled={logoutMutation.isPending}
          aria-disabled={logoutMutation.isPending}
          aria-busy={logoutMutation.isPending}
        >
          <LogOut aria-hidden="true" className="size-4" />
          <span>{t('changePassword.signOut')}</span>
        </Button>
      </header>
      <div className="flex flex-1 items-start justify-center px-4 pb-16 sm:items-center">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>
              <h1 className="text-lg font-semibold">
                {t('changePassword.title')}
              </h1>
            </CardTitle>
            <CardDescription>{t('changePassword.subtitle')}</CardDescription>
          </CardHeader>
          <CardContent>
            {showGenericError ? (
              <Alert variant="error" className="mb-4">
                <AlertTitle>{t('changePassword.failedTitle')}</AlertTitle>
                <AlertDescription>
                  {t('changePassword.errors.generic')}
                </AlertDescription>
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
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>
                        {t('changePassword.newPassword')}
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          autoComplete="new-password"
                          placeholder={t(
                            'changePassword.newPasswordPlaceholder',
                          )}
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
                      <FormLabel required>
                        {t('changePassword.confirmPassword')}
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          autoComplete="new-password"
                          placeholder={t(
                            'changePassword.confirmPasswordPlaceholder',
                          )}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full"
                  disabled={changeMutation.isPending}
                  aria-disabled={changeMutation.isPending}
                  aria-busy={changeMutation.isPending}
                >
                  {changeMutation.isPending ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Check className="size-4" aria-hidden="true" />
                  )}
                  <span>{t('changePassword.submit')}</span>
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
