import { expect, test } from '@playwright/test';
import {
  api,
  createCleanup,
  photoFile,
  signInAsAdmin,
  uniqueName,
  useEnglish,
} from './support';

test.describe('asset search and nearby warning', () => {
  test.beforeEach(async ({ page }) => {
    await useEnglish(page);
  });

  test('filters combine in the URL and nearby assets warn without blocking', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const cleanup = createCleanup();
    const firstCategoryName = uniqueName('Search category');
    const secondCategoryName = uniqueName('Other category');
    const goodName = uniqueName('Good asset');
    const maintenanceName = uniqueName('Maintenance asset');
    const outName = uniqueName('Out asset');
    const otherName = uniqueName('Other asset');
    let firstCategoryId: string | undefined;
    let secondCategoryId: string | undefined;
    let goodId: string | undefined;
    let maintenanceId: string | undefined;
    let outId: string | undefined;
    let otherId: string | undefined;

    try {
      await signInAsAdmin(page);
      const adminApi = api(page);

      const firstCategory = await adminApi.createCategory({
        name: firstCategoryName,
      });
      firstCategoryId = cleanup.category(firstCategory.id);

      const secondCategory = await adminApi.createCategory({
        name: secondCategoryName,
      });
      secondCategoryId = cleanup.category(secondCategory.id);

      const good = await adminApi.createAsset({
        name: goodName,
        categoryId: firstCategory.id,
        status: 'good',
        location: { lat: 24.7136, lng: 46.6753 },
        photo: photoFile(),
      });
      goodId = cleanup.asset(good.id);

      const maintenance = await adminApi.createAsset({
        name: maintenanceName,
        categoryId: firstCategory.id,
        status: 'needs_maintenance',
        location: { lat: 24.7136, lng: 46.67548 },
        photo: photoFile(),
      });
      maintenanceId = cleanup.asset(maintenance.id);

      const out = await adminApi.createAsset({
        name: outName,
        categoryId: firstCategory.id,
        status: 'out_of_service',
        location: { lat: 24.8, lng: 46.7 },
        photo: photoFile(),
      });
      outId = cleanup.asset(out.id);

      const other = await adminApi.createAsset({
        name: otherName,
        categoryId: secondCategory.id,
        status: 'good',
        location: { lat: 24.9, lng: 46.8 },
        photo: photoFile(),
      });
      otherId = cleanup.asset(other.id);

      await page.goto('/assets');
      await expect(page.getByRole('heading', { name: 'Assets' })).toBeVisible();

      const searchInput = page.getByLabel('Search assets');
      await searchInput.fill(goodName);
      await expect(page).toHaveURL(
        (url) => url.searchParams.get('search') === goodName,
      );
      await expect(page.locator('tbody tr')).toHaveCount(1);
      await expect(
        page.getByRole('row').filter({ hasText: goodName }),
      ).toHaveCount(1);

      await searchInput.fill('');
      await expect(page).toHaveURL(
        (url) => !url.searchParams.has('search'),
      );
      for (const name of [goodName, maintenanceName, outName, otherName]) {
        await expect(
          page.getByRole('row').filter({ hasText: name }),
        ).toHaveCount(1);
      }

      await page.getByRole('combobox', { name: 'Category' }).click();
      await page.getByRole('option', { name: firstCategoryName }).click();
      await expect(page).toHaveURL(
        (url) => url.searchParams.get('categoryId') === firstCategory.id,
      );
      await expect(page.locator('tbody tr')).toHaveCount(3);
      for (const name of [goodName, maintenanceName, outName]) {
        await expect(
          page.getByRole('row').filter({ hasText: name }),
        ).toHaveCount(1);
      }
      await expect(
        page.getByRole('row').filter({ hasText: otherName }),
      ).toHaveCount(0);

      await page.getByRole('combobox', { name: 'Status' }).click();
      await page.getByRole('option', { name: 'Out of service' }).click();
      await expect(page).toHaveURL(
        (url) => url.searchParams.get('status') === 'out_of_service',
      );
      await expect(page.locator('tbody tr')).toHaveCount(1);
      await expect(
        page.getByRole('row').filter({ hasText: outName }),
      ).toHaveCount(1);

      await page.getByRole('combobox', { name: 'Status' }).click();
      await page.getByRole('option', { name: 'Good' }).click();
      await expect(page).toHaveURL(
        (url) => url.searchParams.get('status') === 'good',
      );
      await expect(page.locator('tbody tr')).toHaveCount(1);
      await expect(
        page.getByRole('row').filter({ hasText: goodName }),
      ).toHaveCount(1);

      await page.getByRole('button', { name: 'Clear all' }).click();
      await expect(page).toHaveURL(
        (url) =>
          !url.searchParams.has('search') &&
          !url.searchParams.has('categoryId') &&
          !url.searchParams.has('status'),
      );
      for (const name of [goodName, maintenanceName, outName, otherName]) {
        await expect(
          page.getByRole('row').filter({ hasText: name }),
        ).toHaveCount(1);
      }

      await page.goto('/assets/new');
      await expect(
        page.getByRole('heading', { name: 'Add asset' }),
      ).toBeVisible();

      const latitude = page.getByLabel(/^Latitude/);
      const longitude = page.getByLabel(/^Longitude/);
      await latitude.fill('24.7136');
      await longitude.fill('46.6753');

      const nearby = page
        .getByRole('alert')
        .filter({ hasText: 'Nearby assets' });
      await expect(nearby).toBeVisible();
      await expect(nearby.getByText(goodName)).toBeVisible();
      await expect(nearby.getByText(maintenanceName)).toBeVisible();
      await expect(nearby.getByText(outName)).toHaveCount(0);
      await expect(
        nearby.getByText(/\d+(\.\d+)? m/).first(),
      ).toBeVisible();

      await latitude.fill('0');
      await longitude.fill('0');
      await expect(nearby).toHaveCount(0);
    } finally {
      await cleanup.run(page);
    }

    expect(
      firstCategoryId &&
        secondCategoryId &&
        goodId &&
        maintenanceId &&
        outId &&
        otherId,
    ).toBeTruthy();

    const adminApi = api(page);
    const [categories, assets] = await Promise.all([
      adminApi.getCategories(),
      adminApi.getAssets(),
    ]);
    expect(
      categories.some(
        (category) =>
          category.id === firstCategoryId ||
          category.id === secondCategoryId,
      ),
    ).toBeFalsy();
    expect(
      assets.some(
        (asset) =>
          asset.id === goodId ||
          asset.id === maintenanceId ||
          asset.id === outId ||
          asset.id === otherId,
      ),
    ).toBeFalsy();
  });
});
