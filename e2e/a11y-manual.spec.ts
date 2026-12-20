import { expect, test, type Page } from '@playwright/test';
import {
  adminPassword,
  adminUsername,
  signInAsAdmin,
  uniqueUsername,
  useArabic,
  useEnglish,
} from './support';

async function expectVisibleFocus(page: Page): Promise<void> {
  const focus = await page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element) {
      return null;
    }
    const style = window.getComputedStyle(element);
    return {
      tag: element.tagName,
      focusVisible: element.matches(':focus-visible'),
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      boxShadow: style.boxShadow,
    };
  });

  expect(focus).not.toBeNull();
  expect(focus!.focusVisible).toBe(true);
  const hasOutline =
    focus!.outlineStyle !== 'none' && parseFloat(focus!.outlineWidth) > 0;
  const hasShadow = focus!.boxShadow !== 'none' && focus!.boxShadow !== '';
  expect(
    hasOutline || hasShadow,
    `focused element ${focus!.tag} has no visible outline or box-shadow`,
  ).toBe(true);
}

async function tabUntilFocused(
  page: Page,
  selector: string,
  maxTabs = 40,
): Promise<void> {
  for (let index = 0; index < maxTabs; index += 1) {
    await page.keyboard.press('Tab');
    const matches = await page.evaluate((target) => {
      return Boolean(document.activeElement?.matches(target));
    }, selector);
    if (matches) {
      return;
    }
  }
  throw new Error(`Keyboard focus never reached ${selector}`);
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth - window.innerWidth,
    body: document.body.scrollWidth - window.innerWidth,
  }));
  expect(overflow.document).toBeLessThanOrEqual(1);
  expect(overflow.body).toBeLessThanOrEqual(1);
}

test('keyboard-only sign-in with visible focus and skip link', async ({
  page,
}) => {
  await useEnglish(page);
  await page.goto('/login');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Sign in' }),
  ).toBeVisible();

  await tabUntilFocused(page, 'input[autocomplete="username"]');
  await expectVisibleFocus(page);
  await page.keyboard.type(adminUsername());

  await tabUntilFocused(page, 'input[autocomplete="current-password"]');
  await expectVisibleFocus(page);
  await page.keyboard.type(adminPassword());

  await tabUntilFocused(page, 'form button[type="submit"]');
  await expectVisibleFocus(page);
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { level: 1, name: /^Welcome, / }),
  ).toBeVisible();

  // The first keyboard stop in the shell is the skip link, and activating it
  // moves focus to the main landmark.
  await page.goto('/');
  await expect(
    page.getByRole('heading', { level: 1, name: /^Welcome, / }),
  ).toBeVisible();
  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  const isWebKit =
    page.context().browser()?.browserType().name() === 'webkit';
  if (isWebKit) {
    // WebKit's default keyboard navigation (matching Safari's "Tab highlights
    // form controls only" setting) skips links without an explicit tabindex.
    // Focus the skip link directly to verify its target behavior in WebKit.
    await skipLink.focus();
  } else {
    await page.keyboard.press('Tab');
  }
  await expect(skipLink).toBeFocused();
  await expectVisibleFocus(page);
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
});

test('server error is announced in an alert region', async ({ page }) => {
  await useEnglish(page);
  await page.goto('/login');
  await page.getByLabel(/^Username/).fill(uniqueUsername('missing.user'));
  await page.getByLabel(/^Password/).fill('WrongPassword1');
  await page.getByRole('button', { name: 'Sign in' }).click();

  const alert = page.locator('main [role="alert"]').first();
  await expect(alert).toBeVisible();
  await expect(alert).toContainText('Sign-in failed');
  await expect(alert).toContainText('Invalid username or password.');
});

test('dialog moves focus inside and returns it to the trigger on Escape', async ({
  page,
}) => {
  await useEnglish(page);
  await signInAsAdmin(page);
  await page.goto('/categories');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Categories' }),
  ).toBeVisible();

  const trigger = page.getByRole('button', { name: 'Add category' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(
          document.activeElement &&
            document.activeElement.closest('[role="dialog"]'),
        ),
      ),
    )
    .toBe(true);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('200% zoom equivalent and 320px reflow keep primary screens usable', async ({
  page,
}) => {
  await useEnglish(page);
  // 200% browser zoom on a 1280x720 window is equivalent to a 640x360 CSS
  // viewport; 400% is represented by the 320px reflow width.
  const sizes = [
    { label: '200% zoom equivalent (640x360)', width: 640, height: 360 },
    { label: '320px reflow', width: 320, height: 640 },
  ];

  for (const size of sizes) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('/login');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await signInAsAdmin(page);

    const screens: Array<{ path: string; ready: () => Promise<void> }> = [
      {
        path: '/',
        ready: async () => {
          await expect(page.getByTestId('kpi-total')).toBeVisible();
        },
      },
      {
        path: '/assets',
        ready: async () => {
          await expect(
            page.getByRole('heading', { level: 1, name: 'Asset registry' }),
          ).toBeVisible();
        },
      },
      {
        path: '/categories',
        ready: async () => {
          await expect(
            page.getByRole('heading', { level: 1, name: 'Categories' }),
          ).toBeVisible();
        },
      },
      {
        path: '/accounts',
        ready: async () => {
          await expect(
            page.getByRole('heading', { level: 1, name: 'Accounts' }),
          ).toBeVisible();
        },
      },
      {
        path: '/map',
        ready: async () => {
          await expect(
            page.getByRole('heading', { level: 1, name: 'Asset map' }),
          ).toBeVisible();
          await expect(
            page.getByRole('application', { name: 'Asset map' }),
          ).toBeVisible({ timeout: 30_000 });
          await expect(page.locator('.map-overlay-count')).toBeVisible({
            timeout: 30_000,
          });
        },
      },
    ];

    for (const screen of screens) {
      await page.goto(screen.path);
      await screen.ready();
      await expectNoHorizontalOverflow(page);
      if (screen.path === '/map') {
        const zoomIn = page.locator('.leaflet-control-zoom-in');
        await expect(zoomIn).toBeVisible();
        await zoomIn.scrollIntoViewIfNeeded();
        const box = await zoomIn.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 1);
      }
    }
  }
});

test('RTL mirrors the shell and language switch restores LTR order', async ({
  page,
}) => {
  await useArabic(page);
  await signInAsAdmin(page);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByTestId('kpi-total')).toBeVisible();

  const rtlPositions = await page.evaluate(() => {
    const aside = document.querySelector('aside')?.getBoundingClientRect();
    const main = document.querySelector('main')?.getBoundingClientRect();
    return { asideX: aside?.x ?? 0, mainX: main?.x ?? 0 };
  });
  expect(rtlPositions.asideX).toBeGreaterThan(rtlPositions.mainX);

  const languageButton = page.locator('button[data-current-language]');
  await expect(languageButton).toHaveAttribute('data-current-language', 'ar');
  await languageButton.click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  const ltrPositions = await page.evaluate(() => {
    const aside = document.querySelector('aside')?.getBoundingClientRect();
    const main = document.querySelector('main')?.getBoundingClientRect();
    return { asideX: aside?.x ?? 0, mainX: main?.x ?? 0 };
  });
  expect(ltrPositions.asideX).toBeLessThan(ltrPositions.mainX);
});
