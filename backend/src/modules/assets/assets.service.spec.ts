import { BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import {
  CategoriesService,
  type CategoryResponse,
} from '../categories/categories.service';
import { StorageService } from '../storage/storage.service';
import { AssetsService } from './assets.service';
import { Asset, AssetStatus, type GeoJsonPoint } from './entities/asset.entity';

const ASSET_ID = '0193f0e2-0000-7000-8000-000000000101';
const OLD_CATEGORY_ID = '0193f0e2-0000-7000-8000-000000000201';
const NEW_CATEGORY_ID = '0193f0e2-0000-7000-8000-000000000202';
const MISSING_CATEGORY_ID = '0193f0e2-0000-7000-8000-000000000299';
const OLD_PHOTO = `assets/${ASSET_ID}/old.png`;
const NEW_PHOTO = `assets/${ASSET_ID}/new.png`;
const LOCATION: GeoJsonPoint = {
  type: 'Point',
  coordinates: [46.6753, 24.7136],
};

interface RepositoryMock {
  findOne: jest.Mock;
  save: jest.Mock;
}

interface CategoriesMock {
  findAll: jest.Mock;
}

interface StorageMock {
  saveAssetPhoto: jest.Mock;
  deleteAssetPhoto: jest.Mock;
}

function createRepository(): RepositoryMock {
  return {
    findOne: jest.fn(),
    save: jest.fn(),
  };
}

function createCategories(): CategoriesMock {
  return {
    findAll: jest.fn(),
  };
}

function createStorage(): StorageMock {
  return {
    saveAssetPhoto: jest.fn(),
    deleteAssetPhoto: jest.fn(),
  };
}

function buildAsset(overrides: Partial<Asset> = {}): Asset {
  return Object.assign(new Asset(), {
    id: ASSET_ID,
    assetNumber: 'AST-000001',
    name: 'Street light',
    categoryId: OLD_CATEGORY_ID,
    status: AssetStatus.Good,
    location: LOCATION,
    photoPath: OLD_PHOTO,
    notes: null,
    createdByUserId: '0193f0e2-0000-7000-8000-000000000301',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  });
}

function createService(
  repository: RepositoryMock,
  categories: CategoriesMock,
  storage: StorageMock,
): AssetsService {
  return new AssetsService(
    repository as unknown as Repository<Asset>,
    categories as unknown as CategoriesService,
    storage as unknown as StorageService,
  );
}

const PHOTO = { originalname: 'new.png' } as Express.Multer.File;

async function expectInvalidCategory(promise: Promise<unknown>): Promise<void> {
  const error = await promise.then(
    () => {
      throw new Error('Expected update to reject');
    },
    (reason: unknown) => reason,
  );

  expect(error).toBeInstanceOf(BadRequestException);
  expect((error as BadRequestException).getResponse()).toMatchObject({
    code: 'INVALID_CATEGORY',
  });
}

describe('AssetsService.update category validation', () => {
  let repository: RepositoryMock;
  let categories: CategoriesMock;
  let storage: StorageMock;
  let service: AssetsService;

  beforeEach(() => {
    repository = createRepository();
    categories = createCategories();
    storage = createStorage();
    service = createService(repository, categories, storage);
    repository.findOne.mockResolvedValue(buildAsset());
  });

  it('rejects a missing category before saving the replacement photo', async () => {
    categories.findAll.mockResolvedValue([]);

    await expectInvalidCategory(
      service.update(ASSET_ID, { categoryId: MISSING_CATEGORY_ID }, PHOTO),
    );

    expect(storage.saveAssetPhoto).not.toHaveBeenCalled();
    expect(storage.deleteAssetPhoto).not.toHaveBeenCalled();
  });

  it('rejects a missing category without touching photo files', async () => {
    categories.findAll.mockResolvedValue([]);

    await expectInvalidCategory(
      service.update(ASSET_ID, { categoryId: MISSING_CATEGORY_ID }),
    );

    expect(storage.saveAssetPhoto).not.toHaveBeenCalled();
    expect(storage.deleteAssetPhoto).not.toHaveBeenCalled();
  });

  it('stores a valid replacement and removes the previous photo', async () => {
    const categoriesResult: CategoryResponse[] = [
      {
        id: NEW_CATEGORY_ID,
        name: 'New category',
        description: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    ];
    const updated = buildAsset({
      categoryId: NEW_CATEGORY_ID,
      photoPath: NEW_PHOTO,
    });
    categories.findAll.mockResolvedValue(categoriesResult);
    storage.saveAssetPhoto.mockResolvedValue(NEW_PHOTO);
    repository.findOne.mockResolvedValueOnce(buildAsset());
    repository.findOne.mockResolvedValueOnce(updated);

    const result = await service.update(
      ASSET_ID,
      { categoryId: NEW_CATEGORY_ID },
      PHOTO,
    );

    expect(storage.saveAssetPhoto).toHaveBeenCalledWith(ASSET_ID, PHOTO);
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        categoryId: NEW_CATEGORY_ID,
        photoPath: NEW_PHOTO,
      }),
    );
    expect(storage.deleteAssetPhoto).toHaveBeenCalledWith(OLD_PHOTO);
    expect(result).toMatchObject({
      categoryId: NEW_CATEGORY_ID,
      photoPath: NEW_PHOTO,
    });
  });

  it('rolls back the new photo when the category disappears during save', async () => {
    const categoriesResult: CategoryResponse[] = [
      {
        id: NEW_CATEGORY_ID,
        name: 'New category',
        description: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    ];
    categories.findAll.mockResolvedValue(categoriesResult);
    storage.saveAssetPhoto.mockResolvedValue(NEW_PHOTO);
    repository.save.mockRejectedValueOnce({
      driverError: { code: '23503', constraint: 'fk_assets_category' },
    });

    await expectInvalidCategory(
      service.update(ASSET_ID, { categoryId: NEW_CATEGORY_ID }, PHOTO),
    );

    expect(storage.saveAssetPhoto).toHaveBeenCalledWith(ASSET_ID, PHOTO);
    expect(storage.deleteAssetPhoto).toHaveBeenCalledWith(NEW_PHOTO);
  });
});
