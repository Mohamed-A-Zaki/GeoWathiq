import { expect, test } from '@playwright/test';
import {
  api,
  createCleanup,
  photoFile,
  signInAsAdmin,
  uniqueName,
  useEnglish,
} from './support';

test.describe('asset categories', () => {
  test.beforeEach(async ({ page }) => {
    await useEnglish(page);
  });

  test('create, edit, uniqueness, and in-use deletion', async ({ page }) => {
    test.setTimeout(90_000);
    const cleanup = createCleanup();
    const categoryName = uniqueName('Temporary category');
    const description = uniqueName('Category description');
    const updatedName = uniqueName('Updated category');
    const updatedDescription = uniqueName('Updated description');
    const assetName = uniqueName('Category asset');
    let categoryId: string | undefined;
    let assetId: string | undefined;

    try {
      await signInAsAdmin(page);
      await page.goto('/categories');
      await expect(
        page.getByRole('heading', { name: 'Categories' }),
      ).toBeVisible();

      await page.getByRole('button', { name: 'Add category' }).click();
      const createDialog = page.getByRole('dialog');
      await createDialog.getByLabel(/^Name/).fill(categoryName);
      await createDialog.getByLabel(/^Description/).fill(description);
      await createDialog
        .getByRole('button', { name: 'Create category' })
        .click();
      await expect(createDialog).toHaveCount(0);

      const createdRow = page
        .getByRole('row')
        .filter({ hasText: categoryName });
      await expect(createdRow).toHaveCount(1);
      await expect(createdRow.getByText(description)).toBeVisible();

      await page.getByRole('button', { name: 'Add category' }).click();
      const duplicateDialog = page.getByRole('dialog');
      await duplicateDialog.getByLabel(/^Name/).fill(categoryName);
      await duplicateDialog
        .getByRole('button', { name: 'Create category' })
        .click();
      await expect(
        duplicateDialog.getByText('A category with this name already exists.'),
      ).toBeVisible();
      await expect(duplicateDialog).toBeVisible();
      await duplicateDialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(duplicateDialog).toHaveCount(0);

      await createdRow.getByRole('button', { name: 'Actions' }).click();
      await page.getByRole('menuitem', { name: 'Edit' }).click();
      const editDialog = page.getByRole('dialog');
      await editDialog.getByLabel(/^Name/).fill(updatedName);
      await editDialog.getByLabel(/^Description/).fill(updatedDescription);
      await editDialog.getByRole('button', { name: 'Save changes' }).click();
      await expect(editDialog).toHaveCount(0);

      const updatedRow = page
        .getByRole('row')
        .filter({ hasText: updatedName });
      await expect(updatedRow).toHaveCount(1);
      await expect(updatedRow.getByText(updatedDescription)).toBeVisible();

      const category = (await api(page).getCategories()).find(
        (item) => item.name === updatedName,
      );

      if (!category) {
        throw new Error(`Created category ${updatedName} was not found`);
      }

      categoryId = cleanup.category(category.id);

      const asset = await api(page).createAsset({
        name: assetName,
        categoryId: category.id,
        location: { lat: 24.7136, lng: 46.6753 },
        photo: photoFile(),
      });
      assetId = cleanup.asset(asset.id);

      await updatedRow.getByRole('button', { name: 'Actions' }).click();
      await page.getByRole('menuitem', { name: 'Delete' }).click();
      const inUseDialog = page.getByRole('alertdialog');
      await inUseDialog.getByRole('button', { name: 'Delete' }).click();
      await expect(
        inUseDialog.getByText(
          'This category still has assets and cannot be deleted.',
        ),
      ).toBeVisible();
      await inUseDialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(updatedRow).toHaveCount(1);

      await api(page).deleteAsset(asset.id);

      await updatedRow.getByRole('button', { name: 'Actions' }).click();
      await page.getByRole('menuitem', { name: 'Delete' }).click();
      const deleteDialog = page.getByRole('alertdialog');
      await deleteDialog.getByRole('button', { name: 'Delete' }).click();
      await expect(deleteDialog).toHaveCount(0);
      await expect(updatedRow).toHaveCount(0);
    } finally {
      await cleanup.run(page);
    }

    expect(categoryId && assetId).toBeTruthy();

    const adminApi = api(page);
    const [categories, assets] = await Promise.all([
      adminApi.getCategories(),
      adminApi.getAssets(assetName),
    ]);
    expect(
      categories.some((category) => category.id === categoryId),
    ).toBeFalsy();
    expect(assets.some((asset) => asset.id === assetId)).toBeFalsy();
  });
});
