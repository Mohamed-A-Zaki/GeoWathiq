import {
  BadRequestException,
  Body,
  CallHandler,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import type { NestInterceptor, Type } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { catchError, throwError, type Observable } from 'rxjs';
import { ASSET_PHOTO_MAX_BYTES } from '../../common/validation';
import { Roles } from '../../common/decorators/roles.decorator';
import type { RequestWithContext } from '../../common/middleware/request-context';
import { photoValidationException } from '../storage/photo-validator.service';
import type { PhotoUpload } from '../storage/storage.service';
import {
  AssetsService,
  type AssetMutationContext,
  type AssetResponse,
} from './assets.service';
import { AssetResponseDto } from './dto/asset-response.dto';
import { CreateAssetDto } from './dto/create-asset.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';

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

function mutationContext(request: RequestWithContext): AssetMutationContext {
  return {
    actorId: request.user?.id ?? '',
    actorRole: request.user?.role,
    requestId: request.requestId ?? '',
    route: routeTemplate(request),
    clientIp: clientIp(request),
    method: request.method,
  };
}

const ASSET_ID_PIPE = new ParseUUIDPipe({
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

const MulterPhotoInterceptor: Type<NestInterceptor> = FileInterceptor('photo', {
  limits: { files: 1, fileSize: ASSET_PHOTO_MAX_BYTES },
});

function multerErrorCode(error: unknown): string | undefined {
  if (error === null || typeof error !== 'object') {
    return undefined;
  }

  const cause = (error as { cause?: unknown }).cause;
  if (cause !== null && typeof cause === 'object') {
    const causeCode = (cause as { code?: unknown }).code;
    if (typeof causeCode === 'string') {
      return causeCode;
    }
  }

  const directCode = (error as { code?: unknown }).code;
  return typeof directCode === 'string' ? directCode : undefined;
}

function mapPhotoUploadError(error: unknown): unknown {
  const code = multerErrorCode(error);
  if (code === 'LIMIT_FILE_SIZE') {
    return photoValidationException('PHOTO_TOO_LARGE');
  }
  if (code === 'LIMIT_UNEXPECTED_FILE' || code === 'LIMIT_FILE_COUNT') {
    return photoValidationException('PHOTO_COUNT_INVALID');
  }
  return error;
}

/**
 * Wraps the single-file Multer interceptor so its size and count limit errors
 * use the approved photo codes (`PHOTO_TOO_LARGE` 413, `PHOTO_COUNT_INVALID`
 * 400) instead of generic framework exceptions.
 */
@Injectable()
class AssetPhotoInterceptor implements NestInterceptor {
  private readonly delegate = new MulterPhotoInterceptor();

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    try {
      const stream = await this.delegate.intercept(context, next);
      return stream.pipe(
        catchError((error: unknown) =>
          throwError(() => mapPhotoUploadError(error)),
        ),
      );
    } catch (error) {
      throw mapPhotoUploadError(error);
    }
  }
}

/**
 * Normalizes the multipart create form fields the frontend submits: the
 * `location` is a JSON string and a blank `notes` input means "no notes".
 * JSON requests are left untouched so unknown/malformed fields stay strict.
 */
function normalizeMultipartAssetBody(body: unknown): void {
  if (body === null || typeof body !== 'object') {
    return;
  }

  const record = body as Record<string, unknown>;
  if (typeof record.location === 'string') {
    try {
      const parsed: unknown = JSON.parse(record.location);
      if (parsed !== null && typeof parsed === 'object') {
        record.location = parsed;
      }
    } catch {
      // Leave the raw string so validation reports LOCATION_REQUIRED.
    }
  }

  if (record.notes === '') {
    record.notes = null;
  }
}

@Injectable()
class MultipartAssetBodyInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const contentType = request.headers['content-type'];
    if (
      typeof contentType === 'string' &&
      contentType.toLowerCase().startsWith('multipart/form-data')
    ) {
      normalizeMultipartAssetBody(request.body);
    }
    return next.handle();
  }
}

@ApiTags('assets')
@Controller('assets')
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Post()
  @Roles('system_admin')
  @UseInterceptors(AssetPhotoInterceptor, MultipartAssetBodyInterceptor)
  @ApiOperation({
    summary:
      'Register a field asset with optional single photo (JSON or multipart)',
  })
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({
    type: CreateAssetDto,
    description:
      'JSON fields, or multipart/form-data with the same fields (location as a JSON string) and one optional `photo` file.',
  })
  @ApiCreatedResponse({ type: AssetResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid asset payload or id.' })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiForbiddenResponse({ description: 'System Admin only.' })
  @ApiNotFoundResponse({ description: 'Category not found.' })
  create(
    @Body() dto: CreateAssetDto,
    @UploadedFile() photo: PhotoUpload,
    @Req() request: RequestWithContext,
  ): Promise<AssetResponse> {
    return this.assetsService.createAsset(dto, photo, mutationContext(request));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one non-deleted asset by id' })
  @ApiOkResponse({ type: AssetResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid asset id.' })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiNotFoundResponse({ description: 'Asset not found or soft-deleted.' })
  getOne(@Param('id', ASSET_ID_PIPE) id: string): Promise<AssetResponse> {
    return this.assetsService.getAsset(id);
  }

  @Patch(':id')
  @Roles('system_admin')
  @ApiOperation({
    summary:
      'Edit editable asset fields; asset number, registration date, and creator are not editable',
  })
  @ApiConsumes('application/json')
  @ApiOkResponse({ type: AssetResponseDto })
  @ApiBadRequestResponse({
    description: 'Invalid asset edit payload or id.',
  })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiForbiddenResponse({ description: 'System Admin only.' })
  @ApiNotFoundResponse({ description: 'Asset or category not found.' })
  update(
    @Param('id', ASSET_ID_PIPE) id: string,
    @Body() dto: UpdateAssetDto,
    @Req() request: RequestWithContext,
  ): Promise<AssetResponse> {
    return this.assetsService.updateAsset(id, dto, mutationContext(request));
  }

  @Delete(':id')
  @Roles('system_admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Soft-delete an asset; row and photo are retained',
  })
  @ApiNoContentResponse({ description: 'Asset soft-deleted.' })
  @ApiBadRequestResponse({ description: 'Invalid asset id.' })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiForbiddenResponse({ description: 'System Admin only.' })
  @ApiNotFoundResponse({ description: 'Asset not found or soft-deleted.' })
  async remove(
    @Param('id', ASSET_ID_PIPE) id: string,
    @Req() request: RequestWithContext,
  ): Promise<void> {
    await this.assetsService.deleteAsset(id, mutationContext(request));
  }

  @Post(':id/photo')
  @Roles('system_admin')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(AssetPhotoInterceptor)
  @ApiOperation({
    summary: 'Attach or replace the single asset photo (multipart)',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { photo: { type: 'string', format: 'binary' } },
      required: ['photo'],
    },
  })
  @ApiOkResponse({ type: AssetResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid asset id or missing photo.' })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiForbiddenResponse({ description: 'System Admin only.' })
  @ApiNotFoundResponse({ description: 'Asset not found or soft-deleted.' })
  updatePhoto(
    @Param('id', ASSET_ID_PIPE) id: string,
    @UploadedFile() photo: PhotoUpload,
    @Req() request: RequestWithContext,
  ): Promise<AssetResponse> {
    return this.assetsService.updateAssetPhoto(
      id,
      photo,
      mutationContext(request),
    );
  }

  @Delete(':id/photo')
  @Roles('system_admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Remove the asset photo and delete the stored file',
  })
  @ApiNoContentResponse({ description: 'Asset photo removed.' })
  @ApiBadRequestResponse({ description: 'Invalid asset id.' })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiForbiddenResponse({ description: 'System Admin only.' })
  @ApiNotFoundResponse({ description: 'Asset not found or soft-deleted.' })
  async removePhoto(
    @Param('id', ASSET_ID_PIPE) id: string,
    @Req() request: RequestWithContext,
  ): Promise<void> {
    await this.assetsService.removeAssetPhoto(id, mutationContext(request));
  }
}
