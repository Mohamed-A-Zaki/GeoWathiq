import {
  BadRequestException,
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
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import type { RequestWithContext } from '../../common/middleware/request-context';
import {
  CategoriesService,
  type CategoryListResult,
  type CategoryMutationContext,
  type CategoryOptionsResult,
  type CategoryResponse,
} from './categories.service';
import {
  CategoryListResponseDto,
  CategoryOptionsResponseDto,
  CategoryResponseDto,
} from './dto/category-response.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { ListCategoriesQueryDto } from './dto/list-categories-query.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

function routeTemplate(request: RequestWithContext): string {
  const requestWithRoute = request as unknown as {
    route?: { path?: unknown };
  };
  const routePath = requestWithRoute.route?.path;
  return typeof routePath === 'string' ? routePath : request.path;
}

function clientIp(request: RequestWithContext): string {
  return request.ip || request.socket?.remoteAddress || 'unknown';
}

function mutationContext(request: RequestWithContext): CategoryMutationContext {
  return {
    actorId: request.user?.id ?? '',
    actorRole: request.user?.role,
    requestId: request.requestId ?? '',
    route: routeTemplate(request),
    clientIp: clientIp(request),
    method: request.method,
  };
}

const CATEGORY_ID_PIPE = new ParseUUIDPipe({
  exceptionFactory: () =>
    new BadRequestException({
      code: 'VALIDATION_FAILED',
      message: 'Validation failed',
      details: [
        {
          field: 'id',
          code: 'ID_INVALID',
          message: 'id must be a valid UUID',
        },
      ],
    }),
});

@ApiTags('asset-categories')
@Controller('asset-categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({
    summary: 'List categories with a fixed page size of 10',
  })
  @ApiOkResponse({ type: CategoryListResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid list query parameters.' })
  list(@Query() query: ListCategoriesQueryDto): Promise<CategoryListResult> {
    return this.categoriesService.listCategories(query);
  }

  @Get('options')
  @ApiOperation({
    summary: 'Get every category unpaginated for filters and forms',
  })
  @ApiOkResponse({ type: CategoryOptionsResponseDto })
  options(): Promise<CategoryOptionsResult> {
    return this.categoriesService.listOptions();
  }

  @Post()
  @Roles('system_admin')
  @ApiOperation({ summary: 'Create a bilingual asset category' })
  @ApiCreatedResponse({ type: CategoryResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid category payload.' })
  @ApiConflictResponse({
    description: 'Arabic or English category name is already in use.',
  })
  create(
    @Body() dto: CreateCategoryDto,
    @Req() request: RequestWithContext,
  ): Promise<CategoryResponse> {
    return this.categoriesService.createCategory(dto, mutationContext(request));
  }

  @Patch(':id')
  @Roles('system_admin')
  @ApiOperation({
    summary: 'Edit a category name or description without translating names',
  })
  @ApiOkResponse({ type: CategoryResponseDto })
  @ApiBadRequestResponse({
    description: 'Invalid category edit payload or id.',
  })
  @ApiNotFoundResponse({ description: 'Category not found.' })
  @ApiConflictResponse({
    description: 'Arabic or English category name is already in use.',
  })
  update(
    @Param('id', CATEGORY_ID_PIPE) id: string,
    @Body() dto: UpdateCategoryDto,
    @Req() request: RequestWithContext,
  ): Promise<CategoryResponse> {
    return this.categoriesService.updateCategory(
      id,
      dto,
      mutationContext(request),
    );
  }

  @Delete(':id')
  @Roles('system_admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an unused asset category' })
  @ApiNoContentResponse({ description: 'Category deleted.' })
  @ApiBadRequestResponse({ description: 'Invalid category id.' })
  @ApiNotFoundResponse({ description: 'Category not found.' })
  @ApiConflictResponse({
    description: 'Category is in use by assets and cannot be deleted.',
  })
  async remove(
    @Param('id', CATEGORY_ID_PIPE) id: string,
    @Req() request: RequestWithContext,
  ): Promise<void> {
    await this.categoriesService.deleteCategory(id, mutationContext(request));
  }
}
