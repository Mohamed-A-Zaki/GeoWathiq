import { expect, test } from '@playwright/test';
import { signIn, signInAsAdmin, signOut, useEnglish } from './support';

test.describe('sign-in, session, and language', () => {
  test.beforeEach(async ({ page }) => {
    await useEnglish(page);
  });

  test('invalid credentials are reported', async ({ page }) => {
    const outcome = await signIn(
      page,
      'nobody@example.com',
      'wrong-password',
    );
    expect(outcome).toBe('failed');

    const alert = page.getByRole('alert');
    await expect(alert.getByText('Sign-in failed')).toBeVisible();
    await expect(
      alert.getByText('Invalid credentials. Check your email and password.'),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('a session survives a reload', async ({ page }) => {
    await signInAsAdmin(page);
    const navigation = page.getByRole('navigation', {
      name: 'Main navigation',
    });
    await expect(navigation).toBeVisible();

    await page.reload();

    await expect(navigation).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('sign-out ends access', async ({ page }) => {
    await signInAsAdmin(page);
    await signOut(page);
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/users');

    await expect(page).toHaveURL(/\/login$/);
  });

  test('language switching applies and persists', async ({ page }) => {
    await signInAsAdmin(page);
    const html = page.locator('html');
    const languageTrigger = page.locator('button:has(svg.lucide-languages)');

    await languageTrigger.click();
    await page.getByRole('menuitemradio', { name: 'العربية' }).click();
    await expect(html).toHaveAttribute('lang', 'ar');
    await expect(html).toHaveAttribute('dir', 'rtl');

    await page.reload();

    await expect(html).toHaveAttribute('lang', 'ar');
    await expect(html).toHaveAttribute('dir', 'rtl');

    await languageTrigger.click();
    await page.getByRole('menuitemradio', { name: 'English' }).click();
    await expect(html).toHaveAttribute('lang', 'en');
    await expect(html).toHaveAttribute('dir', 'ltr');
  });
});
