import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { ReadStream } from 'node:fs';
import { Repository } from 'typeorm';
import { uuidv7 } from 'uuidv7';
import { CategoriesService } from '../categories/categories.service';
import { StorageService } from '../storage/storage.service';
import { CreateAssetDto } from './dto/create-asset.dto';
import { ListAssetsQueryDto } from './dto/list-assets-query.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';
import { Asset, AssetStatus, type GeoJsonPoint } from './entities/asset.entity';

/** The API shape of an asset location (PRD-021). */
export interface AssetLocationResponse {
  lat: number;
  lng: number;
}

/** The asset shape every assets response uses (PRD-013). */
export interface AssetResponse {
  id: string;
  assetNumber: string;
  name: string;
  categoryId: string;
  status: AssetStatus;
  location: AssetLocationResponse;
  photoPath: string;
  photoUrl: string;
  notes: string | null;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

/** One newest-first page of assets. */
export interface AssetListResponse {
  items: AssetResponse[];
  total: number;
  page: number;
  pageSize: number;
}

/** A stored photo opened for the authenticated photo endpoint (ARCH-038). */
export interface AssetPhoto {
  stream: ReadStream;
  contentType: string;
}

/** The PostgreSQL driver error fields the service maps to API errors. */
interface PgError {
  code?: string;
  constraint?: string;
}

const ASSET_CATEGORY_FOREIGN_KEY = 'fk_assets_category';

function assetNotFound(): NotFoundException {
  return new NotFoundException({
    code: 'ASSET_NOT_FOUND',
    message: 'Asset not found',
  });
}

function photoNotFound(): NotFoundException {
  return new NotFoundException({
    code: 'PHOTO_NOT_FOUND',
    message: 'Asset photo not found',
  });
}

function invalidCategory(): BadRequestException {
  return new BadRequestException({
    code: 'INVALID_CATEGORY',
    message: 'Category not found',
  });
}

function driverError(error: unknown): PgError | null {
  if (typeof error !== 'object' || error === null) {
    return null;
  }

  const candidate = error as { driverError?: unknown } & PgError;
  const driver = candidate.driverError;

  if (typeof driver === 'object' && driver !== null) {
    return driver;
  }

  return candidate;
}

function isMissingCategory(error: unknown): boolean {
  const driver = driverError(error);

  return (
    driver?.code === '23503' && driver.constraint === ASSET_CATEGORY_FOREIGN_KEY
  );
}

function toGeoJson(location: { lat: number; lng: number }): GeoJsonPoint {
  // GeoJSON coordinates are `[longitude, latitude]` (DB-006).
  return { type: 'Point', coordinates: [location.lng, location.lat] };
}

function toAssetResponse(asset: Asset): AssetResponse {
  const [lng, lat] = asset.location.coordinates;

  return {
    id: asset.id,
    assetNumber: asset.assetNumber,
    name: asset.name,
    categoryId: asset.categoryId,
    status: asset.status,
    location: { lat, lng },
    photoPath: asset.photoPath,
    photoUrl: `/assets/${asset.id}/photo`,
    notes: asset.notes,
    createdByUserId: asset.createdByUserId,
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
  };
}

/**
 * Asset data access and management (ARCH-003, ARCH-005, ARCH-013). The number,
 * creator, and registration date are set by the server and never accepted from
 * the client (PRD-017, PRD-023). Photos go through `StorageService`, which
 * writes the file before the row and cleans it up on replace/delete
 * (TDR-016, ARCH-038, DB-013).
 */
@Injectable()
export class AssetsService {
  private readonly logger = new Logger(AssetsService.name);

  constructor(
    @InjectRepository(Asset)
    private readonly assets: Repository<Asset>,
    private readonly categories: CategoriesService,
    private readonly storage: StorageService,
  ) {}

  /**
   * Creates an asset from the admin-supplied fields, defaulting the status to
   * Good (PRD-014), storing the required point (PRD-021), setting the creator
   * from the session (PRD-032), and letting the database assign the number
   * (PRD-017) and the registration date (PRD-023). The photo is written first
   * and removed if the insert fails (DB-013).
   */
  async create(
    dto: CreateAssetDto,
    userId: string,
    photo: Express.Multer.File,
  ): Promise<AssetResponse> {
    await this.assertCategoryExists(dto.categoryId);

    const id = uuidv7();
    const photoPath = await this.storage.saveAssetPhoto(id, photo);

    const asset = this.assets.create({
      id,
      name: dto.name,
      categoryId: dto.categoryId,
      status: dto.status ?? AssetStatus.Good,
      location: toGeoJson(dto.location),
      photoPath,
      notes: dto.notes ?? null,
      createdByUserId: userId,
    });

    try {
      await this.assets.save(asset);
    } catch (error) {
      await this.deletePhotoQuietly(photoPath, 'create rollback');

      if (isMissingCategory(error)) {
        throw invalidCategory();
      }

      throw error;
    }

    // `asset_number` is database-generated (`insert: false`), so reload the row
    // to return the assigned number alongside the stored dates.
    return this.findStored(asset.id);
  }

  /** Returns one newest-first page of assets (TASK-021). */
  async findAll(query: ListAssetsQueryDto): Promise<AssetListResponse> {
    const { page, pageSize } = query;
    const [items, total] = await this.assets.findAndCount({
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      items: items.map(toAssetResponse),
      total,
      page,
      pageSize,
    };
  }

  /** Returns one asset or a 404 `ASSET_NOT_FOUND`. */
  async findOne(id: string): Promise<AssetResponse> {
    return toAssetResponse(await this.findAsset(id));
  }

  /**
   * Updates the editable fields and location; the stored number, creator, and
   * registration date stay unchanged (PRD-017, PRD-023). A replacement photo is
   * written before the row update and the previous file is removed afterwards
   * (ARCH-038, DB-013).
   */
  async update(
    id: string,
    dto: UpdateAssetDto,
    photo?: Express.Multer.File,
  ): Promise<AssetResponse> {
    const asset = await this.findAsset(id);
    const previousPhotoPath = asset.photoPath;
    const nextPhotoPath = photo
      ? await this.storage.saveAssetPhoto(asset.id, photo)
      : undefined;

    if (dto.categoryId !== undefined && dto.categoryId !== asset.categoryId) {
      await this.assertCategoryExists(dto.categoryId);
      asset.categoryId = dto.categoryId;
    }

    if (dto.name !== undefined) {
      asset.name = dto.name;
    }

    if (dto.status !== undefined) {
      asset.status = dto.status;
    }

    if (dto.location !== undefined) {
      asset.location = toGeoJson(dto.location);
    }

    if (nextPhotoPath !== undefined) {
      asset.photoPath = nextPhotoPath;
    }

    if (dto.notes !== undefined) {
      asset.notes = dto.notes;
    }

    try {
      await this.assets.save(asset);
    } catch (error) {
      if (nextPhotoPath !== undefined) {
        await this.deletePhotoQuietly(nextPhotoPath, 'replace rollback');
      }

      if (isMissingCategory(error)) {
        throw invalidCategory();
      }

      throw error;
    }

    if (nextPhotoPath !== undefined) {
      await this.deletePhotoQuietly(previousPhotoPath, 'replace');
    }

    return this.findStored(id);
  }

  /**
   * Permanently removes the row and then its photo; a cleanup failure is logged
   * without restoring the deleted asset (PRD-018, DB-007, DB-013).
   */
  async remove(id: string): Promise<void> {
    const asset = await this.findAsset(id);
    const result = await this.assets.delete({ id: asset.id });

    if (!result.affected) {
      throw assetNotFound();
    }

    await this.deletePhotoQuietly(asset.photoPath, 'delete');
  }

  /** Returns the stored photo stream or a 404 when the file is missing. */
  async getPhoto(id: string): Promise<AssetPhoto> {
    const asset = await this.findAsset(id);

    try {
      return await this.storage.openAssetPhoto(asset.photoPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw photoNotFound();
      }

      throw error;
    }
  }

  private async findAsset(id: string): Promise<Asset> {
    const asset = await this.assets.findOne({ where: { id } });

    if (!asset) {
      throw assetNotFound();
    }

    return asset;
  }

  private async findStored(id: string): Promise<AssetResponse> {
    return toAssetResponse(await this.findAsset(id));
  }

  /** Rejects a category id that no longer exists (DB-010, PRD-015). */
  private async assertCategoryExists(categoryId: string): Promise<void> {
    const categories = await this.categories.findAll();

    if (!categories.some((category) => category.id === categoryId)) {
      throw invalidCategory();
    }
  }

  /**
   * Removes a file without masking the failure that triggered the cleanup; the
   * request keeps its original result.
   */
  private async deletePhotoQuietly(
    photoPath: string,
    action: string,
  ): Promise<void> {
    try {
      await this.storage.deleteAssetPhoto(photoPath);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `Could not remove asset photo "${photoPath}" during ${action}: ${reason}`,
      );
    }
  }
}
