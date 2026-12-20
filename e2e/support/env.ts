/**
 * Shared Playwright environment values and local test credentials
 * (TDR-020, TDR-023). Credentials come from the untracked `e2e/.env` file or
 * the process environment; they are never written to evidence files.
 */

export const APP_URL = process.env.E2E_APP_URL ?? 'http://localhost:5173';
export const APP_ORIGIN = new URL(APP_URL).origin;
export const API_URL =
  process.env.E2E_API_URL ?? 'http://localhost:3000/api/v1';

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Set ${name} in e2e/.env (see e2e/.env.example) before running the e2e suite.`,
    );
  }

  return value;
}

/** Demo/seed System Admin used by the admin flows. */
export function adminUsername(): string {
  return process.env.E2E_ADMIN_USERNAME ?? 'admin.01';
}

export function adminPassword(): string {
  return required(
    'E2E_ADMIN_PASSWORD',
    process.env.E2E_ADMIN_PASSWORD ?? process.env.DEMO_PASSWORD,
  );
}

/** Demo/seed Viewer used by the read-only and route-guard flows. */
export function viewerUsername(): string {
  return process.env.E2E_VIEWER_USERNAME ?? 'viewer.01';
}

export function viewerPassword(): string {
  return required(
    'E2E_VIEWER_PASSWORD',
    process.env.E2E_VIEWER_PASSWORD ?? process.env.DEMO_PASSWORD,
  );
}
