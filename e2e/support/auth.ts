import { expect, type Page } from '@playwright/test';
import { adminEmail, adminPassword, seedAdminPassword } from './env';

export type SignInOutcome = 'signed-in' | 'must-change' | 'failed';

/**
 * Signs in through the real login form and reports which screen the app
 * landed on (PRD-006, PRD-035).
 */
export async function signIn(
  page: Page,
  email: string,
  password: string,
): Promise<SignInOutcome> {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect
    .poll(
      async () => {
        if (new URL(page.url()).pathname !== '/login') {
          return 'navigated';
        }

        const failed = await page
          .getByText('Sign-in failed')
          .isVisible()
          .catch(() => false);

        return failed ? 'failed' : 'pending';
      },
      { timeout: 20_000 },
    )
    .not.toBe('pending');

  const failed = await page
    .getByText('Sign-in failed')
    .isVisible()
    .catch(() => false);

  if (failed) {
    return 'failed';
  }

  return new URL(page.url()).pathname === '/change-password'
    ? 'must-change'
    : 'signed-in';
}

/**
 * Signs in as the admin, handles a freshly seeded must-change account, and
 * leaves the main navigation visible. The seed password is only tried when
 * `E2E_ADMIN_PASSWORD` does not match yet.
 */
export async function signInAsAdmin(page: Page): Promise<void> {
  const email = adminEmail();
  const password = adminPassword();
  let outcome = await signIn(page, email, password);
  const seedPassword = seedAdminPassword();

  if (
    outcome === 'failed' &&
    seedPassword &&
    seedPassword !== password
  ) {
    outcome = await signIn(page, email, seedPassword);
  }

  if (outcome === 'failed') {
    throw new Error(
      `Could not sign in as ${email}. Set E2E_ADMIN_PASSWORD to the current admin password.`,
    );
  }

  if (outcome === 'must-change') {
    await completeForcedChangeIfShown(page, password);
  } else {
    await expect(
      page.getByRole('navigation', { name: 'Main navigation' }),
    ).toBeVisible();
  }
}

/** Completes the forced-change screen when it is the current page (PRD-035). */
export async function completeForcedChangeIfShown(
  page: Page,
  newPassword: string,
): Promise<void> {
  if (new URL(page.url()).pathname !== '/change-password') {
    return;
  }

  await page.getByLabel('New password', { exact: true }).fill(newPassword);
  await page
    .getByLabel('Confirm new password', { exact: true })
    .fill(newPassword);
  await page.getByRole('button', { name: 'Change password' }).click();

  await page.waitForURL((url) => url.pathname === '/');
  await expect(
    page.getByRole('navigation', { name: 'Main navigation' }),
  ).toBeVisible();
}

/** Signs out through the account menu and waits for the login screen. */
export async function signOut(page: Page): Promise<void> {
  const accountMenu = page.getByRole('button', { name: 'Account menu' });

  if (!(await accountMenu.isVisible().catch(() => false))) {
    await page.goto('/login');
    return;
  }

  await accountMenu.click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await page.waitForURL('**/login');
}
