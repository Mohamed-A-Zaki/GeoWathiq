import { expect, type Page } from '@playwright/test';

/**
 * Selects an option in a Radix Select combobox using its keyboard typeahead.
 *
 * Playwright's pointer click on an option below the scroll fold does not
 * scroll the Radix Select viewport reliably in Firefox (the listbox stays
 * open and the value is not committed). Typing the option text and pressing
 * Enter works in every configured browser because Radix moves the highlighted
 * item into view itself.
 */
export async function selectComboboxOption(
  page: Page,
  comboboxName: string,
  optionName: string,
): Promise<void> {
  await page.getByRole('combobox', { name: comboboxName }).click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.type(optionName, { delay: 10 });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listbox')).toHaveCount(0);
}
