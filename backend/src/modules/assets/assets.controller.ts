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
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  AssetsService,
  type AssetListResponse,
  type AssetResponse,
} from './assets.service';
import { CreateAssetDto } from './dto/create-asset.dto';
import { ListAssetsQueryDto } from './dto/list-assets-query.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';

/** The authenticated request set by `JwtAuthGuard` before the controller runs. */
interface AuthenticatedAssetRequest extends Request {
  user?: { id: string };
}

/**
 * Asset endpoints (PRD-013–PRD-023). Reads are available to any authenticated
 * user; create, edit, and delete require a System Admin, so a Viewer is
 * rejected by the global role guard with 403 and no data.
 */
@ApiTags('assets')
@ApiCookieAuth()
@Controller('assets')
export class AssetsController {
  constructor(private readonly assets: AssetsService) {}

  @Get()
  @ApiOperation({ summary: 'List assets newest-first with page/pageSize' })
  async findAll(
    @Query() query: ListAssetsQueryDto,
  ): Promise<AssetListResponse> {
    return this.assets.findAll(query);
  }

  @Get(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Return a single asset' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ asset: AssetResponse }> {
    return { asset: await this.assets.findOne(id) };
  }

  @Post()
  @Roles('system_admin')
  @ApiOperation({ summary: 'Create an asset with a generated number' })
  async create(
    @Req() request: AuthenticatedAssetRequest,
    @Body() dto: CreateAssetDto,
  ): Promise<{ asset: AssetResponse }> {
    return { asset: await this.assets.create(dto, request.user!.id) };
  }

  @Patch(':id')
  @Roles('system_admin')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Update the editable asset fields' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAssetDto,
  ): Promise<{ asset: AssetResponse }> {
    return { asset: await this.assets.update(id, dto) };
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
