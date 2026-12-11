import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CategoriesService } from '../categories/categories.service';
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
    notes: asset.notes,
    createdByUserId: asset.createdByUserId,
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
  };
}

/**
 * Asset data access and management (ARCH-003, ARCH-005, ARCH-013). The number,
 * creator, and registration date are set by the server and never accepted from
 * the client (PRD-017, PRD-023). Categories are checked through the exported
 * `CategoriesService` instead of its entity (ARCH-006, DB-010).
 */
@Injectable()
export class AssetsService {
  constructor(
    @InjectRepository(Asset)
    private readonly assets: Repository<Asset>,
    private readonly categories: CategoriesService,
  ) {}

  /**
   * Creates an asset from the admin-supplied fields, defaulting the status to
   * Good (PRD-014), storing the required point (PRD-021), setting the creator
   * from the session (PRD-032), and letting the database assign the number
   * (PRD-017) and the registration date (PRD-023).
   */
  async create(dto: CreateAssetDto, userId: string): Promise<AssetResponse> {
    await this.assertCategoryExists(dto.categoryId);

    const asset = this.assets.create({
      name: dto.name,
      categoryId: dto.categoryId,
      status: dto.status ?? AssetStatus.Good,
      location: toGeoJson(dto.location),
      photoPath: dto.photoPath,
      notes: dto.notes ?? null,
      createdByUserId: userId,
    });

    try {
      await this.assets.save(asset);
    } catch (error) {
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
    const asset = await this.assets.findOne({ where: { id } });

    if (!asset) {
      throw assetNotFound();
    }

    return toAssetResponse(asset);
  }

  /**
   * Updates the editable fields and location; the stored number, creator, and
   * registration date stay unchanged (PRD-017, PRD-023).
   */
  async update(id: string, dto: UpdateAssetDto): Promise<AssetResponse> {
    const asset = await this.assets.findOne({ where: { id } });

    if (!asset) {
      throw assetNotFound();
    }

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

    if (dto.photoPath !== undefined) {
      asset.photoPath = dto.photoPath;
    }

    if (dto.notes !== undefined) {
      asset.notes = dto.notes;
    }

    try {
      await this.assets.save(asset);
    } catch (error) {
      if (isMissingCategory(error)) {
        throw invalidCategory();
      }

      throw error;
    }

    return this.findStored(id);
  }

  /** Permanently removes the row; a later read is a 404 (PRD-018, DB-007). */
  async remove(id: string): Promise<void> {
    const result = await this.assets.delete({ id });

    if (!result.affected) {
      throw assetNotFound();
    }
  }

  private async findStored(id: string): Promise<AssetResponse> {
    const asset = await this.assets.findOne({ where: { id } });

    if (!asset) {
      throw assetNotFound();
    }

    return toAssetResponse(asset);
  }

  /** Rejects a category id that no longer exists (DB-010, PRD-015). */
  private async assertCategoryExists(categoryId: string): Promise<void> {
    const categories = await this.categories.findAll();

    if (!categories.some((category) => category.id === categoryId)) {
      throw invalidCategory();
    }
  }
}
