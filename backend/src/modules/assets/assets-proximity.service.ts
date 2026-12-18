import { Injectable } from '@nestjs/common';
import { AssetsProximityRepository } from './data-access/proximity/nearby-assets.query';
import type { NearbyQueryDto } from './dto/nearby-query.dto';

/** One same-category asset within 10 metres of the queried point. */
export interface NearbyAsset {
  id: string;
  assetNumber: string;
  name: string;
  distanceMeters: number;
}

export interface NearbyAssetsResult {
  items: NearbyAsset[];
}

/**
 * Nearby-asset lookup service (PRD-034, ARCH-016, ARCH-043). This only reports
 * matches for a non-blocking warning; it never validates or blocks asset saves.
 */
@Injectable()
export class AssetsProximityService {
  constructor(
    private readonly proximityRepository: AssetsProximityRepository,
  ) {}

  async findNearby(query: NearbyQueryDto): Promise<NearbyAssetsResult> {
    const rows = await this.proximityRepository.findNearby({
      latitude: query.latitude,
      longitude: query.longitude,
      categoryId: query.categoryId,
      ...(query.excludeAssetId !== undefined
        ? { excludeAssetId: query.excludeAssetId }
        : {}),
    });

    return {
      items: rows.map((row) => ({
        id: row.id,
        assetNumber: row.assetNumber,
        name: row.name,
        distanceMeters: Number(row.distanceMeters),
      })),
    };
  }
}
