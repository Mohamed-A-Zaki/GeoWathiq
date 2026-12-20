import { expect, test } from '@playwright/test';
import {
  api,
  createCleanup,
  signInAsAdmin,
  uniqueName,
  useEnglish,
} from './support';

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
});

test('dashboard aggregates, quick links, and zero-count updates after asset changes', async ({
  page,
}) => {
  const cleanup = createCleanup();

  try {
    await signInAsAdmin(page);
    const client = api(page);

    const category = await client.createCategory({
      nameAr: `فئة أداء ${Date.now()}`,
      nameEn: uniqueName('E2E Dashboard Category'),
      description: 'Temporary category for dashboard aggregate checks',
    });
    cleanup.category(category.id);

    const assetName = uniqueName('E2E Dashboard Asset');
    const asset = await client.createAsset({
      name: assetName,
      categoryId: category.id,
      status: 'good',
      location: { latitude: 24.7136, longitude: 46.6753 },
    });
    cleanup.asset(asset.id);

    const listBefore = await client.listAssets();
    const totalBefore = listBefore.meta.total;

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: /^Welcome, / })).toBeVisible();
    await expect(page.getByText(/^Welcome, /)).toBeVisible();
    await expect(page.getByTestId('kpi-total')).toContainText(totalBefore.toLocaleString('en-US'));

    const categoryRow = page.getByTestId(`category-row-${category.id}`);
    await expect(categoryRow).toContainText(category.nameEn);
    await expect(categoryRow).toContainText('1');

    // Quick access links are real navigations for both shared and admin screens.
    await page.getByTestId('quick-assets').click();
    await expect(page.getByRole('heading', { level: 1, name: 'Asset registry' })).toBeVisible();
    await page.goto('/');
    await page.getByTestId('quick-map').click();
    await expect(page.getByRole('heading', { level: 1, name: 'Asset map' })).toBeVisible();
    await page.goto('/');
    await page.getByTestId('quick-categories').click();
    await expect(page.getByRole('heading', { level: 1, name: 'Categories' })).toBeVisible();
    await page.goto('/');
    await page.getByTestId('quick-accounts').click();
    await expect(page.getByRole('heading', { level: 1, name: 'Accounts' })).toBeVisible();

    // Soft-deleting the only asset in the temporary category returns its row to 0.
    await client.deleteAsset(asset.id);
    await page.goto('/');
    await expect(page.getByTestId('kpi-total')).toContainText((totalBefore - 1).toLocaleString('en-US'));
    const zeroRow = page.getByTestId(`category-row-${category.id}`);
    await expect(zeroRow).toContainText(category.nameEn);
    await expect(zeroRow).toContainText('0');
  } finally {
    await cleanup.run(page);
  }
});
