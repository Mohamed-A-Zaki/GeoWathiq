import { expect, test } from '@playwright/test';
import {
  adminPassword,
  adminUsername,
  api,
  signIn,
  signInAsAdmin,
  signInAsViewer,
  signOut,
  uniqueUsername,
  useEnglish,
} from './support';

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
});

test('sign-in errors, admin session, language persistence, sign-out, and auth guard', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByLabel(/^Username/).fill(uniqueUsername('missing.user'));
  await page.getByLabel(/^Password/).fill('WrongPassword1');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByText('Sign-in failed')).toBeVisible();
  await expect(page.getByText('Invalid username or password.')).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/login');

  const outcome = await signIn(page, adminUsername(), adminPassword());
  expect(outcome).toBe('signed-in');

  await expect(page.getByRole('heading', { level: 1, name: /^Welcome, / })).toBeVisible();
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(navigation.getByRole('link', { name: 'Dashboard' })).toBeVisible();
  await expect(navigation.getByRole('link', { name: 'Assets' })).toBeVisible();
  await expect(navigation.getByRole('link', { name: 'Map' })).toBeVisible();
  await expect(navigation.getByRole('link', { name: 'Categories' })).toBeVisible();
  await expect(navigation.getByRole('link', { name: 'Accounts' })).toBeVisible();

  // Language switch persists across reload and toggles document direction.
  const languageButton = page.locator('button[data-current-language]');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await languageButton.click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  expect(await page.evaluate(() => localStorage.getItem('geowathiq.lang'))).toBe('ar');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(languageButton).toHaveAttribute('data-current-language', 'ar');
  await languageButton.click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  expect(await page.evaluate(() => localStorage.getItem('geowathiq.lang'))).toBe('en');

  await signOut(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();

  await page.goto('/assets');
  await page.waitForURL('**/login');
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
});

test('viewer read-only navigation, shared dashboard/assets/map, and not-authorized view', async ({
  page,
}) => {
  await signInAsViewer(page);
  await expect(page.getByRole('heading', { level: 1, name: /^Welcome, / })).toBeVisible();

  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(navigation.getByRole('link', { name: 'Dashboard' })).toBeVisible();
  await expect(navigation.getByRole('link', { name: 'Assets' })).toBeVisible();
  await expect(navigation.getByRole('link', { name: 'Map' })).toBeVisible();
  await expect(navigation.getByRole('link', { name: 'Categories' })).toHaveCount(0);
  await expect(navigation.getByRole('link', { name: 'Accounts' })).toHaveCount(0);
  await expect(page.getByTestId('quick-categories')).toHaveCount(0);
  await expect(page.getByTestId('quick-accounts')).toHaveCount(0);

  await navigation.getByRole('link', { name: 'Assets' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Asset registry' })).toBeVisible();
  await expect(
    page.getByText('Read-only mode: adding, editing, and deleting assets is disabled.'),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Add asset' })).toHaveCount(0);
  const firstRow = page.locator('tbody tr').first();
  await expect(firstRow).toBeVisible();
  await expect(firstRow.getByRole('button', { name: 'View details' })).toBeVisible();
  await expect(firstRow.getByRole('link', { name: 'Edit' })).toHaveCount(0);
  await expect(firstRow.getByRole('button', { name: 'Delete' })).toHaveCount(0);

  // Viewer row action opens the read-only map details panel.
  await firstRow.getByRole('button', { name: 'View details' }).click();
  await expect(page).toHaveURL(/\/map\?asset=/);
  await expect(page.getByRole('heading', { level: 1, name: 'Asset map' })).toBeVisible();
  const details = page.getByRole('complementary', { name: 'Asset details' });
  await expect(details).toBeVisible();
  await expect(details.getByRole('button', { name: 'Close' })).toBeVisible();
  await expect(details.getByText('Read-only mode: adding, editing, and deleting assets is disabled.')).toBeVisible();

  // Viewer keeps the session but sees the localized not-authorized view on admin routes.
  const assets = await api(page).listAssets();
  const assetId = assets.items[0]?.id;
  expect(assetId).toBeTruthy();

  for (const path of [
    '/categories',
    '/accounts',
    '/assets/new',
    `/assets/${assetId}/edit`,
    '/unauthorized',
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: 'Not authorized' })).toBeVisible();
    await expect(navigation).toBeVisible();
  }

  await page.getByRole('link', { name: 'Back to home' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: /^Welcome, / })).toBeVisible();
});

test('admin sign-in helper works directly from a clean context', async ({ page }) => {
  await signInAsAdmin(page);
  await expect(page.getByRole('heading', { level: 1, name: /^Welcome, / })).toBeVisible();
  await expect(page.getByText(/^Welcome, /)).toBeVisible();
});
