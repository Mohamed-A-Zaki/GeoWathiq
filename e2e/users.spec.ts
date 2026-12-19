import { expect, test } from '@playwright/test';
import {
  api,
  createCleanup,
  selectComboboxOption,
  signInAsAdmin,
  uniqueName,
  uniqueUsername,
  useEnglish,
} from './support';

const INITIAL_PASSWORD = 'InitialPass#2026';
const NEW_PASSWORD = 'ResetPass#2026x';

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
});

test('account create, duplicate username, edit, self-edit guards, password reset, and pagination', async ({
  page,
  browser,
}) => {
  const cleanup = createCleanup();

  try {
    await signInAsAdmin(page);
    const client = api(page);
    const fullName = uniqueName('E2E Inspector');
    const username = uniqueUsername('e2e.inspector');

    await page.goto('/accounts');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Accounts' }),
    ).toBeVisible();

    // Validation errors on empty submit.
    await page.getByRole('button', { name: 'Add account' }).click();
    const createDialog = page.getByRole('dialog');
    await expect(
      createDialog.getByRole('heading', { name: 'Add account' }),
    ).toBeVisible();
    await createDialog.getByRole('button', { name: 'Create account' }).click();
    await expect(createDialog.getByText('Full name is required.')).toBeVisible();
    await expect(createDialog.getByText('Username is required.')).toBeVisible();
    await expect(createDialog.getByText('Password is required.')).toBeVisible();

    // Create a viewer account.
    await createDialog.getByLabel(/^Full name/).fill(fullName);
    await createDialog.getByLabel(/^Username/).fill(username);
    await createDialog.getByLabel(/^Initial password/).fill(INITIAL_PASSWORD);
    await createDialog
      .getByRole('button', { name: 'Create account' })
      .click();
    await expect(page.getByText('Account created.')).toBeVisible();
    const row = page.locator('tbody tr').filter({ hasText: username });
    await expect(row).toBeVisible();
    await expect(row).toContainText(fullName);
    await expect(row).toContainText('Viewer');
    await expect(row).toContainText('Active');

    const created = (await client.listUsers()).find(
      (user) => user.username === username,
    );
    expect(created).toBeTruthy();
    cleanup.user(created!.id);
    expect(created!.role).toBe('viewer');
    expect(created!.status).toBe('active');

    // Duplicate username is rejected inline without losing the dialog.
    await page.getByRole('button', { name: 'Add account' }).click();
    const duplicateDialog = page.getByRole('dialog');
    await duplicateDialog
      .getByLabel(/^Full name/)
      .fill(uniqueName('E2E Duplicate'));
    await duplicateDialog.getByLabel(/^Username/).fill(username);
    await duplicateDialog
      .getByLabel(/^Initial password/)
      .fill(INITIAL_PASSWORD);
    await duplicateDialog
      .getByRole('button', { name: 'Create account' })
      .click();
    await expect(
      duplicateDialog.getByText('This username is already in use.'),
    ).toBeVisible();
    await expect(duplicateDialog.getByLabel(/^Initial password/)).toHaveValue('');
    await duplicateDialog.getByRole('button', { name: 'Cancel' }).click();

    // Edit the account: name, role, and status.
    const updatedName = `${fullName} Updated`;
    await row.getByRole('button', { name: /^Edit / }).click();
    const editDialog = page.getByRole('dialog');
    await expect(
      editDialog.getByRole('heading', { name: 'Edit account' }),
    ).toBeVisible();
    await editDialog.getByLabel(/^Full name/).fill(updatedName);
    await selectComboboxOption(page, 'Role', 'System Admin');
    await selectComboboxOption(page, 'Status', 'Inactive');
    await editDialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Account updated.')).toBeVisible();

    const updatedRow = page.locator('tbody tr').filter({ hasText: username });
    await expect(updatedRow).toContainText(updatedName);
    await expect(updatedRow).toContainText('System Admin');
    await expect(updatedRow).toContainText('Inactive');
    const updated = (await client.listUsers()).find(
      (user) => user.id === created!.id,
    );
    expect(updated).toMatchObject({
      name: updatedName,
      role: 'system_admin',
      status: 'inactive',
    });

    // Reset password through the dedicated dialog.
    await updatedRow.getByRole('button', { name: /^Reset password for / }).click();
    const resetDialog = page.getByRole('dialog');
    await expect(
      resetDialog.getByRole('heading', { name: 'Reset password' }),
    ).toBeVisible();
    await resetDialog.getByLabel(/^New password/).fill(NEW_PASSWORD);
    await resetDialog.getByLabel(/^Confirm password/).fill('Mismatch#2026x');
    await resetDialog.getByRole('button', { name: 'Reset password' }).click();
    await expect(
      resetDialog.getByText('The passwords do not match.'),
    ).toBeVisible();
    await resetDialog.getByLabel(/^Confirm password/).fill(NEW_PASSWORD);
    await resetDialog.getByRole('button', { name: 'Reset password' }).click();
    await expect(page.getByText('Password reset.')).toBeVisible();

    // Reactivate the account so the reset password can be verified by sign-in.
    await client.updateUser(created!.id, { status: 'active' });
    const freshContext = await browser.newContext();
    try {
      const freshPage = await freshContext.newPage();
      await useEnglish(freshPage);
      await freshPage.goto('/login');
      await freshPage.getByLabel(/^Username/).fill(username);
      await freshPage.getByLabel(/^Password/).fill(NEW_PASSWORD);
      await freshPage.getByRole('button', { name: 'Sign in' }).click();
      await expect(
        freshPage.getByRole('heading', { level: 1, name: /^Welcome, / }),
      ).toBeVisible();
    } finally {
      await freshContext.close();
    }

    // Self-edit guards: the signed-in admin cannot change own role or status.
    const allUsers = await client.listUsers();
    const lastPage = Math.ceil(allUsers.length / 10);
    await page.goto(`/accounts?page=${lastPage}`);
    const selfRow = page.locator('tbody tr').filter({ hasText: 'admin.01' });
    await expect(selfRow).toBeVisible();
    await selfRow.getByRole('button', { name: /^Edit / }).click();
    const selfDialog = page.getByRole('dialog');
    await expect(
      selfDialog.getByText('You cannot change your own role.'),
    ).toBeVisible();
    await expect(
      selfDialog.getByText('You cannot deactivate your own account.'),
    ).toBeVisible();
    await expect(
      selfDialog.getByRole('combobox', { name: 'Role' }),
    ).toBeDisabled();
    await expect(
      selfDialog.getByRole('combobox', { name: 'Status' }),
    ).toBeDisabled();
    await selfDialog.getByRole('button', { name: 'Cancel' }).click();

    // Pagination controls navigate between account pages.
    await page.goto('/accounts');
    await expect(page.getByText(/Showing 1.10 of \d+/)).toBeVisible();
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText(/Showing 11.20 of \d+/)).toBeVisible();
    await page
      .getByRole('navigation', { name: 'Account list pages' })
      .getByRole('button', { name: 'Go to page 1', exact: true })
      .click();
    await expect(page).not.toHaveURL(/page=/);
  } finally {
    await cleanup.run(page);
  }
});

test('edit account maps LAST_ACTIVE_ADMIN to a localized dialog alert', async ({
  page,
}) => {
  const cleanup = createCleanup();

  try {
    await signInAsAdmin(page);
    const client = api(page);
    const username = uniqueUsername('e2e.lastadmin');
    const created = await client.createUser({
      name: uniqueName('E2E Last Admin Guard'),
      username,
      password: INITIAL_PASSWORD,
      role: 'system_admin',
    });
    cleanup.user(created.id);

    await page.goto('/accounts');
    const row = page.locator('tbody tr').filter({ hasText: username });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: /^Edit / }).click();
    const editDialog = page.getByRole('dialog');
    await expect(
      editDialog.getByRole('heading', { name: 'Edit account' }),
    ).toBeVisible();

    await page.route(`**/api/v1/users/${created.id}`, (route) => {
      if (route.request().method() !== 'PATCH') {
        return route.continue();
      }
      return route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({
          error: {
            code: 'LAST_ACTIVE_ADMIN',
            message: 'At least one active System Admin must remain',
          },
        }),
      });
    });

    await editDialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(
      editDialog.getByRole('alert').getByText(
        'At least one active System Admin must remain.',
      ),
    ).toBeVisible();
    await expect(editDialog).toBeVisible();
    await page.unroute(`**/api/v1/users/${created.id}`);
    await editDialog.getByRole('button', { name: 'Cancel' }).click();
  } finally {
    await cleanup.run(page);
  }
});
