import type { Page } from '@playwright/test';
import { photoFile } from './data';
import {
  API_URL,
  APP_ORIGIN,
  adminEmail,
  adminPassword,
  seedAdminPassword,
} from './env';

export type UserRole = 'system_admin' | 'viewer';
export type AssetStatus = 'good' | 'needs_maintenance' | 'out_of_service';

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssetResponse {
  id: string;
  assetNumber: string;
  name: string;
  categoryId: string;
  status: AssetStatus;
  location: { lat: number; lng: number };
  photoPath: string;
  photoUrl: string;
  notes: string | null;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssetListItemResponse extends AssetResponse {
  categoryName: string;
}

export interface PhotoPayload {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

type MultipartValue = string | number | boolean | PhotoPayload;

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  data?: unknown;
  multipart?: Record<string, MultipartValue>;
  headers?: Record<string, string>;
}

/** A non-2xx API response with its status kept for cleanup decisions. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: string,
  ) {
    super(`API request failed with ${status}: ${body.slice(0, 300)}`);
    this.name = 'ApiError';
  }
}

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  role?: UserRole;
}

export interface CreateCategoryInput {
  name: string;
  description?: string;
}

export interface CreateAssetInput {
  name: string;
  categoryId: string;
  location: { lat: number; lng: number };
  status?: AssetStatus;
  notes?: string | null;
  photo?: PhotoPayload;
}

export interface UpdateAssetInput {
  name?: string;
  categoryId?: string;
  location?: { lat: number; lng: number };
  status?: AssetStatus;
  notes?: string | null;
  photo?: PhotoPayload;
}

async function request<T>(
  page: Page,
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const response = await page.request.fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: { Origin: APP_ORIGIN, ...options.headers },
    data: options.data,
    multipart: options.multipart,
  });

  if (!response.ok()) {
    throw new ApiError(response.status(), await response.text());
  }

  if (response.status() === 204) {
    return undefined as T;
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/**
 * Signs in as the admin through the API and completes a freshly seeded forced
 * change so cleanup works even after a Viewer session (PRD-035).
 */
export async function authenticateAdmin(page: Page): Promise<void> {
  const email = adminEmail();
  const password = adminPassword();
  const seedPassword = seedAdminPassword();
  let response = await page.request.post(`${API_URL}/auth/login`, {
    headers: { Origin: APP_ORIGIN },
    data: { email, password },
  });
  let usedSeed = false;

  if (response.status() === 401 && seedPassword && seedPassword !== password) {
    usedSeed = true;
    response = await page.request.post(`${API_URL}/auth/login`, {
      headers: { Origin: APP_ORIGIN },
      data: { email, password: seedPassword },
    });
  }

  if (!response.ok()) {
    throw new ApiError(response.status(), await response.text());
  }

  const body = (await response.json()) as {
    user: { mustChangePassword?: boolean };
  };

  if (!body.user.mustChangePassword) {
    return;
  }

  if (!usedSeed) {
    throw new Error(
      'The admin still requires a password change. Run signInAsAdmin first.',
    );
  }

  const changed = await page.request.patch(`${API_URL}/auth/password`, {
    headers: { Origin: APP_ORIGIN },
    data: { newPassword: password, confirmPassword: password },
  });

  if (!changed.ok()) {
    throw new ApiError(changed.status(), await changed.text());
  }
}

/** API helpers that share the browser context's session cookie. */
export function api(page: Page) {
  return {
    request: <T>(path: string, options: ApiOptions = {}) =>
      request<T>(page, path, options),

    async listUsers(): Promise<UserResponse[]> {
      const users: UserResponse[] = [];
      let pageNumber = 1;

      while (true) {
        const query = new URLSearchParams({
          page: String(pageNumber),
          pageSize: '100',
          sort: 'name',
          order: 'asc',
        });
        const body = await request<{
          items: UserResponse[];
          total: number;
          page: number;
          pageSize: number;
        }>(page, `/users?${query.toString()}`);

        users.push(...body.items);

        if (body.items.length === 0 || users.length >= body.total) {
          return users;
        }

        pageNumber += 1;
      }
    },

    async createUser(input: CreateUserInput): Promise<UserResponse> {
      const body = await request<{ user: UserResponse }>(page, '/users', {
        method: 'POST',
        data: input,
      });
      return body.user;
    },

    async updateUser(
      id: string,
      input: UpdateUserInput,
    ): Promise<UserResponse> {
      const body = await request<{ user: UserResponse }>(
        page,
        `/users/${id}`,
        { method: 'PATCH', data: input },
      );
      return body.user;
    },

    async resetUserPassword(id: string, password: string): Promise<UserResponse> {
      const body = await request<{ user: UserResponse }>(
        page,
        `/users/${id}/password`,
        { method: 'PATCH', data: { password } },
      );
      return body.user;
    },

    async deleteUser(id: string): Promise<void> {
      await request<void>(page, `/users/${id}`, { method: 'DELETE' });
    },

    async getCategories(): Promise<CategoryResponse[]> {
      const body = await request<{ categories: CategoryResponse[] }>(
        page,
        '/asset-categories/options',
      );
      return body.categories;
    },

    async createCategory(
      input: CreateCategoryInput,
    ): Promise<CategoryResponse> {
      const body = await request<{ category: CategoryResponse }>(
        page,
        '/asset-categories',
        { method: 'POST', data: input },
      );
      return body.category;
    },

    async deleteCategory(id: string): Promise<void> {
      await request<void>(page, `/asset-categories/${id}`, {
        method: 'DELETE',
      });
    },

    async getAssets(search?: string): Promise<AssetListItemResponse[]> {
      const query = new URLSearchParams({ pageSize: '100' });

      if (search) {
        query.set('search', search);
      }

      const body = await request<{ items: AssetListItemResponse[] }>(
        page,
        `/assets?${query.toString()}`,
      );
      return body.items;
    },

    async getAsset(id: string): Promise<AssetResponse> {
      const body = await request<{ asset: AssetResponse }>(
        page,
        `/assets/${id}`,
      );
      return body.asset;
    },

    async createAsset(input: CreateAssetInput): Promise<AssetResponse> {
      const multipart: Record<string, MultipartValue> = {
        name: input.name,
        categoryId: input.categoryId,
        status: input.status ?? 'good',
        location: JSON.stringify(input.location),
        photo: input.photo ?? photoFile(),
      };

      if (input.notes !== undefined && input.notes !== null) {
        multipart.notes = input.notes;
      }

      const body = await request<{ asset: AssetResponse }>(page, '/assets', {
        method: 'POST',
        multipart,
      });
      return body.asset;
    },

    async updateAsset(
      id: string,
      input: UpdateAssetInput,
    ): Promise<AssetResponse> {
      const multipart: Record<string, MultipartValue> = {};

      if (input.name !== undefined) {
        multipart.name = input.name;
      }
      if (input.categoryId !== undefined) {
        multipart.categoryId = input.categoryId;
      }
      if (input.status !== undefined) {
        multipart.status = input.status;
      }
      if (input.location !== undefined) {
        multipart.location = JSON.stringify(input.location);
      }
      if (input.notes !== undefined && input.notes !== null) {
        multipart.notes = input.notes;
      }
      if (input.photo !== undefined) {
        multipart.photo = input.photo;
      }

      const body = await request<{ asset: AssetResponse }>(
        page,
        `/assets/${id}`,
        { method: 'PATCH', multipart },
      );
      return body.asset;
    },

    async deleteAsset(id: string): Promise<void> {
      await request<void>(page, `/assets/${id}`, { method: 'DELETE' });
    },
  };
}
