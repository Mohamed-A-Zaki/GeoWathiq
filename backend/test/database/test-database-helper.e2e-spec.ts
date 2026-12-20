jest.mock('typeorm', () => ({
  DataSource: jest.fn(),
}));

import { DataSource } from 'typeorm';
import { assertTestDatabaseReady } from './helpers/test-database';

interface DataSourceMock {
  isInitialized: boolean;
  initialize: jest.Mock;
  query: jest.Mock;
  destroy: jest.Mock;
}

const MockedDataSource = DataSource as unknown as jest.Mock;

describe('Test database helper PostGIS check', () => {
  const url =
    'postgres://geowathiq:postgis-check-secret@localhost:5432/geowathiq_test';

  it('fails clearly when PostgreSQL has no PostGIS extension', async () => {
    const dataSource: DataSourceMock = {
      isInitialized: true,
      initialize: jest.fn().mockResolvedValue(undefined),
      query: jest
        .fn()
        .mockResolvedValueOnce([{ '?column?': 1 }])
        .mockResolvedValueOnce([{ available: false }]),
      destroy: jest.fn().mockResolvedValue(undefined),
    };
    MockedDataSource.mockImplementationOnce(() => dataSource);

    await expect(assertTestDatabaseReady(url)).rejects.toThrow(
      'TEST_DATABASE_URL database does not have the PostGIS extension installed',
    );
    expect(dataSource.destroy).toHaveBeenCalledTimes(1);
  });

  it('fails clearly without credentials when connecting fails', async () => {
    const dataSource: DataSourceMock = {
      isInitialized: false,
      initialize: jest.fn().mockRejectedValue(
        Object.assign(new Error(`connection failed for ${url}`), {
          code: 'ECONNREFUSED',
        }),
      ),
      query: jest.fn(),
      destroy: jest.fn(),
    };
    MockedDataSource.mockImplementationOnce(() => dataSource);

    try {
      await assertTestDatabaseReady(url);
      throw new Error('expected helper to reject');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(message).toBe(
        'TEST_DATABASE_URL database is not reachable (ECONNREFUSED)',
      );
      expect(message).not.toContain('postgis-check-secret');
      expect(message).not.toContain('postgres://');
    }
    expect(dataSource.destroy).not.toHaveBeenCalled();
  });
});
