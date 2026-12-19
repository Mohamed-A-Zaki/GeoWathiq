import { useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Check,
  CircleAlert,
  Loader2,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { LanguageSwitch } from '@/shared/components/layout/LanguageSwitch'
import { ApiError } from '@/shared/types/api'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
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
 * Username/password sign-in (PRD-006, PRD-010, PRD-047, DS-040). The page
 * never shows which field was wrong, never prefills or keeps a failed
 * password, and redirects to `/` on success.
 */
export function SignInPage() {
  const { t } = useTranslation('auth')
  const { t: tCommon } = useTranslation('common')
  const { t: tShell } = useTranslation('shell')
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

  const brandPoints = t('signIn.brand.points', {
    returnObjects: true,
  }) as string[]

  return (
    <main className="grid min-h-dvh grid-cols-[var(--auth-layout-columns)] overflow-y-auto bg-[var(--color-surface-subtle)] max-compact:grid-cols-1">
      <section className="relative flex flex-col justify-between overflow-hidden p-[var(--auth-brand-padding)] text-white [background-image:var(--auth-brand-gradient)] before:pointer-events-none before:absolute before:start-[-60px] before:top-[-100px] before:size-[var(--auth-brand-circle-sm)] before:rounded-full before:bg-[rgba(255,255,255,0.06)] before:content-[''] after:pointer-events-none after:absolute after:end-[-80px] after:bottom-[-120px] after:size-[var(--auth-brand-circle-lg)] after:rounded-full after:bg-[rgba(255,255,255,0.08)] after:content-[''] max-compact:hidden">
        <div className="relative z-[1] flex items-center gap-[var(--spacing-3)] text-[length:var(--auth-brand-mark-size)] [font-weight:var(--auth-brand-mark-weight)]">
          <span className="inline-grid size-[var(--auth-brand-logo-size)] shrink-0 place-items-center rounded-[var(--auth-brand-logo-radius)] border border-[var(--auth-brand-logo-border)] bg-[var(--auth-brand-logo-bg)]">
            <ShieldCheck
              className="size-[var(--icon-size-lg)]"
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </span>
          <span>
            {tCommon('app.title')}
            <br />
            <span className="text-[length:var(--text-sm)] font-normal opacity-75">
              {tShell('brand.sublabel')}
            </span>
          </span>
        </div>

        <div className="relative z-[1]">
          <p className="max-w-[var(--auth-brand-title-max-width)] text-[length:var(--auth-brand-title-size)] leading-[var(--auth-brand-title-line-height)] font-bold">
            {t('signIn.brand.tagline')}
          </p>
          <p className="mt-[var(--spacing-2)] max-w-[var(--auth-brand-text-max-width)] text-[var(--color-text-on-primary-panel)]">
            {t('signIn.brand.description')}
          </p>
          <ul className="mt-[var(--auth-brand-points-margin-top)] grid list-none gap-[var(--auth-brand-points-gap)] p-0">
            {brandPoints.map((point) => (
              <li
                key={point}
                className="flex items-center gap-[var(--auth-brand-point-item-gap)] text-[length:var(--auth-brand-point-font)] text-[var(--color-text-on-primary-points)]"
              >
                <Check
                  className="size-[var(--icon-size-sm)] shrink-0"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="flex min-w-0 items-center justify-center p-[var(--auth-panel-padding)]">
        <Card className="w-full max-w-[var(--auth-card-max-width)] gap-0 overflow-visible rounded-[var(--auth-card-radius)] border-[var(--auth-card-border)] p-[var(--auth-card-padding)] shadow-[var(--auth-card-shadow)]">
          <div className="mb-[var(--auth-topline-margin-bottom)] flex items-center justify-between gap-[var(--spacing-3)]">
            <div className="flex min-w-0 items-center gap-[var(--spacing-3)] text-[length:var(--auth-brand-mark-size)] [font-weight:var(--auth-brand-mark-weight)] text-[var(--color-primary-700)]">
              <span className="inline-grid size-[var(--auth-brand-logo-size)] shrink-0 place-items-center rounded-[var(--auth-brand-logo-radius)] border border-[var(--color-primary-100)] bg-[var(--color-primary-50)]">
                <ShieldCheck
                  className="size-[var(--icon-size-md)]"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>
              <span className="truncate">{tCommon('app.title')}</span>
            </div>
            <LanguageSwitch />
          </div>

          <h1 className="text-[length:var(--auth-card-title-size)] font-bold leading-tight">
            {t('signIn.title')}
          </h1>
          <p className="mt-[var(--spacing-1)] mb-[var(--spacing-5)] text-[length:var(--auth-card-subtitle-size)] text-[var(--color-text-muted)]">
            {t('signIn.subtitle')}
          </p>

          {errorMessage ? (
            <Alert variant="error" className="mb-3">
              <CircleAlert aria-hidden="true" strokeWidth={1.8} />
              <AlertTitle>{t('signIn.failedTitle')}</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : null}

          <Form {...form}>
            <form
              noValidate
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex flex-col"
            >
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>{t('signIn.username')}</FormLabel>
                    <div className="relative">
                      <User
                        className="pointer-events-none absolute start-[var(--input-icon-inset)] top-[10px] size-[var(--icon-size-sm)] text-[var(--color-neutral-500)]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <FormControl>
                        <Input
                          {...field}
                          type="text"
                          autoComplete="username"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          placeholder={t('signIn.usernamePlaceholder')}
                          className="ps-[var(--input-icon-padding)]"
                        />
                      </FormControl>
                    </div>
                    <FormDescription>
                      {t('signIn.usernameHint')}
                    </FormDescription>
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
                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute start-[var(--input-icon-inset)] top-[10px] size-[var(--icon-size-sm)] text-[var(--color-neutral-500)]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          autoComplete="current-password"
                          placeholder={t('signIn.passwordPlaceholder')}
                          className="ps-[var(--input-icon-padding)]"
                        />
                      </FormControl>
                    </div>
                    <FormDescription>
                      {t('signIn.passwordHint')}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="mt-[var(--spacing-1)] w-full"
                disabled={signInMutation.isPending}
                aria-disabled={signInMutation.isPending}
                aria-busy={signInMutation.isPending}
              >
                {signInMutation.isPending ? (
                  <Loader2
                    className="size-[var(--icon-size-sm)] animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Check
                    className="size-[var(--icon-size-sm)]"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                )}
                <span>{t('signIn.submit')}</span>
              </Button>
            </form>
          </Form>
        </Card>
      </section>
    </main>
  )
}
