import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCategoryDto } from './dto/create-category.dto';
import {
  ListCategoriesQueryDto,
  type CategorySortField,
} from './dto/list-categories-query.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { AssetCategory } from './entities/asset-category.entity';

/** The category shape every categories response uses. */
export interface CategoryResponse {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** One page of categories with its total (PRD-036). */
export interface CategoryListResponse {
  items: CategoryResponse[];
  total: number;
  page: number;
  pageSize: number;
}

/** Maps an allowed sort field to its safe category column (PRD-036). */
const SORT_COLUMNS: Record<CategorySortField, 'name' | 'createdAt'> = {
  name: 'name',
  createdAt: 'createdAt',
};

/** The PostgreSQL driver error fields the service maps to API errors. */
interface PgError {
  code?: string;
  constraint?: string;
}

const NAME_UNIQUE_INDEX = 'uix_asset_categories_name';
const CATEGORY_FOREIGN_KEY = 'fk_assets_category';

function categoryNotFound(): NotFoundException {
  return new NotFoundException({
    code: 'CATEGORY_NOT_FOUND',
    message: 'Category not found',
  });
}

function duplicateName(): ConflictException {
  return new ConflictException({
    code: 'CATEGORY_NAME_TAKEN',
    message: 'A category with this name already exists',
  });
}

function categoryInUse(name: string): ConflictException {
  return new ConflictException({
    code: 'CATEGORY_IN_USE',
    message: `Category "${name}" cannot be deleted because it still has assets`,
  });
}

function driverError(error: unknown): PgError | null {
  if (typeof error !== 'object' || error === null) {
    return null;
  }

  const candidate = error as { driverError?: unknown } & PgError;
  const driver = candidate.driverError;

  // TypeORM wraps driver failures in `QueryFailedError`, but duck typing also
  // covers a raw pg error surfaced by a transaction or a different module copy.
  if (typeof driver === 'object' && driver !== null) {
    return driver;
  }

  return candidate;
}

function isViolation(
  error: unknown,
  codes: string | string[],
  constraint: string,
): boolean {
  const driver = driverError(error);

  if (!driver?.code || driver.constraint !== constraint) {
    return false;
  }

  return Array.isArray(codes)
    ? codes.includes(driver.code)
    : driver.code === codes;
}

function toCategoryResponse(category: AssetCategory): CategoryResponse {
  return {
    id: category.id,
    name: category.name,
    description: category.description,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
}

/**
 * Asset category data access and management (ARCH-011). The controller exposes
 * the admin-only create, edit, and delete plus the authenticated list from
 * PRD-015, PRD-016, and PRD-019.
 */
@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(AssetCategory)
    private readonly categories: Repository<AssetCategory>,
  ) {}

  /** Lists every category by name ascending for any authenticated user. */
  async findAll(): Promise<CategoryResponse[]> {
    const categories = await this.categories.find({
      order: { name: 'ASC' },
    });

    return categories.map(toCategoryResponse);
  }

  /**
   * Returns one page of categories ordered by the requested safe field
   * (PRD-036).
   */
  async findPage(query: ListCategoriesQueryDto): Promise<CategoryListResponse> {
    const { page, pageSize, sort, order } = query;
    const [categories, total] = await this.categories.findAndCount({
      order: {
        [SORT_COLUMNS[sort]]: order === 'asc' ? 'ASC' : 'DESC',
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      items: categories.map(toCategoryResponse),
      total,
      page,
      pageSize,
    };
  }

  /**
   * Creates a category with a trimmed unique name and optional description
   * (PRD-016). A duplicate name is a 409 `CATEGORY_NAME_TAKEN` conflict,
   * including the unique-index race case.
   */
  async create(dto: CreateCategoryDto): Promise<CategoryResponse> {
    const category = this.categories.create({
      name: dto.name,
      description: dto.description ?? null,
    });

    try {
      await this.categories.save(category);
    } catch (error) {
      if (isViolation(error, '23505', NAME_UNIQUE_INDEX)) {
        throw duplicateName();
      }

      throw error;
    }

    return toCategoryResponse(category);
  }

  /**
   * Renames a category or edits its description (PRD-016). Renaming to an
   * existing name is a 409 `CATEGORY_NAME_TAKEN` conflict; an unknown id is a
   * 404 `CATEGORY_NOT_FOUND`.
   */
  async update(id: string, dto: UpdateCategoryDto): Promise<CategoryResponse> {
    const category = await this.categories.findOne({ where: { id } });

    if (!category) {
      throw categoryNotFound();
    }

    if (dto.name !== undefined) {
      category.name = dto.name;
    }

    if (dto.description !== undefined) {
      category.description = dto.description;
    }

    try {
      await this.categories.save(category);
    } catch (error) {
      if (isViolation(error, '23505', NAME_UNIQUE_INDEX)) {
        throw duplicateName();
      }

      throw error;
    }

    return toCategoryResponse(category);
  }

  /**
   * Permanently removes a category with no assets. The `assets.category_id`
   * FK is `ON DELETE RESTRICT` (DB-010), so an in-use category is a 409
   * `CATEGORY_IN_USE` conflict naming the category; an unknown id is a 404
   * `CATEGORY_NOT_FOUND` (PRD-019).
   */
  async remove(id: string): Promise<void> {
    const category = await this.categories.findOne({ where: { id } });

    if (!category) {
      throw categoryNotFound();
    }

    try {
      await this.categories.delete({ id });
    } catch (error) {
      // PostgreSQL raises 23001 for ON DELETE RESTRICT and 23503 for NO ACTION.
      if (isViolation(error, ['23503', '23001'], CATEGORY_FOREIGN_KEY)) {
        throw categoryInUse(category.name);
      }

      throw error;
    }
  }
}
