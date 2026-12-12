import { expect, test } from '@playwright/test';
import {
  api,
  createCleanup,
  signInAsAdmin,
  uniqueEmail,
  useEnglish,
} from './support';

function isAscending(names: string[]): boolean {
  return names.every(
    (name, index) => index === 0 || names[index - 1].localeCompare(name) <= 0,
  );
}

function isDescending(names: string[]): boolean {
  return names.every(
    (name, index) => index === 0 || names[index - 1].localeCompare(name) >= 0,
  );
}

test.describe('users list pagination and sorting', () => {
  test.beforeEach(async ({ page }) => {
    await useEnglish(page);
  });

  test('pages, ranges, and sorts accounts like the asset list', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const cleanup = createCleanup();
    const prefix = `AAA list ${Date.now()}`;
    const createdIds: string[] = [];

    try {
      await signInAsAdmin(page);
      const adminApi = api(page);

      for (let index = 1; index <= 25; index += 1) {
        const user = await adminApi.createUser({
          name: `${prefix} ${String(index).padStart(2, '0')}`,
          email: uniqueEmail(`users-list-${index}`),
          password: 'users-list-password',
          role: 'viewer',
        });

        cleanup.user(user.id);
        createdIds.push(user.id);
      }

      const total = (await adminApi.listUsers()).length;
      expect(total).toBeGreaterThanOrEqual(25);

      await page.goto('/users');
      await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();

      await expect(page.locator('tbody tr')).toHaveCount(10);
      await expect(page.getByText(`Showing 1–10 of ${total}`)).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Go to page 1' }),
      ).toHaveAttribute('aria-current', 'page');

      await page.getByRole('button', { name: 'Go to page 2' }).click();
      await expect(page).toHaveURL(
        (url) => url.searchParams.get('page') === '2',
      );
      await expect(page.locator('tbody tr')).toHaveCount(
        Math.min(10, total - 10),
      );
      await expect(
        page.getByText(`Showing 11–${Math.min(20, total)} of ${total}`),
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Go to page 2' }),
      ).toHaveAttribute('aria-current', 'page');
      await expect(
        page.getByRole('button', { name: 'Go to page 3' }),
      ).toBeVisible();

      await page.getByRole('button', { name: 'Go to page 3' }).click();
      await expect(page).toHaveURL(
        (url) => url.searchParams.get('page') === '3',
      );
      await expect(page.locator('tbody tr')).toHaveCount(
        Math.min(10, total - 20),
      );
      await expect(
        page.getByText(`Showing 21–${Math.min(30, total)} of ${total}`),
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Go to page 3' }),
      ).toHaveAttribute('aria-current', 'page');

      await page.getByRole('button', { name: 'Sort by Name' }).click();
      await expect(page).toHaveURL(
        (url) =>
          url.searchParams.get('sort') === 'name' &&
          url.searchParams.get('order') === 'asc' &&
          !url.searchParams.has('page'),
      );
      await expect(page.getByText(`Showing 1–10 of ${total}`)).toBeVisible();

      await expect
        .poll(async () => {
          const names = await page
            .locator('tbody tr td:first-child')
            .allTextContents();
          return names.length === 10 && isAscending(names);
        })
        .toBe(true);

      await page.getByRole('button', { name: 'Sort by Name' }).click();
      await expect(page).toHaveURL(
        (url) => url.searchParams.get('order') === 'desc',
      );

      await expect
        .poll(async () => {
          const names = await page
            .locator('tbody tr td:first-child')
            .allTextContents();
          return names.length === 10 && isDescending(names);
        })
        .toBe(true);
    } finally {
      await cleanup.run(page);
    }

    expect(createdIds).toHaveLength(25);

    const remaining = await api(page).listUsers();
    expect(remaining.some((user) => createdIds.includes(user.id))).toBeFalsy();
  });
});
