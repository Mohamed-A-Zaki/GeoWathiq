/** Shared Playwright environment values and admin credentials (TDR-020). */

export const APP_ORIGIN =
  process.env.E2E_APP_ORIGIN ?? 'http://localhost:5173';
export const API_URL =
  process.env.E2E_API_URL ?? 'http://localhost:3000/api/v1';

/** The admin email used by the browser suite. */
export function adminEmail(): string {
  const value = process.env.E2E_ADMIN_EMAIL ?? process.env.SEED_ADMIN_EMAIL;

  if (!value) {
    throw new Error(
      'Set E2E_ADMIN_EMAIL (or SEED_ADMIN_EMAIL) before running the e2e suite.',
    );
  }

  return value;
}

/** The password the suite wants the admin to use, matching `e2e/README.md`. */
export function adminPassword(): string {
  if (process.env.E2E_ADMIN_PASSWORD) {
    return process.env.E2E_ADMIN_PASSWORD;
  }

  if (process.env.SEED_ADMIN_PASSWORD) {
    return `${process.env.SEED_ADMIN_PASSWORD}-e2e`;
  }

  throw new Error(
    'Set E2E_ADMIN_PASSWORD (or SEED_ADMIN_PASSWORD) before running the e2e suite.',
  );
}

/** The seed password, used only to reach a freshly seeded must-change admin. */
export function seedAdminPassword(): string | null {
  return process.env.SEED_ADMIN_PASSWORD || null;
}
