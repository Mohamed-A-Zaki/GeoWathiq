import { expect, type Page } from '@playwright/test';
import {
  adminPassword,
  adminUsername,
  viewerPassword,
  viewerUsername,
} from './env';

export type SignInOutcome = 'signed-in' | 'failed';

/**
 * Signs in through the real login form and reports whether the app accepted
 * the credentials (PRD-006, PRD-046).
 */
export async function signIn(
  page: Page,
  username: string,
  password: string,
): Promise<SignInOutcome> {
  await page.goto('/login');
  await page.locator('input[autocomplete="username"]').fill(username);
  await page.locator('input[autocomplete="current-password"]').fill(password);
  await page.locator('form button[type="submit"]').click();

  await expect
    .poll(
      async () => {
        if (new URL(page.url()).pathname !== '/login') {
          return 'navigated';
        }

        const failed = await page
          .locator('main [role="alert"]')
          .first()
          .isVisible()
          .catch(() => false);

        return failed ? 'failed' : 'pending';
      },
      { timeout: 20_000 },
    )
    .not.toBe('pending');

  return (await page
    .locator('main [role="alert"]')
    .first()
    .isVisible()
    .catch(() => false))
    ? 'failed'
    : 'signed-in';
}

async function expectSignedIn(page: Page): Promise<void> {
  await expect(page.getByRole('banner')).toBeVisible();
}

export async function signInAsAdmin(page: Page): Promise<void> {
  const outcome = await signIn(
    page,
    adminUsername(),
    adminPassword(),
  );

  if (outcome === 'failed') {
    throw new Error(
      `Could not sign in as ${adminUsername()}. Check E2E_ADMIN_USERNAME and E2E_ADMIN_PASSWORD.`,
    );
  }

  await expectSignedIn(page);
}

export async function signInAsViewer(page: Page): Promise<void> {
  const outcome = await signIn(
    page,
    viewerUsername(),
    viewerPassword(),
  );

  if (outcome === 'failed') {
    throw new Error(
      `Could not sign in as ${viewerUsername()}. Check E2E_VIEWER_USERNAME and E2E_VIEWER_PASSWORD.`,
    );
  }

  await expectSignedIn(page);
}

/** Signs out through the shell control and waits for the login screen. */
export async function signOut(page: Page): Promise<void> {
  const directButton = page.getByRole('button', { name: 'Sign out' });

  if (await directButton.isVisible().catch(() => false)) {
    await directButton.click();
    await page.waitForURL('**/login');
    return;
  }

  const accountMenu = page.getByRole('button', { name: 'Account menu' });

  if (await accountMenu.isVisible().catch(() => false)) {
    await accountMenu.click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await page.waitForURL('**/login');
    return;
  }

  throw new Error('Could not find a sign-out control in the app shell.');
}

/** Current visible heading text, used for role/locale assertions. */
export async function visibleHeading(page: Page): Promise<string> {
  return (await page.getByRole('heading', { level: 1 }).first().textContent())
    ?.trim() ?? '';
}
