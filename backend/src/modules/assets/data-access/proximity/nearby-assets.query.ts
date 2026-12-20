import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

/** Approved nearby-asset radius: 10 metres or less (PRD-034, TDR-008). */
export const NEARBY_ASSETS_RADIUS_METERS = 10;

export interface NearbyAssetsQuery {
  latitude: number;
  longitude: number;
  categoryId: string;
  excludeAssetId?: string;
}

export interface NearbyAssetRow {
  id: string;
  assetNumber: string;
  name: string;
  distanceMeters: number | string;
}

/**
 * Parameterized PostGIS nearby lookup (DB-006, DB-007, DB-011, ARCH-016,
 * ARCH-043). The partial GiST index `gix_assets_location` covers the
 * `deleted_at IS NULL` predicate and the `ST_DWithin` geography search; the
 * radius is fixed server-side and the excluded asset id is optional.
 */
export const NEARBY_ASSETS_SQL = `
  SELECT
    "id",
    "asset_number" AS "assetNumber",
    "name",
    ST_Distance(
      "location",
      ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography
    ) AS "distanceMeters"
  FROM "assets"
  WHERE "deleted_at" IS NULL
    AND "category_id" = $3
    AND ST_DWithin(
      "location",
      ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography,
      ${NEARBY_ASSETS_RADIUS_METERS}
    )
    AND ($4::uuid IS NULL OR "id" <> $4)
  ORDER BY "distanceMeters" ASC, "asset_number" ASC
`;

/**
 * Data-access boundary for the nearby-asset query. All client-supplied values
 * are bound as query parameters; the radius is never accepted from clients.
 */
@Injectable()
export class AssetsProximityRepository {
  constructor(@Inject(DataSource) private readonly dataSource: DataSource) {}

  async findNearby(input: NearbyAssetsQuery): Promise<NearbyAssetRow[]> {
    const rows = await this.dataSource.query<NearbyAssetRow[]>(
      NEARBY_ASSETS_SQL,
      [
        input.latitude,
        input.longitude,
        input.categoryId,
        input.excludeAssetId ?? null,
      ],
    );

    return rows.map((row) => ({
      id: row.id,
      assetNumber: row.assetNumber,
      name: row.name,
      distanceMeters: Number(row.distanceMeters),
    }));
  }
}
