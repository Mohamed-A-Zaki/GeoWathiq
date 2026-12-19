import type { Page } from '@playwright/test';
import { ApiError, api, authenticateAdmin } from './api';

/**
 * Tracks temporary records and removes them in FK-safe order: assets, then
 * categories, then accounts (deactivated because there is no user delete
 * endpoint). Safe to call from `finally` after any session.
 */
export interface Cleanup {
  asset(id: string | undefined): string | undefined;
  category(id: string | undefined): string | undefined;
  user(id: string | undefined): string | undefined;
  run(page: Page): Promise<void>;
}

function remember(list: string[], id: string | undefined): string | undefined {
  if (id && !list.includes(id)) {
    list.push(id);
  }

  return id;
}

async function remove(
  action: () => Promise<void>,
  label: string,
): Promise<void> {
  try {
    await action();
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 409)
    ) {
      console.warn(`Cleanup skipped ${label}: ${error.status}`);
      return;
    }

    console.warn(
      `Cleanup could not remove ${label}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}

export function createCleanup(): Cleanup {
  const assetIds: string[] = [];
  const categoryIds: string[] = [];
  const userIds: string[] = [];

  return {
    asset: (id) => remember(assetIds, id),
    category: (id) => remember(categoryIds, id),
    user: (id) => remember(userIds, id),

    async run(page) {
      if (assetIds.length + categoryIds.length + userIds.length === 0) {
        return;
      }

      try {
        await authenticateAdmin(page);
      } catch (error) {
        console.warn(
          `Cleanup skipped: could not authenticate the admin (${
            error instanceof Error ? error.message : String(error)
          })`,
        );
        return;
      }

      const client = api(page);

      for (const id of [...assetIds].reverse()) {
        await remove(() => client.deleteAsset(id), `asset ${id}`);
      }

      for (const id of [...categoryIds].reverse()) {
        await remove(() => client.deleteCategory(id), `category ${id}`);
      }

      for (const id of [...userIds].reverse()) {
        await remove(() => client.deactivateUser(id), `user ${id}`);
      }

      assetIds.length = 0;
      categoryIds.length = 0;
      userIds.length = 0;
    },
  };
}
