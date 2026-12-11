import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import argon2 from 'argon2';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, In } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/main';
import {
  Asset,
  AssetStatus,
} from './../src/modules/assets/entities/asset.entity';
import { AssetCategory } from './../src/modules/categories/entities/asset-category.entity';
import { loadDashboardCounts } from './../src/modules/dashboard/data-access/dashboard-counts.query';
import type {
  DashboardAssetStatus,
  DashboardSummary,
} from './../src/modules/dashboard/dashboard.types';
import { User, UserRole } from './../src/modules/users/entities/user.entity';

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
  };
}

interface DatabaseStatusCount {
  status: AssetStatus;
  count: number;
}

interface DatabaseCategoryCount {
  id: string;
  name: string;
  count: number;
}

interface DatabaseTotal {
  total: number;
}

jest.setTimeout(30000);

const PASSWORD = 'dashboard-e2e-password';
const ALLOWED_ORIGIN = 'http://localhost:5173';

const createdEmails: string[] = [];
const categoryIds: string[] = [];
const assetIds: string[] = [];

const ALL_STATUSES: readonly DashboardAssetStatus[] = [
  'good',
  'needs_maintenance',
  'out_of_service',
];

function uniqueLabel(label: string): string {
  return `${label}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function uniqueName(label: string): string {
  return `zzz-dashboard-e2e-${uniqueLabel(label)}`;
}

async function hash(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

/** Returns `gw_session=...` so it can be replayed in a `Cookie` header. */
function sessionCookieValue(response: request.Response): string {
  const header = response.headers['set-cookie'] as
    string[] | string | undefined;
  const cookies = Array.isArray(header) ? header : header ? [header] : [];
  const sessionCookie = cookies.find((cookie) =>
    cookie.startsWith('gw_session='),
  );

  if (!sessionCookie) {
    throw new Error('The gw_session cookie was not set');
  }

  return sessionCookie.split(';')[0];
}

describe('Dashboard summary (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let adminId: string;
  let adminCookie: string;
  let viewerCookie: string;

  const server = () => app.getHttpServer();

  async function login(email: string): Promise<string> {
    const response = await request(server())
      .post('/api/v1/auth/login')
      .set('Origin', ALLOWED_ORIGIN)
      .send({ email, password: PASSWORD })
      .expect(200);

    return sessionCookieValue(response);
  }

  async function createUserDirect(role: UserRole): Promise<User> {
    const email = `dashboard-e2e-${uniqueLabel(role)}@example.com`;
    createdEmails.push(email);

    const repository = dataSource.getRepository(User);
    return repository.save(
      repository.create({
        name: `Dashboard ${role} User`,
        email,
        passwordHash: await hash(PASSWORD),
        role,
        mustChangePassword: false,
      }),
    );
  }

  async function createCategory(label: string): Promise<AssetCategory> {
    const repository = dataSource.getRepository(AssetCategory);
    const category = await repository.save(
      repository.create({ name: uniqueName(label) }),
    );
    categoryIds.push(category.id);

    return category;
  }

  async function insertAsset(
    categoryId: string,
    status: AssetStatus,
  ): Promise<Asset> {
    const repository = dataSource.getRepository(Asset);
    const asset = await repository.save(
      repository.create({
        name: uniqueName('asset'),
        categoryId,
        status,
        location: { type: 'Point', coordinates: [46.6753, 24.7136] },
        photoPath: 'assets/test/placeholder.jpg',
        notes: null,
        createdByUserId: adminId,
      }),
    );
    assetIds.push(asset.id);

    return asset;
  }

  async function fetchSummary(): Promise<DashboardSummary> {
    const response = await request(server())
      .get('/api/v1/dashboard/summary')
      .set('Cookie', adminCookie)
      .expect(200);

    return response.body as DashboardSummary;
  }

  async function readDatabaseCounts(): Promise<{
    total: number;
    byStatus: Map<AssetStatus, number>;
    byCategory: DatabaseCategoryCount[];
  }> {
    const totalRows = await dataSource.query<DatabaseTotal[]>(
      'SELECT COUNT(*)::int AS total FROM assets',
    );
    const statusRows = await dataSource.query<DatabaseStatusCount[]>(
      'SELECT status, COUNT(*)::int AS count FROM assets GROUP BY status',
    );
    const categoryRows = await dataSource.query<DatabaseCategoryCount[]>(
      `SELECT c.id::text AS id, c.name, COUNT(a.id)::int AS count
       FROM asset_categories c
       LEFT JOIN assets a ON a.category_id = c.id
       GROUP BY c.id, c.name
       ORDER BY c.name ASC`,
    );

    return {
      total: totalRows[0].total,
      byStatus: new Map(statusRows.map((row) => [row.status, row.count])),
      byCategory: categoryRows,
    };
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    dataSource = app.get(DataSource);

    const admin = await createUserDirect(UserRole.SystemAdmin);
    adminId = admin.id;
    adminCookie = await login(admin.email);

    const viewer = await createUserDirect(UserRole.Viewer);
    viewerCookie = await login(viewer.email);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      if (assetIds.length > 0) {
        await dataSource.getRepository(Asset).delete({ id: In(assetIds) });
      }

      if (categoryIds.length > 0) {
        await dataSource
          .getRepository(AssetCategory)
          .delete({ id: In(categoryIds) });
      }

      await dataSource.getRepository(User).delete({ email: In(createdEmails) });
    }

    await app?.close();
  });

  describe('GET /api/v1/dashboard/summary', () => {
    it('returns total 0, all three statuses at 0, and every category at 0 on an empty assets table', async () => {
      const emptyCategory = await createCategory('empty-table-category');

      const runner = dataSource.createQueryRunner();
      await runner.connect();
      await runner.startTransaction();

      try {
        await runner.query('DELETE FROM assets');
        const summary = await loadDashboardCounts(runner);

        expect(summary.total).toBe(0);
        expect(summary.byStatus).toEqual(
          ALL_STATUSES.map((status) => ({ status, count: 0 })),
        );
        expect(summary.byCategory.length).toBeGreaterThanOrEqual(1);
        expect(summary.byCategory.every((entry) => entry.count === 0)).toBe(
          true,
        );
        expect(
          summary.byCategory.some((entry) => entry.id === emptyCategory.id),
        ).toBe(true);
      } finally {
        await runner.rollbackTransaction();
        await runner.release();
      }
    });

    it('includes every status, including out-of-service, in the total and by-status counts', async () => {
      const category = await createCategory('all-statuses');
      const before = await fetchSummary();

      await insertAsset(category.id, AssetStatus.Good);
      await insertAsset(category.id, AssetStatus.NeedsMaintenance);
      await insertAsset(category.id, AssetStatus.OutOfService);

      const after = await fetchSummary();

      expect(after.total - before.total).toBe(3);

      for (const status of ALL_STATUSES) {
        const previous = before.byStatus.find(
          (entry) => entry.status === status,
        );
        const current = after.byStatus.find((entry) => entry.status === status);

        expect(current).toBeDefined();
        expect(current!.count - previous!.count).toBe(1);
      }

      const categoryCount = after.byCategory.find(
        (entry) => entry.id === category.id,
      );
      expect(categoryCount?.count).toBe(3);

      // The total equals the sum of the by-status counts (PRD-031).
      expect(after.total).toBe(
        after.byStatus.reduce((sum, entry) => sum + entry.count, 0),
      );
    });

    it('returns a category with no assets with a count of 0 and matches the database counts', async () => {
      const emptyCategory = await createCategory('empty-category');

      const summary = await fetchSummary();
      const database = await readDatabaseCounts();

      expect(summary.total).toBe(database.total);

      for (const status of ALL_STATUSES) {
        const entry = summary.byStatus.find((item) => item.status === status);
        expect(entry).toBeDefined();
        expect(entry!.count).toBe(
          database.byStatus.get(status as AssetStatus) ?? 0,
        );
      }

      expect(
        summary.byCategory.map((entry) => ({
          id: entry.id,
          name: entry.name,
          count: entry.count,
        })),
      ).toEqual(database.byCategory);

      const emptyEntry = summary.byCategory.find(
        (entry) => entry.id === emptyCategory.id,
      );
      expect(emptyEntry).toBeDefined();
      expect(emptyEntry!.count).toBe(0);
    });

    it('keeps the total and out-of-service count unaffected when no assets are out of service', async () => {
      const category = await createCategory('good-only');
      const before = await fetchSummary();

      await insertAsset(category.id, AssetStatus.Good);
      await insertAsset(category.id, AssetStatus.Good);

      const after = await fetchSummary();
      const previousOutOfService = before.byStatus.find(
        (entry) => entry.status === 'out_of_service',
      );
      const currentOutOfService = after.byStatus.find(
        (entry) => entry.status === 'out_of_service',
      );

      expect(after.total - before.total).toBe(2);
      expect(currentOutOfService!.count).toBe(previousOutOfService!.count);
    });

    it('blocks a Viewer with 403 and no data', async () => {
      const response = await request(server())
        .get('/api/v1/dashboard/summary')
        .set('Cookie', viewerCookie)
        .expect(403);

      expect((response.body as ErrorEnvelope).error.code).toBe(
        'NOT_AUTHORIZED',
      );
    });

    it('requires a session', async () => {
      const response = await request(server())
        .get('/api/v1/dashboard/summary')
        .expect(401);

      expect((response.body as ErrorEnvelope).error.code).toBe('UNAUTHORIZED');
    });
  });
});
