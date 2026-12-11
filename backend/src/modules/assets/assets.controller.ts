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
  Res,
  StreamableFile,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  assetPhotoMulterOptions,
  PhotoContentInterceptor,
  PhotoUploadExceptionFilter,
} from '../storage/asset-photo.service';
import {
  AssetsService,
  type AssetListResponse,
  type AssetMapResponse,
  type AssetResponse,
  type NearbyAssetsResponse,
} from './assets.service';
import { CreateAssetDto } from './dto/create-asset.dto';
import { ListAssetsQueryDto } from './dto/list-assets-query.dto';
import { MapAssetsQueryDto } from './dto/map-assets-query.dto';
import { NearbyAssetsQueryDto } from './dto/nearby-assets-query.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';

/** The authenticated request set by `JwtAuthGuard` before the controller runs. */
interface AuthenticatedAssetRequest extends Request {
  user?: { id: string };
}

const PHOTO_BODY_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    categoryId: { type: 'string', format: 'uuid' },
    status: {
      type: 'string',
      enum: ['good', 'needs_maintenance', 'out_of_service'],
    },
    location: {
      type: 'string',
      description: 'JSON object { "lat": number, "lng": number }',
    },
    notes: { type: 'string' },
    photo: { type: 'string', format: 'binary' },
  },
};

function photoRequired(): BadRequestException {
  return new BadRequestException({
    code: 'PHOTO_REQUIRED',
    message: 'An asset photo is required',
  });
}

/**
 * Asset endpoints (PRD-013–PRD-023). Reads are available to any authenticated
 * user; create, edit, and delete require a System Admin, so a Viewer is
 * rejected by the global role guard with 403 and no data. Create and replace
 * accept exactly one multipart `photo` field (PRD-020, ARCH-038).
 */
@ApiTags('assets')
@ApiCookieAuth()
@UseFilters(PhotoUploadExceptionFilter)
@Controller('assets')
export class AssetsController {
  constructor(private readonly assets: AssetsService) {}

  @Get()
  @ApiOperation({
    summary:
      'List assets with search, category/status filters, page/pageSize, and sort',
  })
  async findAll(
    @Query() query: ListAssetsQueryDto,
  ): Promise<AssetListResponse> {
    return this.assets.findAll(query);
  }

  // Declared before `:id` so `map` is not read as an asset id (TASK-023).
  @Get('map')
  @ApiOperation({ summary: 'Return matching assets as lightweight map points' })
  async map(@Query() query: MapAssetsQueryDto): Promise<AssetMapResponse> {
    return this.assets.findMap(query);
  }

  // Declared before `:id` so `nearby` is not read as an asset id (TASK-024).
  @Get('nearby')
  @ApiOperation({
    summary: 'Return existing assets within 50 metres of a point',
  })
  async nearby(
    @Query() query: NearbyAssetsQueryDto,
  ): Promise<NearbyAssetsResponse> {
    return this.assets.findNearby(query);
  }

  @Get(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Return a single asset' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ asset: AssetResponse }> {
    return { asset: await this.assets.findOne(id) };
  }

  @Get(':id/photo')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiProduces('image/jpeg', 'image/png', 'image/webp')
  @ApiOperation({ summary: 'Stream the stored asset photo' })
  async photo(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const photo = await this.assets.getPhoto(id);
    response.setHeader('Content-Type', photo.contentType);

    return new StreamableFile(photo.stream);
  }

  @Post()
  @Roles('system_admin')
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: PHOTO_BODY_SCHEMA, required: true })
  @ApiOperation({ summary: 'Create an asset with a generated number' })
  @UseInterceptors(
    FileInterceptor('photo', assetPhotoMulterOptions),
    PhotoContentInterceptor,
  )
  async create(
    @Req() request: AuthenticatedAssetRequest,
    @UploadedFile() photo: Express.Multer.File | undefined,
    @Body() dto: CreateAssetDto,
  ): Promise<{ asset: AssetResponse }> {
    if (!photo) {
      throw photoRequired();
    }

    return { asset: await this.assets.create(dto, request.user!.id, photo) };
  }

  @Patch(':id')
  @Roles('system_admin')
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: PHOTO_BODY_SCHEMA })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Update the editable asset fields' })
  @UseInterceptors(
    FileInterceptor('photo', assetPhotoMulterOptions),
    PhotoContentInterceptor,
  )
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() photo: Express.Multer.File | undefined,
    @Body() dto: UpdateAssetDto,
  ): Promise<{ asset: AssetResponse }> {
    return { asset: await this.assets.update(id, dto, photo) };
  }

  @Delete(':id')
  @Roles('system_admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Permanently delete an asset' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.assets.remove(id);
  }
}
