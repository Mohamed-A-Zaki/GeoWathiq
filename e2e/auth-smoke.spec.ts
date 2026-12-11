import { expect, test, type Page } from '@playwright/test'

const APP_ORIGIN = process.env.E2E_APP_ORIGIN ?? 'http://localhost:5173'
const API_URL = process.env.E2E_API_URL ?? 'http://localhost:3000/api/v1'

// `yarn test:e2e` loads backend/.env (seed values) and e2e/.env (overrides).
const adminEmail =
  process.env.E2E_ADMIN_EMAIL ?? process.env.SEED_ADMIN_EMAIL ?? ''
const seedPassword = process.env.SEED_ADMIN_PASSWORD ?? ''
const adminPassword =
  process.env.E2E_ADMIN_PASSWORD ??
  (seedPassword ? `${seedPassword}-e2e` : '')

type SignInOutcome = 'ok' | 'must-change' | 'failed'

async function attemptSignIn(
  page: Page,
  email: string,
  password: string,
): Promise<SignInOutcome> {
  await page.goto('/login')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect
    .poll(
      async () => {
        if (new URL(page.url()).pathname !== '/login') {
          return 'navigated'
        }

        const failed = await page
          .getByText('Sign-in failed')
          .isVisible()
          .catch(() => false)

        return failed ? 'failed' : 'pending'
      },
      { timeout: 20_000 },
    )
    .not.toBe('pending')

  const failed = await page
    .getByText('Sign-in failed')
    .isVisible()
    .catch(() => false)

  if (failed) {
    return 'failed'
  }

  return new URL(page.url()).pathname === '/change-password'
    ? 'must-change'
    : 'ok'
}

/** Completes the forced initial password change (PRD-035). */
async function completeForcedPasswordChange(
  page: Page,
  newPassword: string,
): Promise<void> {
  await page.getByLabel('New password', { exact: true }).fill(newPassword)
  await page
    .getByLabel('Confirm new password', { exact: true })
    .fill(newPassword)
  await page.getByRole('button', { name: 'Change password' }).click()

  await page.waitForURL((url) => url.pathname === '/')
  await expect(
    page.getByRole('navigation', { name: 'Main navigation' }),
  ).toBeVisible()
}

test.describe('sign-in and role denial smoke', () => {
  test.beforeEach(async ({ page }) => {
    // Pin the locale so accessible names are stable across runs.
    await page.addInitScript(() => {
      window.localStorage.setItem('geowathiq.language', 'en')
    })
  })

  test('admin creates a viewer and the viewer cannot open the users screen', async ({
    page,
    request,
  }) => {
    test.skip(
      !adminEmail || !adminPassword,
      'Set E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD or the SEED_ADMIN_* variables.',
    )

    // Sign in with the desired E2E password first; on a freshly seeded database
    // the admin still has the seed password and must change it (PRD-035).
    let outcome = await attemptSignIn(page, adminEmail, adminPassword)

    if (outcome === 'failed' && seedPassword && seedPassword !== adminPassword) {
      outcome = await attemptSignIn(page, adminEmail, seedPassword)
    }

    if (outcome === 'failed') {
      throw new Error(
        `Could not sign in as ${adminEmail}. Set E2E_ADMIN_PASSWORD to a password that differs from SEED_ADMIN_PASSWORD.`,
      )
    }

    if (outcome === 'must-change') {
      await completeForcedPasswordChange(page, adminPassword)
    } else {
      await expect(
        page.getByRole('navigation', { name: 'Main navigation' }),
      ).toBeVisible()
    }

    const adminCookie = (await page.context().cookies()).find(
      (cookie) => cookie.name === 'gw_session',
    )

    const stamp = Date.now()
    const viewerEmail = `e2e-viewer-${stamp}@example.com`
    const viewerInitialPassword = `viewer-${stamp}-initial`
    let viewerId: string | undefined

    try {
      const created = await page.request.post(`${API_URL}/users`, {
        headers: { Origin: APP_ORIGIN },
        data: {
          name: 'E2E Viewer',
          email: viewerEmail,
          password: viewerInitialPassword,
          role: 'viewer',
        },
      })

      expect(created.status()).toBe(201)
      const body = (await created.json()) as { user: { id: string } }
      viewerId = body.user.id

      await page.getByRole('button', { name: 'Account menu' }).click()
      await page.getByRole('menuitem', { name: 'Sign out' }).click()
      await page.waitForURL('**/login')

      // Admin-created accounts do not force a password change (PRD-035).
      const viewerOutcome = await attemptSignIn(
        page,
        viewerEmail,
        viewerInitialPassword,
      )
      expect(viewerOutcome).toBe('ok')
      await expect(
        page.getByRole('navigation', { name: 'Main navigation' }),
      ).toBeVisible()

      // Admin-only navigation is filtered out for a Viewer (PRD-002, PRD-008).
      await expect(page.getByRole('link', { name: 'Users' })).toHaveCount(0)

      // A direct visit is denied with the 403 page, not the users screen.
      await page.goto('/users')
      await page.waitForURL('**/403')
      await expect(
        page.getByRole('heading', { name: 'Not authorized' }),
      ).toBeVisible()

      // Assets stays available to the Viewer. The assets page itself arrives
      // with FEAT-002, so this proves the link and the shell remain reachable.
      await page.goto('/')
      const assetsLink = page
        .getByRole('navigation', { name: 'Main navigation' })
        .getByRole('link', { name: 'Assets' })
      await expect(assetsLink).toBeVisible()
      await assetsLink.click()
      await expect(page).not.toHaveURL(/\/403$/)
    } finally {
      if (viewerId && adminCookie) {
        const deletion = await request.delete(`${API_URL}/users/${viewerId}`, {
          headers: {
            Cookie: `${adminCookie.name}=${adminCookie.value}`,
            Origin: APP_ORIGIN,
          },
        })

        if (!deletion.ok()) {
          console.warn(
            `Could not remove the E2E viewer ${viewerEmail}: ${deletion.status()}`,
          )
        }
      }
    }
  })
})
