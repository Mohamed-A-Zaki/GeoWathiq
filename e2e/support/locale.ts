import type { Page } from '@playwright/test';

export type SupportedLanguage = 'ar' | 'en';

const LANGUAGE_STORAGE_KEY = 'geowathiq.lang';
const LANGUAGE_PIN_GUARD = 'geowathiq.e2e.language-pinned';

/**
 * Pins the saved interface language once per browser context before the app
 * boots so accessible names are stable (PRD-004). The guard lets a test switch
 * language and reload without this script resetting the user's choice.
 */
export async function pinLanguage(
  page: Page,
  language: SupportedLanguage,
): Promise<void> {
  await page.addInitScript(
    ({ key, guard, value }) => {
      try {
        if (window.sessionStorage.getItem(guard) === '1') {
          return;
        }

        window.localStorage.setItem(key, value);
        window.sessionStorage.setItem(guard, '1');
      } catch {
        // Storage can be blocked; the app falls back to its default language.
      }
    },
    { key: LANGUAGE_STORAGE_KEY, guard: LANGUAGE_PIN_GUARD, value: language },
  );
}

/** Pins English for specs that use English accessible names. */
export function useEnglish(page: Page): Promise<void> {
  return pinLanguage(page, 'en');
}

/** Pins Arabic for RTL and bilingual specs. */
export function useArabic(page: Page): Promise<void> {
  return pinLanguage(page, 'ar');
}
