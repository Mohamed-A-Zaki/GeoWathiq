import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  AssetsSearchService,
  type AssetListResult,
  type AssetMapResult,
} from './assets-search.service';
import {
  AssetListQueryDto,
  AssetListResponseDto,
  AssetMapQueryDto,
  AssetMapResponseDto,
} from './dto/asset-query.dto';

/**
 * Shared authenticated asset registry list and map feeds (PRD-022, PRD-026,
 * PRD-036, PRD-048, TECH-SPEC-FEAT-002). Both authenticated roles may read
 * them. Registered before `AssetsController` so `/assets/map` resolves before
 * `/assets/:id`.
 */
@ApiTags('assets')
@Controller('assets')
export class AssetsSearchController {
  constructor(private readonly searchService: AssetsSearchService) {}

  @Get()
  @ApiOperation({
    summary:
      'List assets with shared search/filter rules, sorting, and fixed 10-row pagination',
    description:
      'Searches partial case-insensitive name and asset-number values after Arabic/English normalization, combines search, category, status, and inclusive Asia/Riyadh registration-date filters with AND, and excludes soft-deleted assets. `sort=relevance` ranks search matches exact, then prefix, then partial across name and asset number; same-tier ties order newest-first with a stable id tiebreaker and `order` is ignored. With no effective search text, relevance falls back to `created_at desc`. Explicit column sorts override relevance. An out-of-range page clamps to the last page; zero results return page 1 with `totalPages: 0`.',
  })
  @ApiOkResponse({ type: AssetListResponseDto })
  @ApiBadRequestResponse({
    description:
      'Invalid dates, inverted date range, invalid sort/order/page/category/status values, or unknown query parameters.',
  })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  list(@Query() query: AssetListQueryDto): Promise<AssetListResult> {
    return this.searchService.list(query);
  }

  @Get('map')
  @ApiOperation({
    summary:
      'List every matching non-deleted asset for the map with minimal marker fields',
    description:
      'Applies the same search and category/status/Riyadh-date filters as the registry list, without pagination, sorting, or relevance parameters. Returns minimal marker fields for each matching non-deleted asset.',
  })
  @ApiOkResponse({ type: AssetMapResponseDto })
  @ApiBadRequestResponse({
    description:
      'Invalid dates, inverted date range, invalid category/status values, or unknown query parameters (including sort, order, or relevance).',
  })
  @ApiUnauthorizedResponse({ description: 'Authentication required.' })
  map(@Query() query: AssetMapQueryDto): Promise<AssetMapResult> {
    return this.searchService.map(query);
  }
}
