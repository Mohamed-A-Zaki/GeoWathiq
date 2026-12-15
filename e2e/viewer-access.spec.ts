import { expect, test, type APIResponse } from '@playwright/test';
import {
  API_URL,
  APP_ORIGIN,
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

async function expectForbidden(response: Promise<APIResponse>): Promise<void> {
  expect((await response).status()).toBe(403);
}

test.describe('Viewer access', () => {
  test.beforeEach(async ({ page }) => {
    await useEnglish(page);
  });

  test('read-only navigation, denied routes, and denied writes', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const cleanup = createCleanup();
    const viewerEmail = uniqueEmail('viewer');
    const viewerPassword = 'viewer-initial-password';
    const categoryName = uniqueName('Viewer category');
    const assetName = uniqueName('Viewer asset');
    let categoryId: string | undefined;
    let assetId: string | undefined;
    let viewerId: string | undefined;

    try {
      await signInAsAdmin(page);
      const adminApi = api(page);

      const category = await adminApi.createCategory({ name: categoryName });
      categoryId = cleanup.category(category.id);

      const asset = await adminApi.createAsset({
        name: assetName,
        categoryId: category.id,
        location: { lat: 24.7136, lng: 46.6753 },
        photo: photoFile(),
      });
      assetId = cleanup.asset(asset.id);

      const viewer = await adminApi.createUser({
        name: uniqueName('Viewer account'),
        email: viewerEmail,
        password: viewerPassword,
        role: 'viewer',
      });
      viewerId = cleanup.user(viewer.id);

      await signOut(page);
      const outcome = await signIn(page, viewerEmail, viewerPassword);
      expect(outcome).toBe('signed-in');
      await expect(page).toHaveURL(/\/assets$/);

      const navigation = page.getByRole('navigation', {
        name: 'Main navigation',
      });
      await expect(navigation.getByRole('link', { name: 'Assets' })).toBeVisible();
      await expect(navigation.getByRole('link', { name: 'Map' })).toBeVisible();
      await expect(navigation.getByRole('link', { name: 'Home' })).toHaveCount(0);
      await expect(navigation.getByRole('link', { name: 'Users' })).toHaveCount(0);
      await expect(
        navigation.getByRole('link', { name: 'Categories' }),
      ).toHaveCount(0);
      await expect(
        navigation.getByRole('link', { name: 'Dashboard' }),
      ).toHaveCount(0);

      await expect(page.getByText(assetName, { exact: true })).toBeVisible();
      await expect(
        page.getByRole('link', { name: 'Add asset' }),
      ).toHaveCount(0);
      await expect(
        page.getByRole('button', { name: 'Actions' }),
      ).toHaveCount(0);
      await expect(
        page.getByRole('menuitem', { name: 'Edit' }),
      ).toHaveCount(0);
      await expect(
        page.getByRole('menuitem', { name: 'Delete' }),
      ).toHaveCount(0);

      await page.goto('/');
      await expect(page).toHaveURL(/\/assets$/);
      await expect(page.getByText(assetName, { exact: true })).toBeVisible();

      for (const path of [
        '/users',
        '/categories',
        '/dashboard',
        '/assets/new',
        `/assets/${asset.id}/edit`,
      ]) {
        await page.goto(path);
        await expect(page).toHaveURL(/\/403$/);
        await expect(
          page.getByRole('heading', { name: 'Not authorized' }),
        ).toBeVisible();
      }

      const headers = { Origin: APP_ORIGIN };

      await expectForbidden(
        page.request.post(`${API_URL}/asset-categories`, {
          headers,
          data: { name: uniqueName('Denied category') },
        }),
      );
      await expectForbidden(
        page.request.post(`${API_URL}/assets`, {
          headers,
          multipart: {
            name: uniqueName('Denied asset'),
            categoryId: category.id,
            status: 'good',
            location: JSON.stringify({ lat: 24.7136, lng: 46.6753 }),
            photo: photoFile(),
          },
        }),
      );
      await expectForbidden(
        page.request.patch(`${API_URL}/assets/${asset.id}`, {
          headers,
          multipart: { name: uniqueName('Denied update') },
        }),
      );
      await expectForbidden(
        page.request.delete(`${API_URL}/assets/${asset.id}`, { headers }),
      );
      await expectForbidden(
        page.request.post(`${API_URL}/users`, {
          headers,
          data: {
            name: uniqueName('Denied account'),
            email: uniqueEmail('denied-viewer'),
            password: 'denied-initial-password',
            role: 'viewer',
          },
        }),
      );
      await expectForbidden(
        page.request.get(`${API_URL}/dashboard/summary`, { headers }),
      );
    } finally {
      await cleanup.run(page);
    }

    expect(categoryId && assetId && viewerId).toBeTruthy();
    const adminApi = api(page);
    const [categories, assets, users] = await Promise.all([
      adminApi.getCategories(),
      adminApi.getAssets(assetName),
      adminApi.listUsers(),
    ]);
    expect(categories.some((category) => category.id === categoryId)).toBeFalsy();
    expect(assets.some((asset) => asset.id === assetId)).toBeFalsy();
    expect(users.some((user) => user.id === viewerId)).toBeFalsy();
  });
});
