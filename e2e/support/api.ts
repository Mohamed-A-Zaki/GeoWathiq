import type { Page } from '@playwright/test';
import { photoFile } from './data';
import {
  API_URL,
  APP_ORIGIN,
  adminPassword,
  adminUsername,
} from './env';

export type UserRole = 'system_admin' | 'viewer';
export type UserStatus = 'active' | 'inactive';
export type AssetStatus = 'good' | 'needs_maintenance' | 'out_of_service';

export interface UserResponse {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryResponse {
  id: string;
  nameAr: string;
  nameEn: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssetLocation {
  latitude: number;
  longitude: number;
}

export interface AssetResponse {
  id: string;
  assetNumber: string;
  name: string;
  category: { id: string; nameAr: string; nameEn: string };
  status: AssetStatus;
  location: AssetLocation;
  photoUrl: string | null;
  notes: string | null;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface MapAssetResponse {
  id: string;
  assetNumber: string;
  name: string;
  status: AssetStatus;
  categoryId: string;
  latitude: number;
  longitude: number;
}

export interface ListMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListResponse<T> {
  items: T[];
  meta: ListMeta;
}

export interface PhotoPayload {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

type MultipartValue = string | number | boolean | PhotoPayload;

export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  data?: unknown;
  multipart?: Record<string, MultipartValue>;
  headers?: Record<string, string>;
}

/** A non-2xx API response with its status and body kept for assertions. */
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
  username: string;
  password: string;
  role: UserRole;
}

export interface UpdateUserInput {
  name?: string;
  username?: string;
  role?: UserRole;
  status?: UserStatus;
}

export interface CreateCategoryInput {
  nameAr: string;
  nameEn: string;
  description?: string | null;
}

export interface CreateAssetInput {
  name: string;
  categoryId: string;
  status?: AssetStatus;
  location: AssetLocation;
  notes?: string | null;
  photo?: PhotoPayload;
}

export interface UpdateAssetInput {
  name?: string;
  categoryId?: string;
  status?: AssetStatus;
  location?: AssetLocation;
  notes?: string | null;
}

async function request<T>(
  page: Page,
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const response = await page.request.fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: { Origin: APP_ORIGIN, ...options.headers },
    data: options.multipart ? undefined : options.data,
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

/** Signs in as the admin through the API (shares the browser context cookie). */
export async function authenticateAdmin(page: Page): Promise<void> {
  const response = await page.request.post(`${API_URL}/auth/sign-in`, {
    headers: { Origin: APP_ORIGIN },
    data: { username: adminUsername(), password: adminPassword() },
  });

  if (!response.ok()) {
    throw new ApiError(response.status(), await response.text());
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
        const body = await request<ListResponse<UserResponse>>(
          page,
          `/users?page=${pageNumber}`,
        );
        users.push(...body.items);

        if (
          body.items.length === 0 ||
          pageNumber >= body.meta.totalPages ||
          users.length >= body.meta.total
        ) {
          return users;
        }

        pageNumber += 1;
      }
    },

    async createUser(input: CreateUserInput): Promise<UserResponse> {
      return request<UserResponse>(page, '/users', {
        method: 'POST',
        data: input,
      });
    },

    async updateUser(
      id: string,
      input: UpdateUserInput,
    ): Promise<UserResponse> {
      return request<UserResponse>(page, `/users/${id}`, {
        method: 'PATCH',
        data: input,
      });
    },

    async resetUserPassword(id: string, password: string): Promise<void> {
      await request<void>(page, `/users/${id}/reset-password`, {
        method: 'POST',
        data: { newPassword: password },
      });
    },

    /** There is no user delete endpoint; disable instead (PRD-047). */
    async deactivateUser(id: string): Promise<void> {
      await request<UserResponse>(page, `/users/${id}`, {
        method: 'PATCH',
        data: { status: 'inactive' },
      });
    },

    async getCategories(): Promise<CategoryResponse[]> {
      const body = await request<{ items: CategoryResponse[] }>(
        page,
        '/asset-categories/options',
      );
      return body.items;
    },

    async listCategories(): Promise<CategoryResponse[]> {
      const categories: CategoryResponse[] = [];
      let pageNumber = 1;

      while (true) {
        const body = await request<ListResponse<CategoryResponse>>(
          page,
          `/asset-categories?page=${pageNumber}`,
        );
        categories.push(...body.items);

        if (
          body.items.length === 0 ||
          pageNumber >= body.meta.totalPages ||
          categories.length >= body.meta.total
        ) {
          return categories;
        }

        pageNumber += 1;
      }
    },

    async createCategory(
      input: CreateCategoryInput,
    ): Promise<CategoryResponse> {
      return request<CategoryResponse>(page, '/asset-categories', {
        method: 'POST',
        data: input,
      });
    },

    async updateCategory(
      id: string,
      input: Partial<CreateCategoryInput>,
    ): Promise<CategoryResponse> {
      return request<CategoryResponse>(page, `/asset-categories/${id}`, {
        method: 'PATCH',
        data: input,
      });
    },

    async deleteCategory(id: string): Promise<void> {
      await request<void>(page, `/asset-categories/${id}`, {
        method: 'DELETE',
      });
    },

    async listAssets(
      params: {
        page?: number;
        search?: string;
        sort?: string;
        order?: string;
        categoryId?: string;
        status?: AssetStatus;
        from?: string;
        to?: string;
      } = {},
    ): Promise<ListResponse<AssetResponse>> {
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== '') {
          query.set(key, String(value));
        }
      }

      const suffix = query.size > 0 ? `?${query.toString()}` : '';
      return request<ListResponse<AssetResponse>>(
        page,
        `/assets${suffix}`,
      );
    },

    async getAsset(id: string): Promise<AssetResponse> {
      return request<AssetResponse>(page, `/assets/${id}`);
    },

    async listMapAssets(params: {
      search?: string;
      categoryId?: string;
      status?: AssetStatus;
      from?: string;
      to?: string;
    } = {}): Promise<MapAssetResponse[]> {
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== '') {
          query.set(key, String(value));
        }
      }

      const suffix = query.size > 0 ? `?${query.toString()}` : '';
      const body = await request<{ items: MapAssetResponse[] }>(
        page,
        `/assets/map${suffix}`,
      );
      return body.items;
    },

    async createAsset(input: CreateAssetInput): Promise<AssetResponse> {
      if (!input.photo) {
        return request<AssetResponse>(page, '/assets', {
          method: 'POST',
          data: {
            name: input.name,
            categoryId: input.categoryId,
            status: input.status ?? 'good',
            location: input.location,
            ...(input.notes !== undefined ? { notes: input.notes } : {}),
          },
        });
      }

      const multipart: Record<string, MultipartValue> = {
        name: input.name,
        categoryId: input.categoryId,
        status: input.status ?? 'good',
        location: JSON.stringify(input.location),
        photo: input.photo,
      };

      if (input.notes !== undefined && input.notes !== null) {
        multipart.notes = input.notes;
      }

      return request<AssetResponse>(page, '/assets', {
        method: 'POST',
        multipart,
      });
    },

    async updateAsset(
      id: string,
      input: UpdateAssetInput,
    ): Promise<AssetResponse> {
      return request<AssetResponse>(page, `/assets/${id}`, {
        method: 'PATCH',
        data: input,
      });
    },

    async replaceAssetPhoto(
      id: string,
      photo: PhotoPayload = photoFile(),
    ): Promise<void> {
      await request<void>(page, `/assets/${id}/photo`, {
        method: 'POST',
        multipart: { photo },
      });
    },

    async removeAssetPhoto(id: string): Promise<void> {
      await request<void>(page, `/assets/${id}/photo`, {
        method: 'DELETE',
      });
    },

    async deleteAsset(id: string): Promise<void> {
      await request<void>(page, `/assets/${id}`, { method: 'DELETE' });
    },
  };
}
