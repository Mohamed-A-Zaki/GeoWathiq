import { expect, test, type Page } from '@playwright/test';
import {
  signInAsAdmin,
  signInAsViewer,
  useArabic,
  useEnglish,
  type SupportedLanguage,
} from './support';
import {
  scanScreen,
  writeAxeReport,
  type AxeScanSummary,
} from './support/a11y';

test.afterAll(async ({}, testInfo) => {
  writeAxeReport(testInfo.project.name);
});

async function scan(
  page: Page,
  screen: string,
  locale: SupportedLanguage,
  results: AxeScanSummary[],
): Promise<void> {
  results.push(await scanScreen(page, screen, locale));
}

for (const locale of ['en', 'ar'] as const) {
  test(`axe-core accessibility scans on primary screens (${locale})`, async ({
    page,
  }) => {
    if (locale === 'ar') {
      await useArabic(page);
    } else {
      await useEnglish(page);
    }

    const results: AxeScanSummary[] = [];

    // Sign-in screen (unauthenticated).
    await page.goto('/login');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await scan(page, 'login', locale, results);

    // Admin screens.
    await signInAsAdmin(page);
    await expect(page.getByTestId('kpi-total')).toBeVisible();
    await scan(page, 'dashboard', locale, results);

    await page.goto('/assets');
    await expect(page.locator('tbody tr').first()).toBeVisible();
    await scan(page, 'assets-list', locale, results);

    await page.goto('/assets/new');
    await expect(
      page.getByRole('application').or(page.getByRole('group')).first(),
    ).toBeVisible();
    await scan(page, 'asset-form', locale, results);

    await page.goto('/map');
    await expect(
      page.getByRole('application', { name: /Asset map|خريطة/ }),
    ).toBeVisible();
    await expect(page.locator('.map-overlay-count')).toBeVisible({
      timeout: 30_000,
    });
    await expect(
      page.locator('.geo-map-cluster, [data-marker-label]').first(),
    ).toBeVisible({ timeout: 30_000 });
    await scan(page, 'map', locale, results);

    await page.goto('/categories');
    await expect(page.locator('tbody tr').first()).toBeVisible();
    await scan(page, 'categories', locale, results);

    await page.goto('/accounts');
    await expect(page.locator('tbody tr').first()).toBeVisible();
    await scan(page, 'accounts', locale, results);

    // Not-authorized view (Viewer on an admin-only route, still signed in).
    await page.context().clearCookies();
    await signInAsViewer(page);
    await page.goto('/categories');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await scan(page, 'not-authorized', locale, results);

    const failing = results
      .filter((result) => result.seriousOrCritical > 0)
      .map((result) => ({
        screen: result.screen,
        violations: result.violations.filter(
          (violation) =>
            violation.impact === 'serious' || violation.impact === 'critical',
        ),
      }));

    expect(
      failing,
      `${locale} serious/critical axe violations: ${JSON.stringify(failing)}`,
    ).toEqual([]);
  });
}
