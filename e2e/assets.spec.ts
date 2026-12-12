import { expect, test } from '@playwright/test';
import {
  api,
  createCleanup,
  photoFile,
  signInAsAdmin,
  uniqueName,
  useEnglish,
} from './support';

test.describe('asset registration', () => {
  test.beforeEach(async ({ page }) => {
    await useEnglish(page);
  });

  test('required fields, create, edit, and delete', async ({ page }) => {
    test.setTimeout(90_000);
    const cleanup = createCleanup();
    const categoryName = uniqueName('Asset category');
    const assetName = uniqueName('Temporary asset');
    const updatedName = uniqueName('Updated asset');
    const notes = uniqueName('Asset notes');
    let categoryId: string | undefined;
    let assetId: string | undefined;

    try {
      await signInAsAdmin(page);

      const category = await api(page).createCategory({ name: categoryName });
      categoryId = cleanup.category(category.id);

      await page.goto('/assets/new');
      await expect(
        page.getByRole('heading', { name: 'Add asset' }),
      ).toBeVisible();

      await page.getByRole('button', { name: 'Save asset' }).click();
      await expect(page.getByText('This field is required.')).toHaveCount(2);
      await expect(page.getByText('Location is required.')).toBeVisible();
      await expect(page.getByText('A photo is required.')).toBeVisible();
      await expect(page).toHaveURL(/\/assets\/new$/);

      await page.getByLabel(/^Name/).fill(assetName);

      const categorySelect = page.getByRole('combobox', {
        name: 'Category',
      });
      await expect(categorySelect).toBeEnabled();
      await categorySelect.click();
      await page.getByRole('option', { name: categoryName }).click();

      await page.getByRole('combobox', { name: 'Status' }).click();
      await page.getByRole('option', { name: 'Needs maintenance' }).click();

      await page.getByLabel(/^Latitude/).fill('24.7136');
      await page.getByLabel(/^Longitude/).fill('46.6753');
      await page
        .getByLabel(/^Photo/)
        .setInputFiles(photoFile());

      await page.getByRole('button', { name: 'Save asset' }).click();
      await expect(page.getByText('Asset created.')).toBeVisible();
      await expect(page).toHaveURL(/\/assets$/);

      const createdRow = page.getByRole('row').filter({ hasText: assetName });
      await expect(createdRow).toHaveCount(1);
      await expect(createdRow.getByText(categoryName)).toBeVisible();
      await expect(createdRow.getByText('Needs maintenance')).toBeVisible();

      const created = (await api(page).getAssets(assetName)).find(
        (asset) => asset.name === assetName,
      );

      if (!created) {
        throw new Error(`Created asset ${assetName} was not found`);
      }

      assetId = cleanup.asset(created.id);
      expect(created.assetNumber).toBeTruthy();

      await page.goto(`/assets/${created.id}/edit`);
      await expect(
        page.getByRole('heading', { name: 'Edit asset' }),
      ).toBeVisible();
      await expect(page.getByText('Asset number', { exact: true })).toBeVisible();
      await expect(
        page.getByText(created.assetNumber, { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText('Registration date', { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole('textbox', { name: /Asset number/ }),
      ).toHaveCount(0);

      await page.getByLabel(/^Name/).fill(updatedName);
      await page.getByLabel(/^Notes/).fill(notes);
      await page.getByRole('combobox', { name: 'Status' }).click();
      await page.getByRole('option', { name: 'Good' }).click();
      await page.getByRole('button', { name: 'Save changes' }).click();

      await expect(page.getByText('Asset updated.')).toBeVisible();
      await expect(page).toHaveURL(/\/assets$/);

      const updatedRow = page
        .getByRole('row')
        .filter({ hasText: updatedName });
      await expect(updatedRow).toHaveCount(1);
      await expect(updatedRow.getByText('Good')).toBeVisible();

      const updated = await api(page).getAsset(created.id);
      expect(updated.name).toBe(updatedName);
      expect(updated.notes).toBe(notes);
      expect(updated.status).toBe('good');

      await updatedRow.getByRole('button', { name: 'Actions' }).click();
      await page.getByRole('menuitem', { name: 'Delete' }).click();
      const deleteDialog = page.getByRole('alertdialog');
      await deleteDialog.getByRole('button', { name: 'Delete' }).click();
      await expect(deleteDialog).toHaveCount(0);
      await expect(updatedRow).toHaveCount(0);

      const remaining = await api(page).getAssets(updatedName);
      expect(remaining.some((asset) => asset.id === created.id)).toBeFalsy();
    } finally {
      await cleanup.run(page);
    }

    expect(categoryId && assetId).toBeTruthy();

    const adminApi = api(page);
    const [categories, assets] = await Promise.all([
      adminApi.getCategories(),
      adminApi.getAssets(updatedName),
    ]);
    expect(
      categories.some((category) => category.id === categoryId),
    ).toBeFalsy();
    expect(assets.some((asset) => asset.id === assetId)).toBeFalsy();
  });
});
