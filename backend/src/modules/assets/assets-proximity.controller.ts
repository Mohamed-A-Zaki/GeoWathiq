import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  AssetsProximityService,
  type NearbyAssetsResult,
} from './assets-proximity.service';
import {
  NearbyAssetsResponseDto,
  NearbyQueryDto,
} from './dto/nearby-query.dto';

/**
 * System Admin nearby-asset lookup for the non-blocking duplicate warning
 * (PRD-034, TECH-SPEC-FEAT-002). Registered before `AssetsController` so the
 * static `/assets/nearby` route resolves before `/assets/:id`.
 */
@ApiTags('assets')
@Controller('assets')
export class AssetsProximityController {
  constructor(private readonly proximityService: AssetsProximityService) {}

  @Get('nearby')
  @Roles('system_admin')
  @ApiOperation({
    summary:
      'List same-category non-deleted assets within 10 metres of a point',
    description:
      'Returns assets with the same category at 10 metres or less from the point, excluding soft-deleted assets and the optional asset being edited. The radius is fixed and the result is for a non-blocking warning.',
  })
  @ApiOkResponse({ type: NearbyAssetsResponseDto })
  @ApiBadRequestResponse({
    description:
      'Missing, non-finite, or outside-KSA coordinates, invalid UUIDs, or unknown query parameters.',
  })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  @ApiForbiddenResponse({ description: 'System Admin only.' })
  findNearby(@Query() query: NearbyQueryDto): Promise<NearbyAssetsResult> {
    return this.proximityService.findNearby(query);
  }
}
