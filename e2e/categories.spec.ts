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

test('category create, duplicate errors, edit, in-use delete block, and delete', async ({
  page,
}) => {
  const cleanup = createCleanup();

  try {
    await signInAsAdmin(page);
    const client = api(page);
    const suffix = Date.now();
    const arabicName = `\u0641\u0626\u0629 \u062a\u062c\u0631\u064a\u0628\u064a\u0629 ${suffix}`;
    const englishName = uniqueName('E2E Category');

    await page.goto('/categories');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Categories' }),
    ).toBeVisible();

    // Create.
    await page.getByRole('button', { name: 'Add category' }).click();
    const createDialog = page.getByRole('dialog');
    await expect(
      createDialog.getByRole('heading', { name: 'Add category' }),
    ).toBeVisible();
    await createDialog.getByLabel(/^Arabic name/).fill(arabicName);
    await createDialog.getByLabel(/^English name/).fill(englishName);
    await createDialog.getByLabel(/^Description/).fill('Temporary category');
    await createDialog.getByRole('button', { name: 'Create category' }).click();
    await expect(page.getByText('Category created.')).toBeVisible();
    const row = page.locator('tbody tr').filter({ hasText: englishName });
    await expect(row).toBeVisible();

    const created = (await client.getCategories()).find(
      (category) => category.nameEn === englishName,
    );
    expect(created).toBeTruthy();
    cleanup.category(created!.id);

    // Duplicate Arabic name, then duplicate English name.
    await page.getByRole('button', { name: 'Add category' }).click();
    const duplicateDialog = page.getByRole('dialog');
    await duplicateDialog.getByLabel(/^Arabic name/).fill(arabicName);
    await duplicateDialog
      .getByLabel(/^English name/)
      .fill(uniqueName('E2E Other'));
    await duplicateDialog
      .getByRole('button', { name: 'Create category' })
      .click();
    await expect(
      duplicateDialog.getByText('A category with this Arabic name already exists.'),
    ).toBeVisible();

    await duplicateDialog
      .getByLabel(/^Arabic name/)
      .fill(`\u0641\u0626\u0629 \u0623\u062e\u0631\u0649 ${suffix}`);
    await duplicateDialog.getByLabel(/^English name/).fill(englishName);
    await duplicateDialog
      .getByRole('button', { name: 'Create category' })
      .click();
    await expect(
      duplicateDialog.getByText(
        /A category with this English name already exists\./,
      ),
    ).toBeVisible();
    await duplicateDialog.getByRole('button', { name: 'Cancel' }).click();

    // Edit the English name.
    const updatedEnglishName = `${englishName} Updated`;
    await row.getByRole('button', { name: 'Edit', exact: true }).click();
    const editDialog = page.getByRole('dialog');
    await expect(
      editDialog.getByRole('heading', { name: 'Edit category' }),
    ).toBeVisible();
    await editDialog.getByLabel(/^English name/).fill(updatedEnglishName);
    await editDialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Category updated.')).toBeVisible();
    const updatedRow = page
      .locator('tbody tr')
      .filter({ hasText: updatedEnglishName });
    await expect(updatedRow).toBeVisible();

    // In-use category cannot be deleted.
    const asset = await client.createAsset({
      name: uniqueName('E2E Category Asset'),
      categoryId: created!.id,
      status: 'good',
      location: { latitude: 24.7136, longitude: 46.6753 },
    });
    cleanup.asset(asset.id);

    await updatedRow.getByRole('button', { name: 'Delete', exact: true }).click();
    const deleteDialog = page.getByRole('alertdialog');
    await expect(
      deleteDialog.getByRole('heading', { name: 'Delete category?' }),
    ).toBeVisible();
    await deleteDialog.getByRole('button', { name: 'Delete' }).click();
    await expect(
      deleteDialog.getByText(
        'This category is still used by assets, including soft-deleted assets, and cannot be deleted.',
      ),
    ).toBeVisible();
    await deleteDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(updatedRow).toBeVisible();

    // Unused category can be deleted after confirmation.
    const unused = await client.createCategory({
      nameAr: `\u0641\u0626\u0629 \u062d\u0630\u0641 ${suffix}`,
      nameEn: uniqueName('E2E Delete Category'),
      description: 'Unused temporary category',
    });
    cleanup.category(unused.id);
    await page.reload();
    const unusedRow = page.locator('tbody tr').filter({ hasText: unused.nameEn });
    await expect(unusedRow).toBeVisible();
    await unusedRow.getByRole('button', { name: 'Delete', exact: true }).click();
    const unusedDialog = page.getByRole('alertdialog');
    await unusedDialog.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByText('Category deleted.')).toBeVisible();
    await expect(unusedRow).toHaveCount(0);

    expect(
      (await client.getCategories()).some(
        (category) => category.id === unused.id,
      ),
    ).toBe(false);
  } finally {
    await cleanup.run(page);
  }
});
