import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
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
import { useLogin } from '../api/useLogin'
import type { LoginCredentials } from '../types'

export function LoginPage() {
  const { t, i18n } = useTranslation('auth')
  const navigate = useNavigate()
  const loginMutation = useLogin()

  // Validation messages follow the active locale (PRD-004).
  const schema = useMemo(
    () =>
      z.object({
        email: z
          .string()
          .min(1, { message: t('login.validation.emailRequired') })
          .email({ message: t('login.validation.emailInvalid') }),
        password: z
          .string()
          .min(1, { message: t('login.validation.passwordRequired') }),
      }),
    // Rebuild when the language changes so messages switch with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [i18n.language],
  )

  const form = useForm<LoginCredentials>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  const invalidCredentials =
    loginMutation.error instanceof ApiError &&
    (loginMutation.error.status === 401 ||
      loginMutation.error.code === 'INVALID_CREDENTIALS')

  function onSubmit(values: LoginCredentials) {
    loginMutation.mutate(values, {
      onSuccess: ({ user }) => {
        navigate(user.mustChangePassword ? '/change-password' : '/', {
          replace: true,
        })
      },
    })
  }

  return (
    <main className="flex min-h-screen flex-col bg-[var(--color-surface-muted)]">
      <header className="flex justify-end p-4">
        <LanguageSwitch />
      </header>
      <div className="flex flex-1 items-start justify-center px-4 pb-16 sm:items-center">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>
              <h1 className="text-lg font-semibold">{t('login.title')}</h1>
            </CardTitle>
            <CardDescription>{t('login.subtitle')}</CardDescription>
          </CardHeader>
          <CardContent>
            {loginMutation.isError ? (
              <Alert variant="error" className="mb-4">
                <AlertTitle>{t('login.failedTitle')}</AlertTitle>
                <AlertDescription>
                  {invalidCredentials
                    ? t('login.invalidCredentials')
                    : t('login.genericError')}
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
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('login.email')}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="email"
                          dir="ltr"
                          autoComplete="username"
                          inputMode="email"
                          placeholder={t('login.emailPlaceholder')}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('login.password')}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          dir="ltr"
                          autoComplete="current-password"
                          placeholder={t('login.passwordPlaceholder')}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full"
                  disabled={loginMutation.isPending}
                  aria-disabled={loginMutation.isPending}
                  aria-busy={loginMutation.isPending}
                >
                  {loginMutation.isPending ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>{t('login.submit')}</span>
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
