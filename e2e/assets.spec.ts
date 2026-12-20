import { expect, test } from '@playwright/test';
import {
  api,
  createCleanup,
  photoFile,
  signInAsAdmin,
  selectComboboxOption,
  uniqueName,
  useEnglish,
} from './support';

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
});

test('asset create with validation, photo, nearby warning, edit replace/remove, and soft delete', async ({
  page,
}) => {
  const cleanup = createCleanup();

  try {
    await signInAsAdmin(page);
    const client = api(page);

    const category = await client.createCategory({
      nameAr: `\u0641\u0626\u0629 \u062a\u062c\u0631\u064a\u0628\u0629 ${Date.now()}`,
      nameEn: uniqueName('E2E Asset Category'),
      description: 'Temporary category for asset lifecycle checks',
    });
    cleanup.category(category.id);

    // Create form validation errors.
    await page.goto('/assets/new');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Add new asset' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(
      page.getByText('Asset name is required (up to 100 characters)'),
    ).toBeVisible();
    await expect(page.getByText('Category is required')).toBeVisible();
    await expect(
      page.getByText('Set a location inside Saudi Arabia'),
    ).toBeVisible();

    const firstAssetName = uniqueName('E2E Asset One');
    await page.getByLabel(/^Asset name/).fill(firstAssetName);
    await selectComboboxOption(page, 'Category', category.nameEn);
    await page.getByLabel(/^Latitude/).fill('24.7136');
    await page.getByLabel(/^Longitude/).fill('46.6753');
    await expect(
      page.getByText('No same-category assets within 10 metres'),
    ).toBeVisible({ timeout: 15_000 });

    const photoInput = page.locator('input[type="file"]');
    await photoInput.setInputFiles(photoFile());
    await expect(page.getByText('asset.png')).toBeVisible();

    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Asset saved successfully')).toBeVisible();
    await page.waitForURL('**/assets');

    const firstList = await client.listAssets({ search: firstAssetName });
    const created = firstList.items.find(
      (asset) => asset.name === firstAssetName,
    );
    expect(created).toBeTruthy();
    cleanup.asset(created!.id);
    expect(created!.photoUrl).toBeTruthy();

    // Second same-category asset within 10 m shows the non-blocking warning.
    const secondAssetName = uniqueName('E2E Asset Two');
    await page.goto('/assets/new');
    await page.getByLabel(/^Asset name/).fill(secondAssetName);
    await selectComboboxOption(page, 'Category', category.nameEn);
    await page.getByLabel(/^Latitude/).fill('24.71361');
    await page.getByLabel(/^Longitude/).fill('46.67531');
    await expect(
      page.getByText('Warning: nearby asset in the same category'),
    ).toBeVisible({ timeout: 15_000 });
    await expect(
      page.getByText(
        /1 asset\(s\) in the same category are within .* m\. You can still save\./,
      ),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Asset saved successfully')).toBeVisible();
    await page.waitForURL('**/assets');
    const secondList = await client.listAssets({ search: secondAssetName });
    const secondCreated = secondList.items.find(
      (asset) => asset.name === secondAssetName,
    );
    expect(secondCreated).toBeTruthy();
    cleanup.asset(secondCreated!.id);

    // Edit: replace the photo and change the status.
    await page.goto(`/assets/${created!.id}/edit`);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Edit asset' }),
    ).toBeVisible();
    await expect(page.getByText('Saved photo')).toBeVisible();
    await selectComboboxOption(page, 'Status', 'Needs maintenance');
    await page.locator('input[type="file"]').setInputFiles(photoFile());
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Asset saved successfully')).toBeVisible();
    await page.waitForURL('**/assets');

    const replaced = await client.getAsset(created!.id);
    expect(replaced.status).toBe('needs_maintenance');
    expect(replaced.photoUrl).toBeTruthy();
    expect(replaced.updatedAt).not.toBe(created!.updatedAt);

    // Edit: remove the stored photo.
    await page.goto(`/assets/${created!.id}/edit`);
    await expect(page.getByText('Saved photo')).toBeVisible();
    await page.getByRole('button', { name: 'Remove photo' }).click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Asset saved successfully')).toBeVisible();
    await page.waitForURL('**/assets');
    const removed = await client.getAsset(created!.id);
    expect(removed.photoUrl).toBeNull();

    // Soft delete: cancel first, then confirm.
    await page.goto(`/assets?search=${encodeURIComponent(firstAssetName)}`);
    const row = page.locator('tbody tr').filter({ hasText: firstAssetName });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Delete' }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole('heading', { name: 'Delete asset?' }),
    ).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toHaveCount(0);

    await row.getByRole('button', { name: 'Delete' }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Delete asset' })
      .click();
    await expect(
      page.getByText('Asset deleted (retained, no restore)'),
    ).toBeVisible();
    await expect(page.getByText('No matching assets')).toBeVisible();

    await expect(client.getAsset(created!.id)).rejects.toMatchObject({
      status: 404,
    });
  } finally {
    await cleanup.run(page);
  }
});
