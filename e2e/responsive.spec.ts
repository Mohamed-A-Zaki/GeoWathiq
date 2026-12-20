import { expect, test, type Page } from '@playwright/test';
import {
  api,
  createCleanup,
  signInAsAdmin,
  uniqueName,
  useEnglish,
} from './support';

async function expectNoPageOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth - window.innerWidth,
    body: document.body.scrollWidth - window.innerWidth,
  }));
  expect(overflow.document).toBeLessThanOrEqual(1);
  expect(overflow.body).toBeLessThanOrEqual(1);
}

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
});

test('mobile 375px shell navigation, lists, form, dialogs, and map details', async ({
  page,
}) => {
  const cleanup = createCleanup();

  try {
    await page.goto('/login');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeVisible();
    await expectNoPageOverflow(page);

    await signInAsAdmin(page);
    await expect(page.getByTestId('kpi-total')).toBeVisible();
    await expectNoPageOverflow(page);

    // The sidebar collapses to a compact icon rail with labeled links.
    const navigation = page.getByRole('navigation', {
      name: 'Main navigation',
    });
    await expect(navigation).toBeVisible();
    const assetsLink = navigation.getByRole('link', { name: 'Assets' });
    await expect(assetsLink).toBeVisible();
    await expect(assetsLink).toHaveAttribute('title', 'Assets');
    await expect(navigation.getByText('Main navigation')).toBeHidden();
    await assetsLink.click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Asset registry' }),
    ).toBeVisible();
    await expect(page.locator('tbody tr').first()).toBeVisible();
    await expectNoPageOverflow(page);

    // Asset form stacks cleanly at 375px.
    await page.goto('/assets/new');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Add new asset' }),
    ).toBeVisible();
    await expect(page.getByLabel(/^Asset name/)).toBeVisible();
    await expectNoPageOverflow(page);

    // Categories create dialog fits the viewport.
    await page.goto('/categories');
    await page.getByRole('button', { name: 'Add category' }).click();
    const categoryDialog = page.getByRole('dialog');
    await expect(categoryDialog).toBeVisible();
    const dialogBox = await categoryDialog.boundingBox();
    expect(dialogBox?.width ?? 0).toBeLessThanOrEqual(375);
    await categoryDialog.getByRole('button', { name: 'Cancel' }).click();
    await expectNoPageOverflow(page);

    // Accounts edit dialog fits the viewport.
    await page.goto('/accounts');
    await page.locator('tbody tr').first().getByRole('button', { name: /^Edit / }).click();
    const accountDialog = page.getByRole('dialog');
    await expect(accountDialog).toBeVisible();
    const accountBox = await accountDialog.boundingBox();
    expect(accountBox?.width ?? 0).toBeLessThanOrEqual(375);
    await accountDialog.getByRole('button', { name: 'Cancel' }).click();

    // Map details stack below the map at 375px and remain reachable.
    const client = api(page);
    const category = await client.createCategory({
      nameAr: `\u0641\u0626\u0629 \u062c\u0648\u0627\u0644 ${Date.now()}`,
      nameEn: uniqueName('E2E Mobile Category'),
      description: 'Temporary category for responsive checks',
    });
    cleanup.category(category.id);
    const asset = await client.createAsset({
      name: uniqueName('E2E Mobile Asset'),
      categoryId: category.id,
      status: 'good',
      location: { latitude: 24.7136, longitude: 46.6753 },
    });
    cleanup.asset(asset.id);

    await page.goto(`/map?asset=${asset.id}`);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Asset map' }),
    ).toBeVisible();
    const details = page.getByRole('complementary', { name: 'Asset details' });
    await expect(details).toBeVisible();
    await expect(details.getByText(asset.name)).toBeVisible();
    await expect(details.getByRole('button', { name: 'Close' })).toBeVisible();
    await details.scrollIntoViewIfNeeded();
    await expectNoPageOverflow(page);
  } finally {
    await cleanup.run(page);
  }
});
