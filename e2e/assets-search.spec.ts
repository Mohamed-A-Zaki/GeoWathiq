import { expect, test, type Page } from '@playwright/test';
import {
  api,
  createCleanup,
  signInAsAdmin,
  selectComboboxOption,
  uniqueName,
  useEnglish,
} from './support';

async function rowNames(page: Page): Promise<string[]> {
  return page.locator('tbody tr').evaluateAll((rows) =>
    rows.map((row) => row.querySelectorAll('td')[1]?.textContent?.trim() ?? ''),
  );
}

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
});

test('list search relevance ordering, column-sort override, clearing, filters, and pagination', async ({
  page,
}) => {
  const cleanup = createCleanup();

  try {
    await signInAsAdmin(page);
    const client = api(page);

    const category = await client.createCategory({
      nameAr: `\u0641\u0626\u0629 \u0628\u062d\u062b ${Date.now()}`,
      nameEn: uniqueName('E2E Search Category'),
      description: 'Temporary category for search/filter checks',
    });
    cleanup.category(category.id);

    const token = `zt${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
    const exactName = token;
    const prefixName = `${token} pole`;
    const partialName = `Old ${token} pole`;

    const exact = await client.createAsset({
      name: exactName,
      categoryId: category.id,
      status: 'good',
      location: { latitude: 24.72, longitude: 46.68 },
    });
    cleanup.asset(exact.id);
    const prefix = await client.createAsset({
      name: prefixName,
      categoryId: category.id,
      status: 'good',
      location: { latitude: 24.73, longitude: 46.69 },
    });
    cleanup.asset(prefix.id);
    const partial = await client.createAsset({
      name: partialName,
      categoryId: category.id,
      status: 'needs_maintenance',
      location: { latitude: 24.74, longitude: 46.7 },
    });
    cleanup.asset(partial.id);

    // Default list is newest-first (no sort/order query).
    await page.goto('/assets');
    await expect(page.getByRole('heading', { name: 'Asset registry' })).toBeVisible();
    await expect(page.locator('tbody tr').first()).toContainText(partialName);
    expect(new URL(page.url()).searchParams.get('sort')).toBeNull();

    // Searching sends sort=relevance without order.
    const relevanceRequest = page.waitForRequest(
      (request) =>
        request.url().includes('/api/v1/assets?') &&
        request.url().includes(`search=${token}`) &&
        request.url().includes('sort=relevance'),
    );
    await page
      .getByRole('searchbox', { name: 'Search by asset name or number...' })
      .fill(token);
    await relevanceRequest;
    await expect(page).toHaveURL(new RegExp(`search=${token}`));
    await expect.poll(async () => (await rowNames(page)).slice(0, 3)).toEqual([
      exactName,
      prefixName,
      partialName,
    ]);
    const relevanceUrl = new URL(page.url());
    expect(relevanceUrl.searchParams.get('search')).toBe(token);
    expect(relevanceUrl.searchParams.get('sort')).toBeNull();
    expect(relevanceUrl.searchParams.get('order')).toBeNull();

    // Exact asset-number search returns the matching asset first.
    await page
      .getByRole('searchbox', { name: 'Search by asset name or number...' })
      .fill(exact.assetNumber);
    await expect.poll(async () => (await rowNames(page))[0]).toBe(exactName);

    // Column sort overrides relevance while searching.
    await page
      .getByRole('searchbox', { name: 'Search by asset name or number...' })
      .fill(token);
    await expect.poll(async () => (await rowNames(page))[0]).toBe(exactName);
    const nameSortRequest = page.waitForRequest(
      (request) =>
        request.url().includes('/api/v1/assets?') &&
        request.url().includes('sort=name'),
    );
    await page.getByRole('button', { name: 'Sort by Asset name' }).click();
    await nameSortRequest;
    await expect(page).toHaveURL(/sort=name/);
    await expect(page).toHaveURL(/order=asc/);

    const apiAsc = await client.listAssets({
      search: token,
      sort: 'name',
      order: 'asc',
    });
    await expect
      .poll(async () => (await rowNames(page)).slice(0, apiAsc.items.length))
      .toEqual(apiAsc.items.map((item) => item.name));

    await page.getByRole('button', { name: 'Sort by Asset name' }).click();
    await expect(page).toHaveURL(/order=desc/);
    const apiDesc = await client.listAssets({
      search: token,
      sort: 'name',
      order: 'desc',
    });
    await expect
      .poll(async () => (await rowNames(page)).slice(0, apiDesc.items.length))
      .toEqual(apiDesc.items.map((item) => item.name));

    // Clearing the search keeps an explicitly chosen column sort.
    await page
      .getByRole('searchbox', { name: 'Search by asset name or number...' })
      .fill('');
    await expect(page).not.toHaveURL(/search=/);
    await expect(page).toHaveURL(/sort=name/);

    // Clear filters drops the column sort and returns to newest-first.
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page).not.toHaveURL(/sort=/);
    await expect.poll(async () => (await rowNames(page))[0]).toBe(partialName);

    // Search + category + status + valid date range combine with AND.
    await page
      .getByRole('searchbox', { name: 'Search by asset name or number...' })
      .fill(token);
    await selectComboboxOption(page, 'Category', category.nameEn);
    await selectComboboxOption(page, 'Status', 'Needs maintenance');
    await page.getByLabel('Registration from').fill('2026-01-01');
    await page.getByLabel('Registration to').fill('2026-12-31');
    await expect(page).toHaveURL(/categoryId=/);
    await expect(page).toHaveURL(/status=needs_maintenance/);
    await expect.poll(async () => await rowNames(page)).toEqual([partialName]);

    // Invalid date range shows the localized client error and blocks requests.
    await page.getByLabel('Registration from').fill('2026-12-31');
    await page.getByLabel('Registration to').fill('2026-01-01');
    await expect(
      page.getByText('Registration from must be on or before registration to.'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(
      page.getByText('Registration from must be on or before registration to.'),
    ).toHaveCount(0);

    // Arabic normalization: searching with ه matches stored ة.
    const arabicName = `\u062d\u062f\u064a\u0642\u0629 \u0627\u062e\u062a\u0628\u0627\u0631 ${token}`;
    const arabic = await client.createAsset({
      name: arabicName,
      categoryId: category.id,
      status: 'good',
      location: { latitude: 24.75, longitude: 46.71 },
    });
    cleanup.asset(arabic.id);
    await page
      .getByRole('searchbox', { name: 'Search by asset name or number...' })
      .fill(`\u062d\u062f\u064a\u0642\u0647 \u0627\u062e\u062a\u0628\u0627\u0631 ${token}`);
    await expect.poll(async () => await rowNames(page)).toEqual([arabicName]);

    // Pagination: reset filters, move to page 2, and verify range/rows change.
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByText(/Showing 1.10 of 10,0\d\d/)).toBeVisible();
    const firstPageNames = await rowNames(page);
    await page.getByRole('navigation', { name: 'Asset list pages' }).getByRole('button', { name: 'Next' }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect.poll(async () => await rowNames(page)).not.toEqual(firstPageNames);
    await expect(page.getByText(/Showing 11.20 of 10,0\d\d/)).toBeVisible();
    await page.getByRole('navigation', { name: 'Asset list pages' }).getByRole('button', { name: 'Go to page 1', exact: true }).click();
    await expect.poll(async () => await rowNames(page)).toEqual(firstPageNames);
  } finally {
    await cleanup.run(page);
  }
});
