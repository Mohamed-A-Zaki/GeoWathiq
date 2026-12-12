import { expect, test } from '@playwright/test';
import {
  adminEmail,
  api,
  createCleanup,
  photoFile,
  signIn,
  signInAsAdmin,
  signOut,
  uniqueEmail,
  uniqueName,
  useEnglish,
} from './support';

test.describe('user management', () => {
  test.beforeEach(async ({ page }) => {
    await useEnglish(page);
  });

  test('the last System Admin cannot be deleted', async ({ page }) => {
    const cleanup = createCleanup();

    try {
      await signInAsAdmin(page);

      const users = await api(page).listUsers();
      const admins = users.filter((user) => user.role === 'system_admin');
      test.skip(
        admins.length !== 1,
        'The local database has more than one System Admin; skipping to avoid deleting a real account.',
      );

      await page.goto('/users');
      const row = page.getByRole('row').filter({ hasText: adminEmail() });
      await expect(row).toHaveCount(1);

      await row.getByRole('button', { name: 'Actions' }).click();
      await page.getByRole('menuitem', { name: 'Delete' }).click();

      const dialog = page.getByRole('alertdialog');
      await dialog.getByRole('button', { name: 'Delete' }).click();

      await expect(
        dialog.getByText('At least one active System Admin is required.'),
      ).toBeVisible();
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(row).toHaveCount(1);
    } finally {
      await cleanup.run(page);
    }
  });

  test('admin manages accounts and protected deletions', async ({ page }) => {
    test.setTimeout(120_000);
    const cleanup = createCleanup();
    const viewerName = uniqueName('Temporary viewer');
    const updatedViewerName = uniqueName('Updated viewer');
    const viewerEmail = uniqueEmail('viewer');
    const viewerPassword = 'viewer-initial-password';
    const resetPassword = 'viewer-reset-password';
    const assetAdminEmail = uniqueEmail('asset-admin');
    const assetAdminPassword = 'asset-admin-initial-password';
    const categoryName = uniqueName('Protected category');
    const assetName = uniqueName('Protected asset');
    let viewerId: string | undefined;
    let assetAdminId: string | undefined;
    let categoryId: string | undefined;
    let assetId: string | undefined;

    try {
      await signInAsAdmin(page);
      await page.goto('/users');
      await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();

      await page.getByRole('button', { name: 'Add user' }).click();
      const createDialog = page.getByRole('dialog');
      await createDialog.getByLabel(/^Full name/).fill(viewerName);
      await createDialog.getByLabel(/^Email/).fill(viewerEmail);
      await createDialog.getByRole('combobox').click();
      await page.getByRole('option', { name: 'Viewer' }).click();
      await createDialog.getByLabel(/^Password/).fill(viewerPassword);
      await createDialog.getByRole('button', { name: 'Create user' }).click();
      await expect(createDialog).toHaveCount(0);

      const row = page.getByRole('row').filter({ hasText: viewerEmail });
      await expect(row).toHaveCount(1);

      const created = (await api(page).listUsers()).find(
        (user) => user.email === viewerEmail,
      );

      if (!created) {
        throw new Error(`Created user ${viewerEmail} was not found`);
      }

      viewerId = cleanup.user(created.id);

      await row.getByRole('button', { name: 'Actions' }).click();
      await page.getByRole('menuitem', { name: 'Edit' }).click();
      const editDialog = page.getByRole('dialog');
      await editDialog.getByLabel(/^Full name/).fill(updatedViewerName);
      await editDialog.getByRole('button', { name: 'Save changes' }).click();
      await expect(editDialog).toHaveCount(0);
      await expect(
        page.getByText(updatedViewerName, { exact: true }),
      ).toBeVisible();

      await row.getByRole('button', { name: 'Actions' }).click();
      await page.getByRole('menuitem', { name: 'Reset password' }).click();
      const resetDialog = page.getByRole('dialog');
      await resetDialog.getByLabel(/^Password/).fill(resetPassword);
      await resetDialog
        .getByRole('button', { name: 'Reset password' })
        .click();
      await expect(resetDialog).toHaveCount(0);

      await signOut(page);
      expect(await signIn(page, viewerEmail, resetPassword)).toBe('signed-in');
      await expect(
        page.getByRole('navigation', { name: 'Main navigation' }),
      ).toBeVisible();

      await signOut(page);
      await signInAsAdmin(page);
      await page.goto('/users');
      await expect(row).toHaveCount(1);

      await row.getByRole('button', { name: 'Actions' }).click();
      await page.getByRole('menuitem', { name: 'Delete' }).click();
      const deleteDialog = page.getByRole('alertdialog');
      await deleteDialog.getByRole('button', { name: 'Delete' }).click();
      await expect(deleteDialog).toHaveCount(0);
      await expect(row).toHaveCount(0);

      await signOut(page);
      expect(await signIn(page, viewerEmail, resetPassword)).toBe('failed');
      await signInAsAdmin(page);

      const assetAdmin = await api(page).createUser({
        name: uniqueName('Asset admin'),
        email: assetAdminEmail,
        password: assetAdminPassword,
        role: 'system_admin',
      });
      assetAdminId = cleanup.user(assetAdmin.id);

      const category = await api(page).createCategory({ name: categoryName });
      categoryId = cleanup.category(category.id);

      await signOut(page);
      expect(await signIn(page, assetAdminEmail, assetAdminPassword)).toBe(
        'signed-in',
      );

      const asset = await api(page).createAsset({
        name: assetName,
        categoryId: category.id,
        location: { lat: 24.7136, lng: 46.6753 },
        photo: photoFile(),
      });
      assetId = cleanup.asset(asset.id);

      await signOut(page);
      await signInAsAdmin(page);
      await page.goto('/users');

      const assetAdminRow = page
        .getByRole('row')
        .filter({ hasText: assetAdminEmail });
      await expect(assetAdminRow).toHaveCount(1);

      await assetAdminRow.getByRole('button', { name: 'Actions' }).click();
      await page.getByRole('menuitem', { name: 'Delete' }).click();
      const protectedDialog = page.getByRole('alertdialog');
      await protectedDialog.getByRole('button', { name: 'Delete' }).click();

      await expect(
        protectedDialog.getByText(
          'This user created assets and cannot be deleted.',
        ),
      ).toBeVisible();
      await protectedDialog
        .getByRole('button', { name: 'Cancel' })
        .click();
      await expect(assetAdminRow).toHaveCount(1);
    } finally {
      await cleanup.run(page);
    }

    expect(viewerId && assetAdminId && categoryId && assetId).toBeTruthy();

    const adminApi = api(page);
    const [assets, categories, users] = await Promise.all([
      adminApi.getAssets(assetName),
      adminApi.getCategories(),
      adminApi.listUsers(),
    ]);
    expect(assets.some((asset) => asset.id === assetId)).toBeFalsy();
    expect(categories.some((category) => category.id === categoryId)).toBeFalsy();
    expect(users.some((user) => user.id === viewerId)).toBeFalsy();
    expect(users.some((user) => user.id === assetAdminId)).toBeFalsy();
  });
});
