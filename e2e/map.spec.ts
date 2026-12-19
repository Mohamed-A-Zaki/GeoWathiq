import { expect, test } from '@playwright/test';
import {
  api,
  createCleanup,
  signInAsAdmin,
  selectComboboxOption,
  uniqueName,
  useEnglish,
} from './support';

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
});

test('map markers, details panel, filters, legend, and deep link', async ({
  page,
}) => {
  const cleanup = createCleanup();

  try {
    await signInAsAdmin(page);
    const client = api(page);

    const category = await client.createCategory({
      nameAr: `\u0641\u0626\u0629 \u062e\u0631\u064a\u0637\u0629 ${Date.now()}`,
      nameEn: uniqueName('E2E Map Category'),
      description: 'Temporary category for map checks',
    });
    cleanup.category(category.id);

    const assetName = uniqueName('E2E Map Asset');
    const asset = await client.createAsset({
      name: assetName,
      categoryId: category.id,
      status: 'needs_maintenance',
      location: { latitude: 24.7136, longitude: 46.6753 },
      notes: 'Map notes for the details panel',
    });
    cleanup.asset(asset.id);

    // Filter to the single temporary asset so the marker is unambiguous.
    await page.goto(`/map?search=${encodeURIComponent(assetName)}`);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Asset map' }),
    ).toBeVisible();
    await expect(page.getByRole('region', { name: 'Status legend' })).toBeVisible();
    await expect(
      page.getByRole('application', { name: 'Asset map' }),
    ).toBeVisible();
    await expect(page.getByText('1 assets on the map')).toBeVisible();

    const marker = page.locator(
      `[data-marker-label*="${assetName}"]`,
    ).first();
    await expect(marker).toBeVisible({ timeout: 15_000 });
    await expect(marker).toHaveAttribute(
      'data-marker-label',
      `${asset.assetNumber} \u2014 ${assetName} \u2014 Needs maintenance`,
    );
    await marker.click();

    await expect(page).toHaveURL(new RegExp(`asset=${asset.id}`));
    const details = page.getByRole('complementary', { name: 'Asset details' });
    await expect(details).toBeVisible();
    await expect(details.getByText(assetName)).toBeVisible();
    await expect(details.getByText(asset.assetNumber)).toBeVisible();
    await expect(details.getByText('Needs maintenance')).toBeVisible();
    await expect(details.getByText(category.nameEn)).toBeVisible();
    await expect(
      details.getByText('Map notes for the details panel'),
    ).toBeVisible();
    await expect(details.getByText('No photo')).toBeVisible();
    await expect(
      details.getByText(
        'Read-only mode: adding, editing, and deleting assets is disabled.',
      ),
    ).toBeVisible();

    // Closing the panel clears the asset query parameter.
    await details.getByRole('button', { name: 'Close' }).click();
    await expect(page).not.toHaveURL(/asset=/);
    await expect(
      details.getByText('Select an asset on the map'),
    ).toBeVisible();

    // Deep link opens the details panel directly.
    await page.goto(`/map?search=${encodeURIComponent(assetName)}&asset=${asset.id}`);
    await expect(details.getByText(assetName)).toBeVisible();

    // Filters are shared with the list: status and category narrow the feed.
    await page.goto('/map');
    const outOfServiceTotal = (
      await client.listAssets({ status: 'out_of_service' })
    ).meta.total;
    await selectComboboxOption(page, 'Status', 'Out of service');
    await expect(page).toHaveURL(/status=out_of_service/);
    await expect(
      page.getByText(`${outOfServiceTotal} assets on the map`),
    ).toBeVisible();

    await selectComboboxOption(page, 'Category', category.nameEn);
    await expect(page).toHaveURL(/categoryId=/);
    await expect(
      page.getByText('No matching assets on the map'),
    ).toBeVisible();

    const allAssetsTotal = (await client.listAssets()).meta.total;
    await page.getByRole('button', { name: 'Clear filters' }).first().click();
    await expect(page).not.toHaveURL(/status=/);
    await expect(
      page.getByText(`${allAssetsTotal} assets on the map`),
    ).toBeVisible();
  } finally {
    await cleanup.run(page);
  }
});
