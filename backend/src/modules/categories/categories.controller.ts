import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { CategoriesService, type CategoryResponse } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

/**
 * Asset category endpoints (PRD-015). The list is available to any
 * authenticated user; create, edit, and delete require a System Admin, so a
 * Viewer is rejected by the global role guard with 403 and no data.
 */
@ApiTags('categories')
@ApiCookieAuth()
@Controller('asset-categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'List every category sorted by name' })
  async findAll(): Promise<{ categories: CategoryResponse[] }> {
    return { categories: await this.categories.findAll() };
  }

  @Post()
  @Roles('system_admin')
  @ApiOperation({ summary: 'Create a category with a unique name' })
  async create(
    @Body() dto: CreateCategoryDto,
  ): Promise<{ category: CategoryResponse }> {
    return { category: await this.categories.create(dto) };
  }

  @Patch(':id')
  @Roles('system_admin')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Rename a category or edit its description' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ): Promise<{ category: CategoryResponse }> {
    return { category: await this.categories.update(id, dto) };
  }

  @Delete(':id')
  @Roles('system_admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Delete a category that no asset uses' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.categories.remove(id);
  }
}
