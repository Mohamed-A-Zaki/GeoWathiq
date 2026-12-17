import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { LanguageSwitch } from '@/shared/components/layout/LanguageSwitch'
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
import { getPasswordError, getUsernameError } from '@/shared/validation'
import { useSignIn } from '../api/useSignIn'
import type { SignInCredentials } from '../types'

function isInvalidCredentialsError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 401 || error.code === 'INVALID_CREDENTIALS')
  )
}

function isTooManyAttemptsError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 429 || error.code === 'TOO_MANY_ATTEMPTS')
  )
}

/**
 * Username/password sign-in (PRD-006, PRD-010, PRD-047). The page never shows
 * which field was wrong, never prefills or keeps a failed password, and
 * redirects to `/` on success.
 */
export function SignInPage() {
  const { t } = useTranslation('auth')
  const { t: tValidation } = useTranslation('validation')
  const navigate = useNavigate()
  const signInMutation = useSignIn()

  // Rebuild validation messages when the language changes (PRD-004).
  const schema = useMemo(
    () =>
      z.object({
        username: z.string().superRefine((value, ctx) => {
          const code = getUsernameError(value)

          if (code) {
            ctx.addIssue({
              code: 'custom',
              message: tValidation(code),
            })
          }
        }),
        password: z.string().superRefine((value, ctx) => {
          const code = getPasswordError(value)

          if (code) {
            ctx.addIssue({
              code: 'custom',
              message: tValidation(code),
            })
          }
        }),
      }),
    [tValidation],
  )

  const form = useForm<SignInCredentials>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  })

  function onSubmit(values: SignInCredentials) {
    signInMutation.mutate(
      {
        username: values.username.trim(),
        password: values.password,
      },
      {
        onSuccess: () => {
          navigate('/', { replace: true })
        },
        onError: () => {
          // Never keep the attempted password in the field after a failure.
          form.resetField('password')
        },
      },
    )
  }

  const errorMessage = !signInMutation.isError
    ? null
    : isInvalidCredentialsError(signInMutation.error)
      ? t('signIn.invalidCredentials')
      : isTooManyAttemptsError(signInMutation.error)
        ? t('signIn.tooManyAttempts')
        : t('signIn.genericError')

  return (
    <main className="flex min-h-screen flex-col bg-[var(--color-surface-subtle)]">
      <header className="flex justify-end p-4">
        <LanguageSwitch />
      </header>
      <div className="flex flex-1 items-start justify-center px-4 pb-16 sm:items-center">
        <Card className="w-full max-w-[420px]">
          <CardHeader>
            <CardTitle>
              <h1 className="text-lg font-semibold">{t('signIn.title')}</h1>
            </CardTitle>
            <CardDescription>{t('signIn.subtitle')}</CardDescription>
          </CardHeader>
          <CardContent>
            {errorMessage ? (
              <Alert variant="error" className="mb-4">
                <AlertTitle>{t('signIn.failedTitle')}</AlertTitle>
                <AlertDescription>{errorMessage}</AlertDescription>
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
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>{t('signIn.username')}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="text"
                          autoComplete="username"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          placeholder={t('signIn.usernamePlaceholder')}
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
                      <FormLabel required>{t('signIn.password')}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          autoComplete="current-password"
                          placeholder={t('signIn.passwordPlaceholder')}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full"
                  disabled={signInMutation.isPending}
                  aria-disabled={signInMutation.isPending}
                  aria-busy={signInMutation.isPending}
                >
                  {signInMutation.isPending ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>{t('signIn.submit')}</span>
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
